import "./env";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../src/db/schema";
import { pgEnv, sha256File } from "../src/server/services/backup";
import { verifyLedger } from "../src/server/services/finance";
/** Usage: RESTORE_DATABASE_URL=postgres://… npm run restore -- backups/db-….dump [--files storage-restored]
 *  Restores into an EMPTY database, so the live one is never overwritten. Switch DATABASE_URL afterwards. */
const args = process.argv.slice(2), dump = args[0], fi = args.indexOf("--files"), out = fi >= 0 ? args[fi + 1] : undefined, url = process.env.RESTORE_DATABASE_URL;
const die = (m: string): never => { console.error(m); process.exit(1); };
if (!dump || !existsSync(dump)) die("Give the path of the .dump file to restore."); if (!url) die("Set RESTORE_DATABASE_URL to an empty database."); if (url === process.env.DATABASE_URL) die("RESTORE_DATABASE_URL must not be the live database.");
const dir = path.dirname(dump), sums = path.join(dir, "SHA256SUMS"), known = existsSync(sums) ? new Map(readFileSync(sums, "utf8").trim().split("\n").map((l) => l.split(/\s+/).reverse() as [string, string])) : new Map<string, string>();
const check = async (f: string) => { const want = known.get(path.basename(f)); if (!want) return console.warn(`No recorded checksum for ${path.basename(f)}`); if ((await sha256File(f)) !== want) die(`${path.basename(f)} is damaged: the checksum does not match.`); console.log(`Checksum OK: ${path.basename(f)}`); };
await check(dump);
const pool = new pg.Pool({ connectionString: url, max: 2 }), n = await pool.query("select count(*)::int n from information_schema.tables where table_schema not in ('pg_catalog','information_schema')"); if (n.rows[0].n > 0) die("The target database is not empty. Create a new one: createdb platinum_restored");
execFileSync("pg_restore", ["--exit-on-error", "--single-transaction", "--no-owner", "--no-privileges", "-d", new URL(url!).pathname.slice(1), dump], { env: pgEnv(url), stdio: "inherit" });
if (out) { const tar = path.join(dir, path.basename(dump).replace(/^db-/, "files-").replace(/\.dump$/, ".tar.gz")); if (!existsSync(tar)) die(`Missing ${tar}`); await check(tar); mkdirSync(out, { recursive: true }); if (readdirSync(out).length) die(`${out} is not empty.`); execFileSync("tar", ["-xzf", tar, "-C", out], { stdio: "inherit" }); console.log(`Files restored to ${out}`); }
const v = await verifyLedger(drizzle(pool, { schema })), c = await pool.query("select (select count(*) from reservations)::int reservations,(select count(*) from guests)::int guests,(select count(*) from payments)::int payments,(select count(*) from audit_logs)::int audit"); console.log("Restored:", c.rows[0], `Ledger ${v.ok ? "intact" : "DAMAGED"} (${v.entries} entries)`); await pool.end(); process.exit(v.ok ? 0 : 1);
