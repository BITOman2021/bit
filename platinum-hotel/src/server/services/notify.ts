import { s, type Tx } from "@/db/client";
export type NotifyEvent = "booking_received" | "booking_confirmed" | "booking_changed" | "booking_cancelled" | "payment_received" | "reminder_arrival" | "ticket_confirmed" | "service_confirmed" | "event_quotation" | "password_reset";
/** Queue a message in the same transaction as the change it reports. Delivery happens later in the outbox worker. */
export async function notify(tx: Tx, event: NotifyEvent, to: { phone?: string | null; email?: string | null; language: string }, payload: Record<string, string>, related?: { type: string; id: string }) {
  const base = { event, language: to.language, payload, relatedType: related?.type, relatedId: related?.id };
  const rows = [to.phone && event !== "password_reset" ? { ...base, channel: "whatsapp" as const, recipient: to.phone } : null, to.email ? { ...base, channel: "email" as const, recipient: to.email } : null].filter((x) => x !== null);
  if (rows.length) await tx.insert(s.notifications).values(rows).onConflictDoNothing();
}
