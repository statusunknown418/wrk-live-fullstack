import {
	accounts,
	adjustmentRequests,
	ledgerEntries,
} from "@wrk-live-fullstack/db";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST as handleSettlementWebhook } from "@/app/api/webhooks/settlement/route";

import { createTestDb, type TestDbContext } from "./helpers/test-db";

describe("Settlement webhook (/api/webhooks/settlement)", () => {
	let ctx: TestDbContext;

	beforeEach(async () => {
		ctx = await createTestDb();
	});

	afterEach(() => {
		ctx.cleanup();
	});

	it("marks an approved adjustment as settled and records a settlement ledger entry", async () => {
		const [accountBefore] = await ctx.db
			.select()
			.from(accounts)
			.where(eq(accounts.id, "acct_acme_main"));

		const request = new Request(
			"http://localhost:3001/api/webhooks/settlement",
			{
				body: JSON.stringify({
					adjustmentId: "adj_1003",
					deliveryId: "deliv_stl_0001",
					providerRef: "psp_payout_88210",
					settledAmountCents: 30_000,
				}),
				headers: {
					"Content-Type": "application/json",
				},
				method: "POST",
			}
		);

		const response = await handleSettlementWebhook(request);
		expect(response.status).toBe(200);

		const body = (await response.json()) as Record<string, unknown>;
		expect(body.ok).toBe(true);
		expect(body.status).toBe("settled");

		const [updatedAdjustment] = await ctx.db
			.select()
			.from(adjustmentRequests)
			.where(eq(adjustmentRequests.id, "adj_1003"));
		expect(updatedAdjustment?.status).toBe("settled");

		const [accountAfter] = await ctx.db
			.select()
			.from(accounts)
			.where(eq(accounts.id, "acct_acme_main"));
		expect(accountAfter?.balanceCents).toBe(
			(accountBefore?.balanceCents ?? 0) - 30_000
		);

		const settlementEntries = await ctx.db
			.select()
			.from(ledgerEntries)
			.where(
				and(
					eq(ledgerEntries.adjustmentRequestId, "adj_1003"),
					eq(ledgerEntries.entryType, "settlement")
				)
			);
		expect(settlementEntries).toHaveLength(1);
		expect(settlementEntries[0]?.amountCents).toBe(-30_000);
	});
});
