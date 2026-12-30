import { db } from "@/db/client";
import { filesOf } from "@/server/services/files";
import type { Ctx } from "@/server/web";
import { Do, Empty, Op, Section } from "./ui";
/** Photos (public) or private documents attached to one record. */
export async function Files({ c, type, id, title, photos, note }: { c: Ctx; type: string; id: string; title: string; photos?: boolean; note?: string }) {
  const f = await filesOf(db, type, id), { t, l } = c;
  return <Section title={title} actions={<Op c={c} op="file.upload" note={note ?? (photos ? t("JPG أو PNG أو WebP حتى 10 ميجابايت. تظهر الصورة في الموقع فور رفعها.", "JPG, PNG or WebP up to 10 MB. The photo appears on the website as soon as it is uploaded.") : t("صورة أو PDF حتى 10 ميجابايت. الملف خاص ولا يفتحه إلا المخوّلون، ويُسجَّل كل اطلاع.", "Image or PDF up to 10 MB. Private: only authorised staff can open it, and each view is logged."))} text={photos ? t("رفع صورة", "Upload photo") : undefined} set={{ entityType: type, entityId: id, _entityType: "hide", _entityId: "hide" }} only={["entityType", "entityId", "file", ...(photos ? ["captionAr", "captionEn", "rightsNote"] : [])]} />}>
    {!f.length ? <Empty>{photos ? t("لا توجد صور بعد", "No photos yet") : t("لا توجد ملفات", "No files")}</Empty> : photos ? <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">{f.map((d) => <li key={d.id} className="space-y-2 text-xs text-mute">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/api/files/${d.id}`} alt={(l === "ar" ? d.captionAr : d.captionEn) ?? ""} className="aspect-4/3 w-full rounded object-cover" /><p className="line-clamp-2">{d.rightsNote}</p><Do c={c} op="file.delete" v={{ id: d.id }} cls="text-sm text-bad hover:underline" /></li>)}</ul>
    : <ul className="divide-y divide-plat-100">{f.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 py-2 text-sm"><a className="text-gold hover:underline" href={`/api/files/${d.id}`} target="_blank" rel="noreferrer">{d.name}</a><Do c={c} op="file.delete" v={{ id: d.id }} cls="text-sm text-bad hover:underline" /></li>)}</ul>}</Section>;
}
