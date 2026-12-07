import { NextResponse } from "next/server";
import { z } from "zod";

import {
	DEFAULT_DEMO_USER_ID,
	getSession,
	getUserById,
	listAvailableUsers,
	SESSION_COOKIE_NAME,
} from "@/lib/auth";

const switchSessionSchema = z.object({
	userId: z.string().min(1),
});

export async function GET(request: Request) {
	const existing = await getSession(request);
	const users = await listAvailableUsers();

	if (existing) {
		return NextResponse.json({ user: existing, users });
	}

	const fallback =
		(await getUserById(DEFAULT_DEMO_USER_ID)) ?? users[0] ?? null;
	const response = NextResponse.json({ user: fallback, users });

	if (fallback) {
		response.cookies.set(SESSION_COOKIE_NAME, fallback.id, {
			httpOnly: true,
			path: "/",
			sameSite: "lax",
		});
	}

	return response;
}

export async function POST(request: Request) {
	const rawBody: unknown = await request.json().catch(() => null);
	const parsed = switchSessionSchema.safeParse(rawBody);

	if (!parsed.success) {
		return NextResponse.json(
			{ error: "Invalid request payload", issues: parsed.error.issues },
			{ status: 400 }
		);
	}

	const user = await getUserById(parsed.data.userId);
	if (!user) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	const response = NextResponse.json({ user });
	response.cookies.set(SESSION_COOKIE_NAME, user.id, {
		httpOnly: true,
		path: "/",
		sameSite: "lax",
	});

	return response;
}
