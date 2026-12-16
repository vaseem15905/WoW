import { db, fail, guarded, readJson, removeFiles, toMediaRows } from "@/lib/server";
import { isId, parseBody, parseDate, parseMedia, withinLimits } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };

async function existingMedia(entryId: string) {
  const { data, error } = await db().from("media").select("id, kind, path, thumb_path").eq("entry_id", entryId);
  if (error) throw error;
  return data as { id: string; kind: string; path: string; thumb_path: string | null }[];
}

export const PATCH = guarded<Context>(async (request, { params }) => {
  const { id } = await params;
  if (!isId(id)) return fail(404, "Entry not found.");

  const input = await readJson(request);
  const body = parseBody(input.body);
  const entryAt = parseDate(input.entryAt);
  const added = parseMedia(input.media);
  const removeIds = Array.isArray(input.removeMedia) ? input.removeMedia.filter(isId) : [];
  if (!body) return fail(400, "Write something first (up to 5000 letters).");
  if (!entryAt) return fail(400, "That date does not look right.");
  if (!added) return fail(400, "Those files could not be saved.");

  const current = await existingMedia(id);
  const removed = current.filter((m) => removeIds.includes(m.id));
  const kept = current.filter((m) => !removeIds.includes(m.id));
  if (!withinLimits([...kept, ...added])) return fail(400, "Up to 4 photos and 1 video per entry.");

  const updated = await db()
    .from("entries")
    .update({ body, entry_at: entryAt, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (updated.error) throw updated.error;
  if (!updated.data.length) return fail(404, "Entry not found.");

  if (added.length) {
    const inserted = await db().from("media").insert(toMediaRows(id, added));
    if (inserted.error) throw inserted.error;
  }
  if (removed.length) {
    const deleted = await db().from("media").delete().in("id", removed.map((m) => m.id));
    if (deleted.error) throw deleted.error;
    await removeFiles(removed.flatMap((m) => [m.path, m.thumb_path]));
  }
  return Response.json({ ok: true });
});

export const DELETE = guarded<Context>(async (_request, { params }) => {
  const { id } = await params;
  if (!isId(id)) return fail(404, "Entry not found.");
  const media = await existingMedia(id);
  const { error } = await db().from("entries").delete().eq("id", id);
  if (error) throw error;
  await removeFiles(media.flatMap((m) => [m.path, m.thumb_path]));
  return Response.json({ ok: true });
});
