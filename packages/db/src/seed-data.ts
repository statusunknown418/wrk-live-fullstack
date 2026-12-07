import type { Database } from "./index";
import {
	accounts,
	adjustmentRequests,
	auditEvents,
	ledgerEntries,
	ledgerUsers,
	organizations,
} from "./schema";

export const SEED_ORGS = [
	{
		id: "org_acme",
		name: "Acme Logistics",
		slug: "acme-logistics",
	},
	{
		id: "org_globex",
		name: "Globex Retail",
		slug: "globex-retail",
	},
] as const;

export const SEED_USERS = [
	{
		email: "sofia@acmelogistics.io",
		id: "user_partner_acme",
		name: "Sofia Mendez",
		orgId: "org_acme",
		role: "partner_agent" as const,
	},
	{
		email: "daniel@globexretail.io",
		id: "user_partner_globex",
		name: "Daniel Park",
		orgId: "org_globex",
		role: "partner_agent" as const,
	},
	{
		email: "elena@ledgerops.internal",
		id: "user_ops_1",
		name: "Elena Vance",
		orgId: null,
		role: "ops_reviewer" as const,
	},
	{
		email: "marcus@ledgerops.internal",
		id: "user_ops_2",
		name: "Marcus Cole",
		orgId: null,
		role: "ops_reviewer" as const,
	},
	{
		email: "priya@ledgerops.internal",
		id: "user_admin",
		name: "Priya Nair",
		orgId: null,
		role: "admin" as const,
	},
];

export const SEED_ACCOUNTS = [
	{
		balanceCents: 1_250_000,
		currency: "USD",
		id: "acct_acme_main",
		label: "Acme Operating Payouts",
		orgId: "org_acme",
	},
	{
		balanceCents: 820_000,
		currency: "USD",
		id: "acct_globex_main",
		label: "Globex Merchant Settlement",
		orgId: "org_globex",
	},
];

