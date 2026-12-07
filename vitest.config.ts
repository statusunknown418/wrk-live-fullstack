import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./apps/web/src"),
		},
	},
	test: {
		environment: "node",
		fileParallelism: false,
		include: ["tests/**/*.test.ts"],
	},
});
