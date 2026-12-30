import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";
if (existsSync(".env")) process.loadEnvFile(".env");
const url = process.env.E2E_DATABASE_URL ?? "postgres://platinum:platinum@localhost:5432/platinum_e2e", exe = process.env.CHROMIUM_PATH;
/** Runs against the production build and its own database (name must end in _e2e). */
export default defineConfig({
  testDir: "./tests/e2e", workers: 4, timeout: 45_000, retries: 0, reporter: [["list"]], expect: { timeout: 8000 },
  use: { actionTimeout: 10_000, screenshot: "only-on-failure", baseURL: "http://localhost:3100", viewport: { width: 1366, height: 850 }, timezoneId: "Asia/Muscat", launchOptions: exe ? { executablePath: exe } : {} },
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/api/health", reuseExistingServer: false, env: { ...process.env as Record<string, string>, DATABASE_URL: url, DISABLE_WORKER: "1", APP_URL: "http://localhost:3100", STORAGE_DIR: "./test-results/storage", BACKUP_DIR: "./test-results/backups", WHATSAPP_APP_SECRET: "e2e-secret", WHATSAPP_VERIFY_TOKEN: "e2e-verify", CRON_SECRET: "e2e-cron" } },
});
