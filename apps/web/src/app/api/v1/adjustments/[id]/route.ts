import { NextResponse } from "next/server";

import { getPartnerAdjustmentById } from "@/lib/adjustment-service";
import { getSession } from "@/lib/auth";

export async function GET(
	request: Request,
	context: { params: Promise<{ id: string }> }
) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { id } = await context.params;
	const adjustment = await getPartnerAdjustmentById(id);

	if (!adjustment) {
		return NextResponse.json(
			{ error: "Adjustment request not found" },
			{ status: 404 }
		);
	}

	return NextResponse.json(adjustment);
}
