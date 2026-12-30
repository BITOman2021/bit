/** Preview build only: the same schema and services on PostgreSQL compiled to WebAssembly (PGlite). */
import { PGlite, type PGliteOptions } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../src/db/schema";
export type DB = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;
let real: DB; export let client: PGlite;
/** bigint comes back as text, as it does from the pg driver the services were written for. */
export async function open(o: PGliteOptions) { client = await PGlite.create({ ...o, parsers: { 20: (v: string) => v } }); real = drizzle(client as never, { schema }) as unknown as DB; }
export async function migrate(files: string[]) { for (const f of files) for (const x of f.split("--> statement-breakpoint")) if (x.trim()) await client.exec(x); }
export const db: DB = new Proxy({} as DB, { get(_t, p) { const v = Reflect.get(real, p); return typeof v === "function" ? v.bind(real) : v; } });
export { schema as s };
