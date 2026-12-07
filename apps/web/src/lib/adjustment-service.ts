import crypto from "node:crypto";
import {
	type AdjustmentStatus,
	accounts,
	adjustmentRequests,
	auditEvents,
	type Database,
	ledgerEntries,
	ledgerUsers,
	organizations,
	type UserRole,
} from "@wrk-live-fullstack/db";
import { desc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "./db";
import { HttpError } from "./errors";

export interface PartnerAdjustmentV1 {
	accountId: string;
	amountCents: number;
	createdAt: string;
	id: string;
	note: string | null;
	orgId: string;
	resolvedAt: string | null;
	status: AdjustmentStatus;
}

export interface AuditEventView {
	action: string;
	actorId: string | null;
	actorName: string | null;
	adjustmentRequestId: string;
	createdAt: string;
	id: string;
	metadata: Record<string, unknown>;
}

export interface OpsAdjustmentView {
	accountBalanceCents: number;
	accountId: string;
	accountLabel: string;
	amountCents: number;
	auditEvents: AuditEventView[];
	createdAt: string;
	createdBy: string;
	createdByName: string;
	id: string;
	note: string | null;
	orgId: string;
	orgName: string;
	resolvedAt: string | null;
	resolvedBy: string | null;
	resolvedByName: string | null;
	status: AdjustmentStatus;
}

export interface CreateAdjustmentInput {
	accountId: string;
	amountCents: number;
	createdBy: string;
	note?: string | null;
	orgId: string;
}

export interface DecideAdjustmentInput {
	actorId: string;
	actorRole?: UserRole;
	adjustmentId: string;
	decision: "approve" | "reject";
	note?: string | null;
}

export interface SettlementWebhookInput {
	adjustmentId: string;
	deliveryId: string;
	providerRef: string;
	settledAmountCents: number;
}

function serializePartnerAdjustment(
	row: typeof adjustmentRequests.$inferSelect
): PartnerAdjustmentV1 {
	return {
		accountId: row.accountId,
		amountCents: row.requestedCents,
		createdAt: row.createdAt.toISOString(),
		id: row.id,
		note: row.note,
		orgId: row.orgId,
		resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
		status: row.status,
	};
}

function safeParseMetadata(raw: string): Record<string, unknown> {
	try {
		const parsed: unknown = JSON.parse(raw);
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
			return parsed as Record<string, unknown>;
		}
		return {};
	} catch {
		return {};
	}
}

async function evaluateRiskControls(
	orgId: string,
	amountCents: number
): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 45));
	if (!orgId || amountCents <= 0) {
		throw new HttpError(400, "Adjustment failed risk control validation");
	}
}

export async function listPartnerAdjustments(
	orgId: string | null,
	db: Database = getDb()
): Promise<PartnerAdjustmentV1[]> {
	const rows = orgId
		? await db
				.select()
				.from(adjustmentRequests)
				.where(eq(adjustmentRequests.orgId, orgId))
				.orderBy(desc(adjustmentRequests.createdAt))
		: await db
				.select()
				.from(adjustmentRequests)
				.orderBy(desc(adjustmentRequests.createdAt));

	return rows.map(serializePartnerAdjustment);
}

export async function listPartnerAccounts(
	orgId: string,
	db: Database = getDb()
) {
	return await db
		.select({
			balanceCents: accounts.balanceCents,
			currency: accounts.currency,
			id: accounts.id,
			label: accounts.label,
			orgId: accounts.orgId,
		})
		.from(accounts)
		.where(eq(accounts.orgId, orgId));
}

export async function getPartnerAdjustmentById(
	id: string,
	db: Database = getDb()
): Promise<PartnerAdjustmentV1 | null> {
	const [row] = await db
		.select()
		.from(adjustmentRequests)
		.where(eq(adjustmentRequests.id, id))
		.limit(1);

	if (!row) {
		return null;
	}

	return serializePartnerAdjustment(row);
}

