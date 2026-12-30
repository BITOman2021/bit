import { VenuePage } from "@/components/venuepage";
import { langOf, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "غرف الاجتماعات" : "Meeting rooms" });
export default async function P({ params }: Loc) { const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e); return <VenuePage l={l} kind="meeting_room" title={t("غرف الاجتماعات", "Meeting rooms")} lead={t("لاجتماعات العمل والدورات والمقابلات في الخوير.", "For business meetings, training and interviews in Al Khuwair.")} />; }
