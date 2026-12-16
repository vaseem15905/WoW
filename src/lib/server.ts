import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { missingEnv, sessionSecret } from "./env";
import { verifyToken } from "./token";
import type { Entry, MediaKind, NewMedia } from "./types";

export const COOKIE = "wow_session";
export const BUCKET = "media";

let client: SupabaseClient | undefined;

export function db(): SupabaseClient {
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Wraps a route handler with the session check and uniform error handling. */
export function guarded<C>(handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    if (missingEnv().length) return fail(503, "The server is not set up yet. Check the .env file.");
    const token = (await cookies()).get(COOKIE)?.value;
    if (!verifyToken(token, sessionSecret())) return fail(401, "Please unlock the app again.");
    try {
      return await handler(request, context);
    } catch (error) {
      console.error(error);
      return fail(500, "The database did not respond. Try again.");
    }
  };
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const data: unknown = await request.json().catch(() => null);
  return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
}

export const ENTRY_COLUMNS =
  "id, body, entry_at, media(id, kind, path, thumb_path, width, height, bytes, duration_s, created_at)";

type MediaRow = {
  id: string;
  kind: MediaKind;
  path: string;
  thumb_path: string | null;
  width: number | null;
  height: number | null;
  bytes: number;
  duration_s: number | null;
  created_at: string;
};

export function toEntry(row: { id: string; body: string; entry_at: string; media: MediaRow[] | null }): Entry {
  return {
    id: row.id,
    body: row.body,
    entryAt: row.entry_at,
    media: [...(row.media ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((m) => ({
        id: m.id,
        kind: m.kind,
        path: m.path,
        thumbPath: m.thumb_path,
        width: m.width,
        height: m.height,
        bytes: m.bytes,
        duration: m.duration_s,
      })),
  };
}

export const toMediaRows = (entryId: string, media: NewMedia[]) =>
  media.map((m, index) => ({
    entry_id: entryId,
    kind: m.kind,
    path: m.path,
    thumb_path: m.thumbPath,
    width: m.width,
    height: m.height,
    bytes: m.bytes,
    duration_s: m.duration,
    // Distinct timestamps keep the order the files were picked in.
    created_at: new Date(Date.now() + index).toISOString(),
  }));

export async function removeFiles(paths: (string | null)[]) {
  const names = paths.filter((p): p is string => Boolean(p));
  if (!names.length) return;
  const { error } = await db().storage.from(BUCKET).remove(names);
  // The entry is already gone; a leftover file only costs space.
  if (error) console.error("Could not remove files", names, error);
}
