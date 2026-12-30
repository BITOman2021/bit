/* eslint-disable @next/next/no-img-element */
import { Band, H2, Top, Welcome } from "@/components/site";
import { langOf, site, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "عن الفندق" : "About the hotel" });
export default async function P({ params }: Loc) {
  const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e), { content: c, photos } = await site(), about = t(c.aboutAr, c.aboutEn), pol = t(c.policiesAr, c.policiesEn);
  return <><Top l={l} title={t("عن فندق بلاتينيوم", "About Platinum Hotel")} photo={photos("site")[0]} /><Band><p className="max-w-prose text-lg whitespace-pre-line">{about || t("فندق في الخوير بمسقط، يجمع الإقامة والمطعم والمسبح والسبا والنادي الرياضي وقاعات المناسبات والاجتماعات.", "A hotel in Al Khuwair, Muscat, with rooms and suites, a restaurant, pool, spa, gym, events hall and meeting rooms.")}</p></Band>
    <Welcome c={c} l={l} />{c.ownerAr && <Band tint><div className="flex flex-wrap items-center gap-10"><img src="/brand/funun.png" alt="" width={200} height={177} className="mix-blend-multiply" /><div><H2>{t("الشركة المشغّلة", "Operating company")}</H2><p className="-mt-4 max-w-prose text-lg">{t(c.ownerAr, c.ownerEn || c.ownerAr)}</p></div></div></Band>}{pol && <Band><H2>{t("سياسات الفندق", "Hotel policies")}</H2><p className="max-w-prose whitespace-pre-line">{pol}</p></Band>}</>;
}
