import { NextResponse } from "next/server";
import { missingEnv, sessionSecret, unlockPattern } from "@/lib/env";
import { COOKIE, db, fail, readJson } from "@/lib/server";
import { createToken, safeEqual, SESSION_DAYS } from "@/lib/token";

const WINDOW_MS = 15 * 60_000;
const PER_IP = 5;
const OVERALL = 30;

export async function POST(request: Request) {
  const missing = missingEnv();
  if (missing.length) return fail(503, `Add these to .env, then restart: ${missing.join(", ")}`);

  const { pattern } = await readJson(request);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const attempts = () => db().from("login_attempts");

  // Record first, then count, so parallel guesses cannot slip under the limit.
  const inserted = await attempts().insert({ ip });
  const mine = await attempts().select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", since);
  const all = await attempts().select("id", { count: "exact", head: true }).gte("created_at", since);
  const error = inserted.error ?? mine.error ?? all.error;
  if (error) {
    console.error(error);
    return fail(500, "Cannot reach the database. Did you run supabase/schema.sql?");
  }
  if ((mine.count ?? 0) > PER_IP || (all.count ?? 0) > OVERALL) {
    return fail(429, "Too many tries. Wait 15 minutes.");
  }
  if (typeof pattern !== "string" || !safeEqual(pattern, unlockPattern())) return fail(401, "Wrong shape. Try again!");

  await attempts().delete().eq("ip", ip);
  await attempts().delete().lt("created_at", since);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, createToken(sessionSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return response;
}
