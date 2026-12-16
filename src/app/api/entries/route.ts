import { db, ENTRY_COLUMNS, fail, guarded, readJson, toEntry, toMediaRows } from "@/lib/server";
import { parseBody, parseDate, parseMedia, withinLimits } from "@/lib/validate";

export const GET = guarded(async (request) => {
  const params = new URL(request.url).searchParams;
  const from = parseDate(params.get("from"));
  const to = parseDate(params.get("to"));
  if (!from || !to) return fail(400, "Bad date range.");

  const { data, error } = await db()
    .from("entries")
    .select(ENTRY_COLUMNS)
    .gte("entry_at", from)
    .lt("entry_at", to)
    .order("entry_at", { ascending: true });
  if (error) throw error;
  return Response.json({ entries: data.map(toEntry) });
});

export const POST = guarded(async (request) => {
  const input = await readJson(request);
  const body = parseBody(input.body);
  const entryAt = parseDate(input.entryAt);
  const media = parseMedia(input.media);
  if (!body) return fail(400, "Write something first (up to 5000 letters).");
  if (!entryAt) return fail(400, "That date does not look right.");
  if (!media || !withinLimits(media)) return fail(400, "Up to 4 photos and 1 video per entry.");

  const { data, error } = await db().from("entries").insert({ body, entry_at: entryAt }).select("id").single();
  if (error) throw error;

  if (media.length) {
    const inserted = await db().from("media").insert(toMediaRows(data.id, media));
    if (inserted.error) {
      await db().from("entries").delete().eq("id", data.id);
      throw inserted.error;
    }
  }
  return Response.json({ id: data.id }, { status: 201 });
});
