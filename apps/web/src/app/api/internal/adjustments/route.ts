import { NextResponse } from "next/server";

import { listOpsAdjustments } from "@/lib/adjustment-service";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const url = new URL(request.url);
	const status = url.searchParams.get("status");

	const adjustments = await listOpsAdjustments(status);
	return NextResponse.json({ adjustments });
}
