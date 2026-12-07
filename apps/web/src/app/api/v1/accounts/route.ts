import { NextResponse } from "next/server";

import { listPartnerAccounts } from "@/lib/adjustment-service";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
	const session = await getSession(request);
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const url = new URL(request.url);
	const targetOrgId = url.searchParams.get("orgId") ?? session.orgId;

	if (!targetOrgId) {
		return NextResponse.json({ accounts: [] });
	}

	const accounts = await listPartnerAccounts(targetOrgId);
	return NextResponse.json({ accounts });
}
