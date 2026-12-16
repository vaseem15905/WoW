import { missingEnv } from "@/lib/env";
import { db, fail } from "@/lib/server";

export const dynamic = "force-dynamic";

// Called daily by Vercel cron so the free Supabase project is not paused.
export async function GET() {
  if (missingEnv().length) return fail(503, "not configured");
  const { error } = await db().from("entries").select("id").limit(1);
  return error ? fail(503, "database unavailable") : Response.json({ ok: true });
}
