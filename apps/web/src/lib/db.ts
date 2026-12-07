import { createDb, type Database } from "@wrk-live-fullstack/db";

let cachedDb: Database | null = null;
let cachedUrl: string | null = null;
let overrideDb: Database | null = null;

export function getDb(): Database {
	if (overrideDb) {
		return overrideDb;
	}

	const url = process.env.DATABASE_URL || "file:../../local.db";
	if (!cachedDb || cachedUrl !== url) {
		cachedDb = createDb({ DATABASE_URL: url });
		cachedUrl = url;
	}

	return cachedDb;
}

export function setDbForTest(db: Database | null): void {
	overrideDb = db;
}
