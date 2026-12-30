import { Ask, Band, Img, Top } from "@/components/site";
import { langOf, site, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "معرض الصور" : "Gallery" });
export default async function P({ params }: Loc) {
  const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e), { all, p, phone } = await site();
  return <><Top l={l} title={t("معرض الصور", "Gallery")} /><Band>{all.length ? <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3">{all.map((x) => <li key={x.id} className="mb-4 break-inside-avoid"><a href={`/api/files/${x.id}`} target="_blank" rel="noreferrer"><Img p={x} l={l} cls="w-full rounded" /></a>{(x.captionAr || x.captionEn) && <p className="mt-1 text-sm text-mute">{t(x.captionAr ?? "", x.captionEn ?? "")}</p>}</li>)}</ul> : <Ask l={l} phone={phone}>{t("صور الفندق ستُضاف هنا قريباً.", "Photos of the hotel will be added here soon.")}</Ask>}</Band></>;
}