export async function createPartnerAdjustment(
	input: CreateAdjustmentInput,
	db: Database = getDb()
): Promise<PartnerAdjustmentV1> {
	const accountRows = await db
		.select()
		.from(accounts)
		.where(eq(accounts.id, input.accountId))
		.limit(1);

	if (!accountRows[0]) {
		throw new HttpError(404, "Account not found");
	}

	const id = `adj_${crypto.randomBytes(6).toString("hex")}`;
	const now = new Date();

	const [created] = await db
		.insert(adjustmentRequests)
		.values({
			accountId: input.accountId,
			createdAt: now,
			createdBy: input.createdBy,
			id,
			note: input.note?.trim() || null,
			orgId: input.orgId,
			requestedCents: input.amountCents,
			resolvedAt: null,
			resolvedBy: null,
			status: "pending",
		})
		.returning();

	if (!created) {
		throw new HttpError(500, "Failed to create adjustment request");
	}

	await db.insert(auditEvents).values({
		action: "adjustment.created",
		actorId: input.createdBy,
		adjustmentRequestId: created.id,
		createdAt: now,
		id: `ae_${crypto.randomBytes(6).toString("hex")}`,
		metadata: JSON.stringify({
			accountId: input.accountId,
			requestedCents: input.amountCents,
		}),
	});

	return serializePartnerAdjustment(created);
}

export async function listOpsAdjustments(
	statusFilter?: string | null,
	db: Database = getDb()
): Promise<OpsAdjustmentView[]> {
	const baseQuery = db
		.select({
			accountBalanceCents: accounts.balanceCents,
			accountId: adjustmentRequests.accountId,
			accountLabel: accounts.label,
			createdAt: adjustmentRequests.createdAt,
			createdBy: adjustmentRequests.createdBy,
			id: adjustmentRequests.id,
			note: adjustmentRequests.note,
			orgId: adjustmentRequests.orgId,
			orgName: organizations.name,
			requestedCents: adjustmentRequests.requestedCents,
			resolvedAt: adjustmentRequests.resolvedAt,
			resolvedBy: adjustmentRequests.resolvedBy,
			status: adjustmentRequests.status,
		})
		.from(adjustmentRequests)
		.innerJoin(organizations, eq(adjustmentRequests.orgId, organizations.id))
		.innerJoin(accounts, eq(adjustmentRequests.accountId, accounts.id));

	const rows =
		statusFilter &&
		(statusFilter === "pending" ||
			statusFilter === "approved" ||
			statusFilter === "rejected" ||
			statusFilter === "settled")
			? await baseQuery
					.where(eq(adjustmentRequests.status, statusFilter))
					.orderBy(desc(adjustmentRequests.createdAt))
			: await baseQuery.orderBy(desc(adjustmentRequests.createdAt));

	if (rows.length === 0) {
		return [];
	}

	const allUsers = await db.select().from(ledgerUsers);
	const userNameById = new Map(allUsers.map((u) => [u.id, u.name]));

	const adjustmentIds = rows.map((r) => r.id);
	const events = await db
		.select()
		.from(auditEvents)
		.where(inArray(auditEvents.adjustmentRequestId, adjustmentIds))
		.orderBy(desc(auditEvents.createdAt));

	const eventsByAdjustment = new Map<string, AuditEventView[]>();
	for (const event of events) {
		const list = eventsByAdjustment.get(event.adjustmentRequestId) ?? [];
		list.push({
			action: event.action,
			actorId: event.actorId,
			actorName: event.actorId
				? (userNameById.get(event.actorId) ?? event.actorId)
				: "System",
			adjustmentRequestId: event.adjustmentRequestId,
			createdAt: event.createdAt.toISOString(),
			id: event.id,
			metadata: safeParseMetadata(event.metadata),
		});
		eventsByAdjustment.set(event.adjustmentRequestId, list);
	}

	return rows.map((row) => ({
		accountBalanceCents: row.accountBalanceCents,
		accountId: row.accountId,
		accountLabel: row.accountLabel,
		amountCents: row.requestedCents,
		auditEvents: eventsByAdjustment.get(row.id) ?? [],
		createdAt: row.createdAt.toISOString(),
		createdBy: row.createdBy,
		createdByName: userNameById.get(row.createdBy) ?? row.createdBy,
		id: row.id,
		note: row.note,
		orgId: row.orgId,
		orgName: row.orgName,
		resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
		resolvedBy: row.resolvedBy,
		resolvedByName: row.resolvedBy
			? (userNameById.get(row.resolvedBy) ?? row.resolvedBy)
			: null,
		status: row.status,
	}));
}

