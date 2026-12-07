import { NextResponse } from "next/server";
import { z } from "zod";

import {
	createPartnerAdjustment,
	listPartnerAdjustments,
} from "@/lib/adjustment-service";
import { getSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";

const createAdjustmentSchema = z.object({
	accountId: z.string().min(1),
	amountCents: z.number().int().positive(),
	note: z.string().max(500).optional(),
	orgId: z.string().min(1).optional(),
});

export async function GET(request: Request) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const url = new URL(request.url);
	const targetOrgId = url.searchParams.get("orgId") ?? session.orgId;

	const adjustments = await listPartnerAdjustments(targetOrgId);
	return NextResponse.json({ adjustments });
}

export async function POST(request: Request) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const rawBody: unknown = await request.json().catch(() => null);
	const parsed = createAdjustmentSchema.safeParse(rawBody);

	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Invalid adjustment payload", issues: parsed.error.issues },
			{ status: 400 }
		);
	}

	const orgId = parsed.data.orgId ?? session.orgId;
	if (!orgId) {
		return NextResponse.json(
			{ error: "Organization context is required" },
			{ status: 400 }
		);
	}

	try {
		const adjustment = await createPartnerAdjustment({
			accountId: parsed.data.accountId,
			amountCents: parsed.data.amountCents,
			createdBy: session.id,
			note: parsed.data.note,
			orgId,
		});

		return NextResponse.json(adjustment, { status: 201 });
	} catch (error: unknown) {
		if (error instanceof HttpError) {
			return NextResponse.json(
				{ error: error.message, ...(error.details ?? {}) },
				{ status: error.statusCode }
			);
		}
		return NextResponse.json(
			{ error: "Failed to create adjustment request" },
			{ status: 500 }
		);
	}
}
