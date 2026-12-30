import path from "node:path";
import { defineConfig } from "vitest/config";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://platinum:platinum@localhost:5432/platinum_test";
export default defineConfig({ resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } }, test: { include: ["tests/unit/**/*.test.ts"], globalSetup: "tests/unit/setup.ts", fileParallelism: false, testTimeout: 60000, hookTimeout: 60000 } });
