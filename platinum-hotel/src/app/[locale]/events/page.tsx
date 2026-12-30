import { VenuePage } from "@/components/venuepage";
import { langOf, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "المناسبات" : "Events" });
export default async function P({ params }: Loc) { const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e); return <VenuePage l={l} kind="hall" title={t("المناسبات", "Events")} lead={t("أعراس وخطوبات وحفلات تخرج ومناسبات الشركات.", "Weddings, engagements, graduations and company celebrations.")} />; }
