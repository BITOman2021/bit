import { SiteForm } from "@/components/siteclient";
import { Ask, Band, Top } from "@/components/site";
import { field } from "@/components/sitefields";
import { roomSignIn } from "@/server/actions/site";
import { langOf, site, type Loc } from "@/server/site";
export const generateMetadata = async ({ params }: Loc) => ({ title: langOf((await params).locale) === "ar" ? "خدمة الغرف" : "Room service" });
export default async function P({ params, searchParams }: Loc & { searchParams: Promise<{ room?: string }> }) {
  const l = langOf((await params).locale), t = (a: string, e: string) => (l === "ar" ? a : e), x = field(l), { phone, photos } = await site(), room = (await searchParams).room?.slice(0, 10);
  return <><Top l={l} title={t("خدمة الغرف", "Room service")} lead={t("للنزلاء المقيمين: اطلب الطعام أو أي خدمة إلى غرفتك.", "For guests staying with us: order food or ask for anything to your room.")} photo={photos("department", "restaurant")[0]} /><Band><div className="grid gap-12 lg:grid-cols-2"><SiteForm l={l} action={roomSignIn.bind(null, l)} submit={t("الدخول إلى خدمة الغرف", "Open room service")} fields={[x("room", "رقم الغرفة", "Room number", "text", { ltr: true, max: 10, value: room }), x("phone", "الهاتف المسجل في الحجز", "Phone on the booking", "tel", { ltr: true })]} /><Ask l={l} phone={phone}>{t("إن لم تستطع الدخول، اتصل بالاستقبال وسنأخذ طلبك.", "If you cannot get in, call reception and we will take your order.")}</Ask></div></Band></>;
}
