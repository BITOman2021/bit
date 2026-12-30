import { DeptPage } from "@/components/deptpage";
import { langOf, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "المسبح" : "Pool" });
export default async function P({ params }: Loc) { const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e); return <DeptPage l={l} codes={["pool"]} title={t("المسبح", "Pool")} lead={t("ادخل بتذكرة يومية أو خلال إقامتك.", "Come with a day ticket or during your stay.")} />; }
