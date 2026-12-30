import path from "node:path";
import { defineConfig } from "@playwright/test";
const exe = process.env.CHROMIUM_PATH;
/** Opens the built file straight from disk, offline, at phone size. Run: npm run test:preview */
export default defineConfig({ testDir: ".", testMatch: "*.spec.ts", outputDir: path.resolve(import.meta.dirname, "../test-results/preview"), workers: 3, timeout: 58_000, fullyParallel: true, reporter: [["list"]], expect: { timeout: 10_000 }, use: { actionTimeout: 10_000, screenshot: "only-on-failure", offline: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: "Asia/Muscat", launchOptions: exe ? { executablePath: exe } : {} } });
