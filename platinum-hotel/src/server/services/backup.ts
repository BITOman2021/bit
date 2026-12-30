import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { appendFile, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { db, s } from "@/db/client";
import { audit, need, type Actor } from "./context";
import { storageDir } from "./files";
const run = promisify(execFile);
export const backupDir = () => path.resolve(process.env.BACKUP_DIR ?? "./backups");
/** Connection details go through the environment, so the password never appears in the process list. */
export function pgEnv(url = process.env.DATABASE_URL!) { const u = new URL(url); return { ...process.env, PGHOST: u.hostname, PGPORT: u.port || "5432", PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password), PGDATABASE: u.pathname.slice(1), ...(u.searchParams.get("sslmode") ? { PGSSLMODE: u.searchParams.get("sslmode")! } : {}) }; }
export async function sha256File(f: string) { const h = createHash("sha256"); await pipeline(createReadStream(f), h); return h.digest("hex"); }
/** Database dump plus uploaded files. The dump is read back before it counts as good. */
export async function runBackup(a: Actor) {
  need(a, "system.backup"); const dir = backupDir(), stamp = new Date().toISOString().replace(/[:.]/g, "-"), dump = path.join(dir, `db-${stamp}.dump`), files = path.join(dir, `files-${stamp}.tar.gz`);
  try {
    await mkdir(dir, { recursive: true, mode: 0o700 }); await mkdir(storageDir(), { recursive: true, mode: 0o700 }); await run("pg_dump", ["-Fc", "--no-owner", "--no-privileges", "-f", dump], { env: pgEnv() }); await run("pg_restore", ["--list", dump], { maxBuffer: 5e7 }); await run("tar", ["-czf", files, "-C", storageDir(), "."]);
    const sum = await sha256File(dump); await appendFile(path.join(dir, "SHA256SUMS"), `${sum}  ${path.basename(dump)}\n${await sha256File(files)}  ${path.basename(files)}\n`);
    const [r] = await db.insert(s.backupRuns).values({ file: path.basename(dump), size: (await stat(dump)).size, sha256: sum, status: "ok" }).returning(); await audit(db, a, "backup.create", "backup", r.id, { file: r.file }); await prune(dir); return r;
  } catch (e) { const [r] = await db.insert(s.backupRuns).values({ status: "failed", error: String((e as Error).message).slice(0, 500) }).returning(); return r; }
}
async function prune(dir: string) { const keep = Number(process.env.BACKUP_KEEP ?? 30); for (const prefix of ["db-", "files-"]) { const f = (await readdir(dir)).filter((x) => x.startsWith(prefix)).sort().reverse(); for (const x of f.slice(keep)) await rm(path.join(dir, x)); } }