export async function decideAdjustment(
	input: DecideAdjustmentInput,
	db: Database = getDb()
) {
	const [existing] = await db
		.select()
		.from(adjustmentRequests)
		.where(eq(adjustmentRequests.id, input.adjustmentId))
		.limit(1);

	if (!existing) {
		throw new HttpError(404, "Adjustment request not found");
	}

	if (existing.status !== "pending") {
		throw new HttpError(
			409,
			`Adjustment request is already ${existing.status}`,
			{
				resolvedAt: existing.resolvedAt?.toISOString() ?? null,
				resolvedBy: existing.resolvedBy,
				status: existing.status,
			}
		);
	}

	await evaluateRiskControls(existing.orgId, existing.requestedCents);

	const nextStatus: AdjustmentStatus =
		input.decision === "approve" ? "approved" : "rejected";
	const now = new Date();

	await db
		.update(adjustmentRequests)
		.set({
			resolvedAt: now,
			resolvedBy: input.actorId,
			status: nextStatus,
		})
		.where(eq(adjustmentRequests.id, existing.id));

	if (input.decision === "approve") {
		await db
			.update(accounts)
			.set({
				balanceCents: sql`${accounts.balanceCents} + ${existing.requestedCents}`,
			})
			.where(eq(accounts.id, existing.accountId));

		await db.insert(ledgerEntries).values({
			accountId: existing.accountId,
			adjustmentRequestId: existing.id,
			amountCents: existing.requestedCents,
			createdAt: now,
			entryType: "credit",
			id: `le_${crypto.randomBytes(6).toString("hex")}`,
			orgId: existing.orgId,
			reference: `approval:${existing.id}`,
		});
	}

	await db.insert(auditEvents).values({
		action:
			input.decision === "approve"
				? "adjustment.approved"
				: "adjustment.rejected",
		actorId: input.actorId,
		adjustmentRequestId: existing.id,
		createdAt: now,
		id: `ae_${crypto.randomBytes(6).toString("hex")}`,
		metadata: JSON.stringify({
			actorRole: input.actorRole ?? null,
			amountCents: existing.requestedCents,
			note: input.note ?? null,
		}),
	});

	const updatedAccountRows = await db
		.select()
		.from(accounts)
		.where(eq(accounts.id, existing.accountId))
		.limit(1);

	return {
		accountBalanceCents: updatedAccountRows[0]?.balanceCents ?? 0,
		amountCents: existing.requestedCents,
		id: existing.id,
		resolvedAt: now.toISOString(),
		resolvedBy: input.actorId,
		status: nextStatus,
	};
}

export async function processSettlementWebhook(
	input: SettlementWebhookInput,
	db: Database = getDb()
) {
	const [existing] = await db
		.select()
		.from(adjustmentRequests)
		.where(eq(adjustmentRequests.id, input.adjustmentId))
		.limit(1);

	if (!existing) {
		throw new HttpError(404, "Adjustment request not found");
	}

	if (existing.status === "pending" || existing.status === "rejected") {
		throw new HttpError(
			400,
			`Adjustment request in status '${existing.status}' cannot be settled`
		);
	}

	const now = new Date();

	await db
		.update(adjustmentRequests)
		.set({
			status: "settled",
		})
		.where(eq(adjustmentRequests.id, existing.id));

	await db
		.update(accounts)
		.set({
			balanceCents: sql`${accounts.balanceCents} - ${input.settledAmountCents}`,
		})
		.where(eq(accounts.id, existing.accountId));

	await db.insert(ledgerEntries).values({
		accountId: existing.accountId,
		adjustmentRequestId: existing.id,
		amountCents: -input.settledAmountCents,
		createdAt: now,
		entryType: "settlement",
		id: `le_${crypto.randomBytes(6).toString("hex")}`,
		orgId: existing.orgId,
		reference: `provider:${input.providerRef}`,
	});

	await db.insert(auditEvents).values({
		action: "adjustment.settled",
		actorId: null,
		adjustmentRequestId: existing.id,
		createdAt: now,
		id: `ae_${crypto.randomBytes(6).toString("hex")}`,
		metadata: JSON.stringify({
			deliveryId: input.deliveryId,
			providerRef: input.providerRef,
			settledAmountCents: input.settledAmountCents,
		}),
	});

	return {
		adjustmentId: existing.id,
		deliveryId: input.deliveryId,
		ok: true,
		status: "settled" as const,
	};
}
