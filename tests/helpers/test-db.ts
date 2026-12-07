import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createDb, type Database, runMigrations } from "@wrk-live-fullstack/db";
import { seedDatabase } from "@wrk-live-fullstack/db/seed-data";

import { setDbForTest } from "@/lib/db";

const MIGRATIONS_FOLDER = path.resolve(
	import.meta.dirname,
	"../../packages/db/src/migrations"
);

export interface TestDbContext {
	cleanup: () => void;
	db: Database;
}

export async function createTestDb(): Promise<TestDbContext> {
	const dbPath = path.join(
		os.tmpdir(),
		`ledgerops-test-${crypto.randomUUID()}.db`
	);
	const db = createDb({ DATABASE_URL: `file:${dbPath}` });

	await runMigrations(db, MIGRATIONS_FOLDER);
	await seedDatabase(db);
	setDbForTest(db);

	return {
		cleanup: () => {
			setDbForTest(null);
			for (const suffix of ["", "-wal", "-shm"]) {
				const target = `${dbPath}${suffix}`;
				if (fs.existsSync(target)) {
					fs.rmSync(target, { force: true });
				}
			}
		},
		db,
	};
}
