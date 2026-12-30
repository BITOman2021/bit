import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const g = globalThis as unknown as { __pool?: pg.Pool };
function pool() {
  if (!g.__pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    g.__pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: Number(process.env.DATABASE_POOL ?? 20) });
    // a database restart closes idle connections; without a listener that would stop the whole server
    g.__pool.on("error", (e) => console.error("database connection lost:", e.message));
  }
  return g.__pool;
}
export type DB = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;
let _db: DB | undefined;
export const db: DB = new Proxy({} as DB, {
  get(_t, p) { _db ??= drizzle(pool(), { schema }); const v = Reflect.get(_db, p); return typeof v === "function" ? v.bind(_db) : v; },
});
export { schema as s };
