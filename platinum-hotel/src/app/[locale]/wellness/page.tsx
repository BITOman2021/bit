import { DeptPage } from "@/components/deptpage";
import { langOf, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "السبا والنادي الرياضي" : "Spa and gym" });
export default async function P({ params }: Loc) { const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e); return <DeptPage l={l} codes={["spa", "gym"]} title={t("السبا والنادي الرياضي", "Spa and gym")} lead={t("جلسات بموعد مسبق، ونادٍ رياضي للنزلاء والزوار.", "Treatments by appointment, and a gym for guests and visitors.")} />; }
