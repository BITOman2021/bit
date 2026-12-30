import "./env";
import { PERMISSIONS } from "../src/lib/access";
import { backupDir, runBackup } from "../src/server/services/backup";
const r = await runBackup({ id: null, name: "Scheduled backup", perms: new Set(PERMISSIONS.map((p) => p[0])), departments: new Set() });
if (r.status === "ok") { console.log(`${backupDir()}/${r.file} (${r.size} bytes, sha256 ${r.sha256})`); process.exit(0); } console.error(`Backup failed: ${r.error}`); process.exit(1);
