import { NextResponse } from "next/server";
import { z } from "zod";

import { processSettlementWebhook } from "@/lib/adjustment-service";
import { HttpError } from "@/lib/errors";

const settlementWebhookSchema = z.object({
	adjustmentId: z.string().min(1),
	deliveryId: z.string().min(1),
	providerRef: z.string().min(1),
	settledAmountCents: z.number().int().positive(),
});

export async function POST(request: Request) {
	const rawBody: unknown = await request.json().catch(() => null);
	const parsed = settlementWebhookSchema.safeParse(rawBody);

	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Invalid webhook payload", issues: parsed.error.issues },
			{ status: 400 }
		);
	}

	try {
		const result = await processSettlementWebhook(parsed.data);
		return NextResponse.json(result, { status: 200 });
	} catch (error: unknown) {
		if (error instanceof HttpError) {
			return NextResponse.json(
				{ error: error.message, ...(error.details ?? {}) },
				{ status: error.statusCode }
			);
		}
		return NextResponse.json(
			{ error: "Failed to process settlement webhook" },
			{ status: 500 }
		);
	}
}
