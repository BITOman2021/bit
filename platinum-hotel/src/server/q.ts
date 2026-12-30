import type { SQL } from "drizzle-orm";
import { asc, eq, sql } from "drizzle-orm";
import { db, s } from "@/db/client";
import type { Lang } from "@/lib/labels";
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const q = async <T extends Row = Row>(x: SQL) => (await db.execute<T>(x)).rows;
export const one = async <T extends Row = Row>(x: SQL) => (await q<T>(x))[0] as T | undefined;
const nm = (l: Lang) => (x: { nameAr: string; nameEn: string }) => (l === "ar" ? x.nameAr : x.nameEn);
type O = Promise<[string, string][]>;
/* choices for select boxes */
export const typeOptions = async (l: Lang): O => (await db.select().from(s.roomTypes).where(eq(s.roomTypes.active, true)).orderBy(s.roomTypes.sort, s.roomTypes.basePrice)).map((x) => [x.id, nm(l)(x)]);
export const roomOptions = async (): O => (await db.select().from(s.rooms).where(eq(s.rooms.active, true)).orderBy(s.rooms.floor, s.rooms.number)).map((x) => [x.id, x.number]);
export const staffOptions = async (dept?: string): O => (await q(sql`select id,name,position from employees e where active ${dept ? sql`and (exists(select 1 from employee_departments d where d.employee_id=e.id and d.department=${dept}))` : sql``} order by name`)).map((x) => [x.id, x.position ? `${x.name} (${x.position})` : x.name]);
export const corpOptions = async (): O => (await db.select().from(s.corporateAccounts).where(eq(s.corporateAccounts.active, true)).orderBy(asc(s.corporateAccounts.name))).map((x) => [x.id, x.name]);
export const venueOptions = async (l: Lang): O => (await db.select().from(s.meetingRooms).where(eq(s.meetingRooms.active, true)).orderBy(s.meetingRooms.kind)).map((x) => [x.id, `${nm(l)(x)} (${x.capacity})`]);
export const inHouseOptions = async (): O => (await q(sql`select r.id, g.full_name, string_agg(rm.number, ', ' order by rm.number) rooms from reservations r join guests g on g.id=r.guest_id join reservation_rooms rr on rr.reservation_id=r.id left join rooms rm on rm.id=rr.room_id where r.status='checked_in' group by r.id,g.full_name order by 3`)).map((x) => [x.id, `${x.rooms} – ${x.full_name}`]);
