import { BUCKET, db, fail, guarded } from "@/lib/server";
import { isImageName, isVideoName } from "@/lib/validate";

type Context = { params: Promise<{ name: string }> };

export const GET = guarded<Context>(async (_request, { params }) => {
  const { name } = await params;
  const bucket = db().storage.from(BUCKET);

  // Images are served from one stable address so the phone downloads each only once.
  if (isImageName(name)) {
    const { data, error } = await bucket.download(name);
    if (error) return fail(404, "File not found.");
    return new Response(data, {
      headers: {
        "Content-Type": name.endsWith(".webp") ? "image/webp" : "image/jpeg",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  }
  // Videos need range requests, so send the player to a short-lived storage link.
  if (isVideoName(name)) {
    const { data, error } = await bucket.createSignedUrl(name, 3600);
    if (error) return fail(404, "File not found.");
    return new Response(null, { status: 302, headers: { Location: data.signedUrl, "Cache-Control": "no-store" } });
  }
  return fail(404, "File not found.");
});
