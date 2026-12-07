import {
	type Database,
	ledgerUsers,
	organizations,
	type UserRole,
} from "@wrk-live-fullstack/db";
import { eq } from "drizzle-orm";

import { getDb } from "./db";

export const SESSION_COOKIE_NAME = "ledgerops_user_id";
export const SESSION_HEADER_NAME = "x-user-id";
export const DEFAULT_DEMO_USER_ID = "user_partner_acme";

export interface SessionUser {
	email: string;
	id: string;
	name: string;
	orgId: string | null;
	orgName: string | null;
	role: UserRole;
}

function readCookieValue(
	cookieHeader: string | null,
	name: string
): string | null {
	if (!cookieHeader) {
		return null;
	}
	const parts = cookieHeader.split(";");
	for (const part of parts) {
		const [rawKey, ...rest] = part.trim().split("=");
		if (rawKey === name) {
			return decodeURIComponent(rest.join("="));
		}
	}
	return null;
}

export async function getUserById(
	userId: string,
	db: Database = getDb()
): Promise<SessionUser | null> {
	const [row] = await db
		.select({
			email: ledgerUsers.email,
			id: ledgerUsers.id,
			name: ledgerUsers.name,
			orgId: ledgerUsers.orgId,
			orgName: organizations.name,
			role: ledgerUsers.role,
		})
		.from(ledgerUsers)
		.leftJoin(organizations, eq(ledgerUsers.orgId, organizations.id))
		.where(eq(ledgerUsers.id, userId))
		.limit(1);

	if (!row) {
		return null;
	}

	return {
		email: row.email,
		id: row.id,
		name: row.name,
		orgId: row.orgId,
		orgName: row.orgName ?? null,
		role: row.role,
	};
}

export async function getSession(
	request: Request,
	db: Database = getDb()
): Promise<SessionUser | null> {
	const headerUserId = request.headers.get(SESSION_HEADER_NAME)?.trim();
	const cookieUserId = readCookieValue(
		request.headers.get("cookie"),
		SESSION_COOKIE_NAME
	);
	const userId = headerUserId || cookieUserId;

	if (!userId) {
		return null;
	}

	return await getUserById(userId, db);
}

export async function listAvailableUsers(
	db: Database = getDb()
): Promise<SessionUser[]> {
	const rows = await db
		.select({
			email: ledgerUsers.email,
			id: ledgerUsers.id,
			name: ledgerUsers.name,
			orgId: ledgerUsers.orgId,
			orgName: organizations.name,
			role: ledgerUsers.role,
		})
		.from(ledgerUsers)
		.leftJoin(organizations, eq(ledgerUsers.orgId, organizations.id));

	return rows.map((row) => ({
		email: row.email,
		id: row.id,
		name: row.name,
		orgId: row.orgId,
		orgName: row.orgName ?? null,
		role: row.role,
	}));
}
