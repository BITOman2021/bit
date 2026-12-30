import path from "node:path";
import { defineConfig } from "vitest/config";
const R = path.resolve(import.meta.dirname, "..");
/** The full unit suite again, on the database the phone preview uses. */
export default defineConfig({ root: R, resolve: { alias: [{ find: "@/db/client", replacement: `${R}/demo/db.ts` }, { find: /^@(?=\/)/, replacement: `${R}/src` }] }, test: { include: ["tests/unit/hotel.test.ts"], setupFiles: [`${R}/demo/vitest.setup.ts`], testTimeout: 20000 } });
