import { randomUUID } from "node:crypto";
import { BUCKET, db, fail, guarded, readJson, removeFiles } from "@/lib/server";
import { EXT_BY_TYPE, LIMITS } from "@/lib/types";
import { isFileName } from "@/lib/validate";

// Each photo or video may come with a preview.
const MAX_FILES = (LIMITS.images + LIMITS.videos) * 2;

/** Hands out one-time upload links so files go straight from the phone to Supabase. */
export const POST = guarded(async (request) => {
  const { types } = await readJson(request);
  if (!Array.isArray(types) || !types.length || types.length > MAX_FILES || !types.every((t) => EXT_BY_TYPE[t])) {
    return fail(400, "That file type is not supported.");
  }
  const uploads = await Promise.all(
    types.map(async (type: string) => {
      const path = `${randomUUID()}.${EXT_BY_TYPE[type]}`;
      const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) throw error;
      return { path, url: data.signedUrl };
    }),
  );
  return Response.json({ uploads });
});

/** Cleans up after a failed save. Files that belong to an entry are left alone. */
export const DELETE = guarded(async (request) => {
  const { paths } = await readJson(request);
  const names = Array.isArray(paths) ? paths.filter(isFileName).slice(0, MAX_FILES) : [];
  if (names.length) {
    const main = await db().from("media").select("path").in("path", names);
    const thumbs = await db().from("media").select("thumb_path").in("thumb_path", names);
    if (main.error || thumbs.error) throw main.error ?? thumbs.error;
    const used = new Set([...main.data.map((r) => r.path), ...thumbs.data.map((r) => r.thumb_path)]);
    await removeFiles(names.filter((n) => !used.has(n)));
  }
  return Response.json({ ok: true });
});
