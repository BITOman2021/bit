import { db } from "@/db/client";
import { readDoc } from "@/server/services/files";
import { session } from "@/server/web";
export async function GET(_r: Request, { params }: { params: Promise<{ id: string }> }) {
  const x = await session(), f = await readDoc(db, x?.actor ?? null, (await params).id).catch(() => null); if (!f) return new Response("Not found", { status: 404 }); const pub = f.doc.visibility === "public";
  return new Response(new Uint8Array(f.data), { headers: { "content-type": f.doc.mime, "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.doc.name)}`, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "cache-control": pub ? "public, max-age=31536000, immutable" : "private, no-store" } });
}
