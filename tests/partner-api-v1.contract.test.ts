import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GET as getAdjustmentById } from "@/app/api/v1/adjustments/[id]/route";
import {
	POST as createAdjustment,
	GET as listAdjustments,
} from "@/app/api/v1/adjustments/route";

import { createTestDb, type TestDbContext } from "./helpers/test-db";

const VALID_V1_STATUSES = new Set([
	"pending",
	"approved",
	"rejected",
	"settled",
]);

describe("Partner API v1 contract (/api/v1/adjustments)", () => {
	let ctx: TestDbContext;

	beforeEach(async () => {
		ctx = await createTestDb();
	});

	afterEach(() => {
		ctx.cleanup();
	});

	it("creates an adjustment with integer amountCents and returns flat v1 schema", async () => {
		const request = new Request("http://localhost:3001/api/v1/adjustments", {
			body: JSON.stringify({
				accountId: "acct_acme_main",
				amountCents: 18_500,
				note: "Overbilled freight surcharge",
			}),
			headers: {
				"Content-Type": "application/json",
				"x-user-id": "user_partner_acme",
			},
			method: "POST",
		});

		const response = await createAdjustment(request);
		expect(response.status).toBe(201);

		const body = (await response.json()) as Record<string, unknown>;
		expect(typeof body.id).toBe("string");
		expect(body.orgId).toBe("org_acme");
		expect(body.accountId).toBe("acct_acme_main");
		expect(body.amountCents).toBe(18_500);
		expect(Number.isInteger(body.amountCents)).toBe(true);
		expect(body.status).toBe("pending");
		expect(typeof body.createdAt).toBe("string");
	});

	it("lists adjustments preserving integer amountCents and flat status", async () => {
		const request = new Request("http://localhost:3001/api/v1/adjustments", {
			headers: {
				"x-user-id": "user_partner_acme",
			},
			method: "GET",
		});

		const response = await listAdjustments(request);
		expect(response.status).toBe(200);

		const body = (await response.json()) as {
			adjustments: Record<string, unknown>[];
		};
		expect(Array.isArray(body.adjustments)).toBe(true);
		expect(body.adjustments.length).toBeGreaterThan(0);

		for (const item of body.adjustments) {
			expect(typeof item.id).toBe("string");
			expect(item.orgId).toBe("org_acme");
			expect(typeof item.amountCents).toBe("number");
			expect(Number.isInteger(item.amountCents)).toBe(true);
			expect(VALID_V1_STATUSES.has(String(item.status))).toBe(true);
		}
	});

	it("returns a single adjustment by id with integer amountCents", async () => {
		const request = new Request(
			"http://localhost:3001/api/v1/adjustments/adj_1001",
			{
				headers: {
					"x-user-id": "user_partner_acme",
				},
				method: "GET",
			}
		);

		const response = await getAdjustmentById(request, {
			params: Promise.resolve({ id: "adj_1001" }),
		});
		expect(response.status).toBe(200);

		const body = (await response.json()) as Record<string, unknown>;
		expect(body.id).toBe("adj_1001");
		expect(body.amountCents).toBe(45_000);
		expect(body.status).toBe("pending");
	});
});