export async function seedDatabase(db: Database) {
	const now = Date.now();
	const hour = 60 * 60 * 1000;

	await db.delete(auditEvents);
	await db.delete(ledgerEntries);
	await db.delete(adjustmentRequests);
	await db.delete(accounts);
	await db.delete(ledgerUsers);
	await db.delete(organizations);

	await db.insert(organizations).values([...SEED_ORGS]);
	await db.insert(ledgerUsers).values(SEED_USERS);
	await db.insert(accounts).values(SEED_ACCOUNTS);

	await db.insert(adjustmentRequests).values([
		{
			accountId: "acct_acme_main",
			createdAt: new Date(now - 6 * hour),
			createdBy: "user_partner_acme",
			id: "adj_1001",
			note: "Carrier damage reimbursement for shipment #SH-8841",
			orgId: "org_acme",
			requestedCents: 45_000,
			resolvedAt: null,
			resolvedBy: null,
			status: "pending",
		},
		{
			accountId: "acct_acme_main",
			createdAt: new Date(now - 4 * hour),
			createdBy: "user_partner_acme",
			id: "adj_1002",
			note: "Duplicate gateway fee reversal — March settlement batch",
			orgId: "org_acme",
			requestedCents: 120_000,
			resolvedAt: null,
			resolvedBy: null,
			status: "pending",
		},
		{
			accountId: "acct_acme_main",
			createdAt: new Date(now - 24 * hour),
			createdBy: "user_partner_acme",
			id: "adj_1003",
			note: "Q1 volume tier rebate credit",
			orgId: "org_acme",
			requestedCents: 30_000,
			resolvedAt: new Date(now - 18 * hour),
			resolvedBy: "user_ops_1",
			status: "approved",
		},
		{
			accountId: "acct_acme_main",
			createdAt: new Date(now - 36 * hour),
			createdBy: "user_partner_acme",
			id: "adj_1004",
			note: "Chargeback dispute #CB-192 without carrier proof",
			orgId: "org_acme",
			requestedCents: 75_000,
			resolvedAt: new Date(now - 30 * hour),
			resolvedBy: "user_ops_2",
			status: "rejected",
		},
		{
			accountId: "acct_globex_main",
			createdAt: new Date(now - 2 * hour),
			createdBy: "user_partner_globex",
			id: "adj_1005",
			note: "Return processing fee adjustment — batch #904",
			orgId: "org_globex",
			requestedCents: 65_000,
			resolvedAt: null,
			resolvedBy: null,
			status: "pending",
		},
		{
			accountId: "acct_globex_main",
			createdAt: new Date(now - 48 * hour),
			createdBy: "user_partner_globex",
			id: "adj_1006",
			note: "Merchant payout rounding correction",
			orgId: "org_globex",
			requestedCents: 20_000,
			resolvedAt: new Date(now - 42 * hour),
			resolvedBy: "user_ops_1",
			status: "settled",
		},
	]);

	await db.insert(ledgerEntries).values([
		{
			accountId: "acct_acme_main",
			adjustmentRequestId: null,
			amountCents: 1_220_000,
			createdAt: new Date(now - 72 * hour),
			entryType: "credit",
			id: "le_seed_1",
			orgId: "org_acme",
			reference: "opening_balance",
		},
		{
			accountId: "acct_acme_main",
			adjustmentRequestId: "adj_1003",
			amountCents: 30_000,
			createdAt: new Date(now - 18 * hour),
			entryType: "credit",
			id: "le_seed_2",
			orgId: "org_acme",
			reference: "approval:adj_1003",
		},
		{
			accountId: "acct_globex_main",
			adjustmentRequestId: null,
			amountCents: 820_000,
			createdAt: new Date(now - 72 * hour),
			entryType: "credit",
			id: "le_seed_3",
			orgId: "org_globex",
			reference: "opening_balance",
		},
		{
			accountId: "acct_globex_main",
			adjustmentRequestId: "adj_1006",
			amountCents: 20_000,
			createdAt: new Date(now - 42 * hour),
			entryType: "credit",
			id: "le_seed_4",
			orgId: "org_globex",
			reference: "approval:adj_1006",
		},
		{
			accountId: "acct_globex_main",
			adjustmentRequestId: "adj_1006",
			amountCents: -20_000,
			createdAt: new Date(now - 40 * hour),
			entryType: "settlement",
			id: "le_seed_5",
			orgId: "org_globex",
			reference: "provider:stl_seed_9001",
		},
	]);

	await db.insert(auditEvents).values([
		{
			action: "adjustment.created",
			actorId: "user_partner_acme",
			adjustmentRequestId: "adj_1001",
			createdAt: new Date(now - 6 * hour),
			id: "ae_seed_1",
			metadata: JSON.stringify({ requestedCents: 45_000 }),
		},
		{
			action: "adjustment.created",
			actorId: "user_partner_acme",
			adjustmentRequestId: "adj_1002",
			createdAt: new Date(now - 4 * hour),
			id: "ae_seed_2",
			metadata: JSON.stringify({ requestedCents: 120_000 }),
		},
		{
			action: "adjustment.created",
			actorId: "user_partner_acme",
			adjustmentRequestId: "adj_1003",
			createdAt: new Date(now - 24 * hour),
			id: "ae_seed_3",
			metadata: JSON.stringify({ requestedCents: 30_000 }),
		},
		{
			action: "adjustment.approved",
			actorId: "user_ops_1",
			adjustmentRequestId: "adj_1003",
			createdAt: new Date(now - 18 * hour),
			id: "ae_seed_4",
			metadata: JSON.stringify({ amountCents: 30_000 }),
		},
		{
			action: "adjustment.created",
			actorId: "user_partner_acme",
			adjustmentRequestId: "adj_1004",
			createdAt: new Date(now - 36 * hour),
			id: "ae_seed_5",
			metadata: JSON.stringify({ requestedCents: 75_000 }),
		},
		{
			action: "adjustment.rejected",
			actorId: "user_ops_2",
			adjustmentRequestId: "adj_1004",
			createdAt: new Date(now - 30 * hour),
			id: "ae_seed_6",
			metadata: JSON.stringify({ note: "Insufficient documentation" }),
		},
		{
			action: "adjustment.created",
			actorId: "user_partner_globex",
			adjustmentRequestId: "adj_1005",
			createdAt: new Date(now - 2 * hour),
			id: "ae_seed_7",
			metadata: JSON.stringify({ requestedCents: 65_000 }),
		},
		{
			action: "adjustment.created",
			actorId: "user_partner_globex",
			adjustmentRequestId: "adj_1006",
			createdAt: new Date(now - 48 * hour),
			id: "ae_seed_8",
			metadata: JSON.stringify({ requestedCents: 20_000 }),
		},
		{
			action: "adjustment.approved",
			actorId: "user_ops_1",
			adjustmentRequestId: "adj_1006",
			createdAt: new Date(now - 42 * hour),
			id: "ae_seed_9",
			metadata: JSON.stringify({ amountCents: 20_000 }),
		},
		{
			action: "adjustment.settled",
			actorId: null,
			adjustmentRequestId: "adj_1006",
			createdAt: new Date(now - 40 * hour),
			id: "ae_seed_10",
			metadata: JSON.stringify({
				providerRef: "stl_seed_9001",
				settledAmountCents: 20_000,
			}),
		},
	]);
}
