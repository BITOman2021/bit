import { db } from "@/db/client";
import { property } from "@/server/services/context";
import { renderPdf, reportHtml } from "@/server/services/pdf";
import { runReport, toExcel } from "@/server/services/reports";
import { explain, session } from "@/server/web";
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const x = await session(); if (!x || x.employee.mustChangePassword) return new Response("Forbidden", { status: 403 }); const { key } = await params, q = new URL(req.url).searchParams, from = q.get("from") ?? "", to = q.get("to") ?? "", l = q.get("l") === "en" ? "en" as const : "ar" as const; if (![from, to].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)))) return new Response("Bad request", { status: 400 });
  try {
    const r = await runReport(db, x.actor, key, from, to, l); if (q.get("format") === "xlsx") return new Response(new Uint8Array(await toExcel(r, from, to, l)), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${key}-${from}-${to}.xlsx"`, "cache-control": "private, no-store" } });
    const h = await property(db); return new Response(new Uint8Array(await renderPdf(reportHtml(r, from, to, h as never, l), { locale: l, landscape: r.cols.length > 6 })), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${key}-${from}-${to}.pdf"`, "cache-control": "private, no-store" } });
  } catch (e) { const z = explain(e); return new Response(z[l], { status: z.code === "FORBIDDEN" ? 403 : 400 }); }
}
