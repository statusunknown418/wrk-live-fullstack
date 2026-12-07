import { NextResponse } from "next/server";
import { z } from "zod";

import { decideAdjustment } from "@/lib/adjustment-service";
import { getSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";

const decisionSchema = z.object({
	actorId: z.string().min(1).optional(),
	actorRole: z.enum(["partner_agent", "ops_reviewer", "admin"]).optional(),
	decision: z.enum(["approve", "reject"]),
	note: z.string().max(500).optional(),
});

export async function POST(
	request: Request,
	context: { params: Promise<{ id: string }> }
) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const rawBody: unknown = await request.json().catch(() => null);
	const parsed = decisionSchema.safeParse(rawBody);

	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Invalid decision payload", issues: parsed.error.issues },
			{ status: 400 }
		);
	}

	const actorRole = parsed.data.actorRole ?? session.role;
	const actorId = parsed.data.actorId ?? session.id;

	if (actorRole !== "ops_reviewer" && actorRole !== "admin") {
		return NextResponse.json(
			{ error: "Forbidden: ops_reviewer or admin role required" },
			{ status: 403 }
		);
	}

	const { id } = await context.params;

	try {
		const result = await decideAdjustment({
			actorId,
			actorRole,
			adjustmentId: id,
			decision: parsed.data.decision,
			note: parsed.data.note,
		});

		return NextResponse.json(result);
	} catch (error: unknown) {
		if (error instanceof HttpError) {
			return NextResponse.json(
				{ error: error.message, ...(error.details ?? {}) },
				{ status: error.statusCode }
			);
		}
		return NextResponse.json(
			{ error: "Failed to process adjustment decision" },
			{ status: 500 }
		);
	}
}
