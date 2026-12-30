import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail } from "@/lib/core";
import type { Perm } from "@/lib/access";
import { audit, can, need, type Actor } from "./context";

export const storageDir = () => path.resolve(process.env.STORAGE_DIR ?? "./storage");
export const MAX_FILE = 10 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
/** The type comes from the bytes, never from the name or header the browser sent. */
export function sniff(b: Buffer) { if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg"; if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png"; if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp"; if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf"; return null; }
/** Who may read or attach a private file of each kind. */
const ACCESS: Record<string, { read: Perm[]; write: Perm[]; pub?: boolean }> = {
  site: { read: [], write: ["content.manage"], pub: true }, room_type: { read: [], write: ["content.manage", "rooms.manage"], pub: true }, venue: { read: [], write: ["content.manage", "events.manage"], pub: true }, department: { read: [], write: ["content.manage"], pub: true },
  guest: { read: ["frontdesk.operate"], write: ["frontdesk.operate"] }, event: { read: ["events.view", "events.manage"], write: ["events.manage"] }, employee: { read: ["staff.manage"], write: ["staff.manage"] }, expense: { read: ["finance.view"], write: ["finance.manage"] }, corporate: { read: ["corporate.manage", "finance.view"], write: ["corporate.manage"] },
};
export async function saveFile(tx: Tx, a: Actor, v: { entityType: string; entityId: string; name: string; data: Buffer; captionAr?: string; captionEn?: string; rightsNote?: string }) {
  const rule = ACCESS[v.entityType] ?? fail("نوع غير معروف", "Unknown type"); need(a, ...rule.write); if (v.data.length > MAX_FILE) fail("الحد الأقصى للملف 10 ميجابايت", "The file is over 10 MB"); const mime = sniff(v.data); if (!mime || (rule.pub && mime === "application/pdf")) return fail(rule.pub ? "ارفع صورة JPG أو PNG أو WebP" : "ارفع صورة أو ملف PDF", rule.pub ? "Upload a JPG, PNG or WebP image" : "Upload an image or a PDF");
  if (rule.pub && !v.rightsNote?.trim()) fail("اكتب مصدر الصورة وحق استخدامها", "Enter the photo's source and usage rights");
  const key = `${randomUUID()}.${EXT[mime]}`; await mkdir(storageDir(), { recursive: true, mode: 0o700 }); await writeFile(path.join(storageDir(), key), v.data, { mode: 0o600 });
  const [d] = await tx.insert(s.documents).values({ entityType: v.entityType, entityId: v.entityId, name: v.name.slice(0, 200), mime, size: v.data.length, sha256: createHash("sha256").update(v.data).digest("hex"), storageKey: key, visibility: rule.pub ? "public" : "private", captionAr: v.captionAr, captionEn: v.captionEn, rightsNote: v.rightsNote, createdBy: a.id }).returning(); await audit(tx, a, "file.upload", v.entityType, v.entityId, { name: d.name, id: d.id }); return d;
}
export async function readDoc(tx: Tx, a: Actor | null, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null; const [d] = await tx.select().from(s.documents).where(eq(s.documents.id, id)); if (!d) return null; if (d.visibility !== "public") { if (!a || !(ACCESS[d.entityType]?.read ?? []).some((p) => can(a, p))) return null; await audit(tx, a, "file.read", d.entityType, d.entityId, { id }); }
  return { doc: d, data: await readFile(path.join(storageDir(), path.basename(d.storageKey))) };
}
export async function deleteFile(tx: Tx, a: Actor, id: string) { const [d] = await tx.select().from(s.documents).where(eq(s.documents.id, id)); if (!d) return; need(a, ...(ACCESS[d.entityType]?.write ?? ["system.backup"])); await tx.delete(s.documents).where(eq(s.documents.id, id)); await audit(tx, a, "file.delete", d.entityType, d.entityId, { name: d.name }); await rm(path.join(storageDir(), path.basename(d.storageKey)), { force: true }); }
export const filesOf = (tx: Tx, entityType: string, entityId: string) => tx.select().from(s.documents).where(and(eq(s.documents.entityType, entityType), eq(s.documents.entityId, entityId))).orderBy(s.documents.sort, s.documents.createdAt);
