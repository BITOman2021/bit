import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Folio } from "@/components/folio";
import { Page } from "@/components/ui";
import { db, s } from "@/db/client";
import { guard } from "@/server/web";
export default async function P({ params }: { params: Promise<{ id: string }> }) { const c = await guard("finance.view", "finance.collect", "finance.manage"), { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound(); const [f] = await db.select().from(s.folios).where(eq(s.folios.id, id)); if (!f) notFound(); return <Page title={f.title}><Folio c={c} id={id} /></Page>; }
