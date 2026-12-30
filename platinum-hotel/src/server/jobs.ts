import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { SYSTEM } from "./services/context";
import { processOutbox, queueReminders } from "./services/messaging";
import { expireHolds } from "./services/reservations";
let busy = false;
/** Regular housekeeping. Safe to run from several places at once: each step locks or skips what another run holds. */
export async function runJobs() {
  if (busy) return { skipped: true }; busy = true;
  try {
    const expired = await db.transaction((t) => expireHolds(t)), reminders = await db.transaction(async (t) => { const hour = Number((await t.execute<{ h: string }>(sql`select extract(hour from now() at time zone 'Asia/Muscat')::text h`)).rows[0].h); return hour >= 10 ? queueReminders(t) : 0; }), sent = await processOutbox();
    await db.execute(sql`delete from sessions where expires_at<now()`); await db.execute(sql`delete from rate_limits where reset_at<now()`); await db.execute(sql`delete from password_resets where expires_at<now()-interval '7 days'`);
    return { expired, reminders, sent, by: SYSTEM.name };
  } finally { busy = false; }
}
