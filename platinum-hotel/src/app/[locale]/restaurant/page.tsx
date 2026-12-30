import { DeptPage } from "@/components/deptpage";
import { langOf, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "المطعم والمقهى" : "Restaurant and café" });
export default async function P({ params }: Loc) { const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e); return <DeptPage l={l} codes={["restaurant", "cafe"]} title={t("المطعم والمقهى", "Restaurant and café")} lead={t("للنزلاء وللزوار من خارج الفندق.", "Open to hotel guests and visitors.")} />; }
