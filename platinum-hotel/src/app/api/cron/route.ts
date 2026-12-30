import { createHash, timingSafeEqual } from "node:crypto";
import { runJobs } from "@/server/jobs";
const h = (x: string) => createHash("sha256").update(x).digest();
export async function POST(req: Request) { const k = process.env.CRON_SECRET, g = req.headers.get("authorization") ?? ""; if (!k || !timingSafeEqual(h(g), h(`Bearer ${k}`))) return new Response("Forbidden", { status: 403 }); return Response.json(await runJobs()); }
