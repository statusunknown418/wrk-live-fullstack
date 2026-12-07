import path from "node:path";
import { fileURLToPath } from "node:url";
import "varlock/auto-load";

import { createDb, runMigrations } from "./index";
import { seedDatabase } from "./seed-data";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(currentDir, "./migrations");

async function main() {
	const databaseUrl = process.env.DATABASE_URL ?? "file:../../local.db";
	const db = createDb({ DATABASE_URL: databaseUrl });

	await runMigrations(db, migrationsFolder);
	await seedDatabase(db);

	process.stdout.write(`Seeded LedgerOps database (${databaseUrl})\n`);
}

main().catch((error: unknown) => {
	process.stderr.write(
		`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`
	);
	process.exit(1);
});
