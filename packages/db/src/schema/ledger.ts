import { defineRelationsPart, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const organizations = sqliteTable("organizations", {
	createdAt: integer("created_at", { mode: "timestamp_ms" })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.notNull(),
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	slug: text("slug").notNull().unique(),
});

export const ledgerUsers = sqliteTable(
	"users",
	{
		createdAt: integer("created_at", { mode: "timestamp_ms" })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		email: text("email").notNull().unique(),
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		orgId: text("org_id").references(() => organizations.id, {
			onDelete: "set null",
		}),
		role: text("role", {
			enum: ["partner_agent", "ops_reviewer", "admin"],
		}).notNull(),
	},
	(table) => [index("users_org_id_idx").on(table.orgId)]
);

export const accounts = sqliteTable(
	"accounts",
	{
		balanceCents: integer("balance_cents").default(0).notNull(),
		createdAt: integer("created_at", { mode: "timestamp_ms" })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		currency: text("currency").default("USD").notNull(),
		id: text("id").primaryKey(),
		label: text("label").notNull(),
		orgId: text("org_id")
			.notNull()
			.references(() => organizations.id, { onDelete: "cascade" }),
	},
	(table) => [index("accounts_org_id_idx").on(table.orgId)]
);

export const adjustmentRequests = sqliteTable(
	"adjustment_requests",
	{
		accountId: text("account_id")
			.notNull()
			.references(() => accounts.id, { onDelete: "cascade" }),
		createdAt: integer("created_at", { mode: "timestamp_ms" })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		createdBy: text("created_by")
			.notNull()
			.references(() => ledgerUsers.id, { onDelete: "restrict" }),
		id: text("id").primaryKey(),
		note: text("note"),
		orgId: text("org_id")
			.notNull()
			.references(() => organizations.id, { onDelete: "cascade" }),
		requestedCents: integer("requested_cents").notNull(),
		resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
		resolvedBy: text("resolved_by").references(() => ledgerUsers.id, {
			onDelete: "set null",
		}),
		status: text("status", {
			enum: ["pending", "approved", "rejected", "settled"],
		})
			.default("pending")
			.notNull(),
	},
	(table) => [
		index("adjustment_requests_org_id_idx").on(table.orgId),
		index("adjustment_requests_status_idx").on(table.status),
		index("adjustment_requests_account_id_idx").on(table.accountId),
	]
);

export const ledgerEntries = sqliteTable(
	"ledger_entries",
	{
		accountId: text("account_id")
			.notNull()
			.references(() => accounts.id, { onDelete: "cascade" }),
		adjustmentRequestId: text("adjustment_request_id").references(
			() => adjustmentRequests.id,
			{ onDelete: "set null" }
		),
		amountCents: integer("amount_cents").notNull(),
		createdAt: integer("created_at", { mode: "timestamp_ms" })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		entryType: text("entry_type", {
			enum: ["credit", "debit", "settlement"],
		}).notNull(),
		id: text("id").primaryKey(),
		orgId: text("org_id")
			.notNull()
			.references(() => organizations.id, { onDelete: "cascade" }),
		reference: text("reference"),
	},
	(table) => [
		index("ledger_entries_account_id_idx").on(table.accountId),
		index("ledger_entries_adjustment_id_idx").on(table.adjustmentRequestId),
	]
);

export const auditEvents = sqliteTable(
	"audit_events",
	{
		action: text("action").notNull(),
		actorId: text("actor_id").references(() => ledgerUsers.id, {
			onDelete: "set null",
		}),
		adjustmentRequestId: text("adjustment_request_id")
			.notNull()
			.references(() => adjustmentRequests.id, { onDelete: "cascade" }),
		createdAt: integer("created_at", { mode: "timestamp_ms" })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		id: text("id").primaryKey(),
		metadata: text("metadata").notNull(),
	},
	(table) => [
		index("audit_events_adjustment_id_idx").on(table.adjustmentRequestId),
	]
);

export const ledgerRelations = defineRelationsPart(
	{
		accounts,
		adjustmentRequests,
		auditEvents,
		ledgerEntries,
		ledgerUsers,
		organizations,
	},
	(r) => ({
		accounts: {
			ledgerEntries: r.many.ledgerEntries({
				from: r.accounts.id,
				to: r.ledgerEntries.accountId,
			}),
			organization: r.one.organizations({
				from: r.accounts.orgId,
				to: r.organizations.id,
			}),
		},
		adjustmentRequests: {
			account: r.one.accounts({
				from: r.adjustmentRequests.accountId,
				to: r.accounts.id,
			}),
			auditEvents: r.many.auditEvents({
				from: r.adjustmentRequests.id,
				to: r.auditEvents.adjustmentRequestId,
			}),
			creator: r.one.ledgerUsers({
				from: r.adjustmentRequests.createdBy,
				to: r.ledgerUsers.id,
			}),
			ledgerEntries: r.many.ledgerEntries({
				from: r.adjustmentRequests.id,
				to: r.ledgerEntries.adjustmentRequestId,
			}),
			organization: r.one.organizations({
				from: r.adjustmentRequests.orgId,
				to: r.organizations.id,
			}),
			resolver: r.one.ledgerUsers({
				from: r.adjustmentRequests.resolvedBy,
				to: r.ledgerUsers.id,
			}),
		},
		auditEvents: {
			actor: r.one.ledgerUsers({
				from: r.auditEvents.actorId,
				to: r.ledgerUsers.id,
			}),
			adjustmentRequest: r.one.adjustmentRequests({
				from: r.auditEvents.adjustmentRequestId,
				to: r.adjustmentRequests.id,
			}),
		},
		ledgerEntries: {
			account: r.one.accounts({
				from: r.ledgerEntries.accountId,
				to: r.accounts.id,
			}),
			adjustmentRequest: r.one.adjustmentRequests({
				from: r.ledgerEntries.adjustmentRequestId,
				to: r.adjustmentRequests.id,
			}),
		},
		ledgerUsers: {
			organization: r.one.organizations({
				from: r.ledgerUsers.orgId,
				to: r.organizations.id,
			}),
		},
		organizations: {
			accounts: r.many.accounts({
				from: r.organizations.id,
				to: r.accounts.orgId,
			}),
			adjustmentRequests: r.many.adjustmentRequests({
				from: r.organizations.id,
				to: r.adjustmentRequests.orgId,
			}),
			users: r.many.ledgerUsers({
				from: r.organizations.id,
				to: r.ledgerUsers.orgId,
			}),
		},
	})
);

export type UserRole = "partner_agent" | "ops_reviewer" | "admin";
export type AdjustmentStatus = "pending" | "approved" | "rejected" | "settled";
export type LedgerEntryType = "credit" | "debit" | "settlement";
