import { sql } from "drizzle-orm";
import { Badge, Do, Num, Op, Page, Section, Table } from "@/components/ui";
import { DEPARTMENTS } from "@/lib/access";
import { fmtDateTime } from "@/lib/core";
import { q, roomOptions } from "@/server/q";
import { guard } from "@/server/web";
export default async function P() {
  const c = await guard("maintenance.operate"), { t, l } = c, rows = await q(sql`select m.*,r.number room,e.name by from maintenance_requests m left join rooms r on r.id=m.room_id left join employees e on e.id=m.created_by order by m.status='resolved',array_position(array['urgent','high','normal','low'],m.priority),m.created_at desc limit 200`);
  return <Page title={t("الصيانة", "Maintenance")} actions={<Op c={c} op="mnt.create" cls="btn btn-main" options={{ roomId: await roomOptions() }} />}><Section pad={false}><Table empty={t("لا توجد طلبات صيانة", "No maintenance requests")} head={[t("الطلب", "Request"), t("المكان", "Place"), t("الأولوية", "Priority"), t("الحالة", "Status"), t("البلاغ", "Reported"), ""]} rows={rows.map((m) => { const d = DEPARTMENTS.find((x) => x.code === m.department); return [<span key="t"><b className="font-medium">{m.title}</b><span className="block text-xs text-mute"><Num>{m.number}</Num> {m.description}</span>{m.resolution && <span className="block text-xs text-good">{m.resolution}</span>}</span>, m.room ? <span key="r">{t("غرفة", "Room")} <Num>{m.room}</Num>{m.block_id && <span className="block text-xs text-warn">{t("خارج الخدمة", "Out of service")}</span>}</span> : d && t(d.ar, d.en), <Badge key="p" g="priority" k={m.priority} l={l} />, <Badge key="s" g="task" k={m.status} l={l} />, <span key="b">{fmtDateTime(m.created_at, l)}<span className="block text-xs text-mute">{m.by}</span></span>, <span key="x" className="flex justify-end gap-2">{m.status === "open" && <Do c={c} op="mnt.start" v={{ id: m.id }} />}{m.status !== "resolved" && <Op c={c} op="mnt.resolve" set={{ id: m.id }} />}</span>]; })} /></Section></Page>;
}
