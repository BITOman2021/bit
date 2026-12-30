export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.DISABLE_WORKER === "1" || process.env.NEXT_PHASE === "phase-production-build" || !process.env.DATABASE_URL) return;
  const { runJobs } = await import("./server/jobs"); setInterval(() => { runJobs().catch((e) => console.error("jobs", e)); }, 60_000).unref();
}
