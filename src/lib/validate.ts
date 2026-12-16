import { LIMITS, type NewMedia } from "./types.ts";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const IMAGE_NAME = new RegExp(`^${UUID}\\.(webp|jpg)$`);
const VIDEO_NAME = new RegExp(`^${UUID}\\.(mp4|mov|webm)$`);
const ID = new RegExp(`^${UUID}$`);

export const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
export const isImageName = (value: unknown): value is string => typeof value === "string" && IMAGE_NAME.test(value);
export const isVideoName = (value: unknown): value is string => typeof value === "string" && VIDEO_NAME.test(value);
export const isFileName = (value: unknown): value is string => isImageName(value) || isVideoName(value);

export function parseBody(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= LIMITS.body ? text : null;
}

export function parseDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  return year >= 1900 && year <= 2200 ? date.toISOString() : null;
}

const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1e9 ? value : null;

export function parseMedia(value: unknown): NewMedia[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > LIMITS.images + LIMITS.videos) return null;
  const out: NewMedia[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const { kind, path, thumbPath, width, height, bytes, duration } = item as Record<string, unknown>;
    if (kind !== "image" && kind !== "video") return null;
    if (!(kind === "image" ? isImageName(path) : isVideoName(path))) return null;
    if (thumbPath != null && !isImageName(thumbPath)) return null;
    out.push({
      kind,
      path: path as string,
      thumbPath: (thumbPath as string | null) ?? null,
      width: count(width) === null ? null : Math.round(width as number),
      height: count(height) === null ? null : Math.round(height as number),
      bytes: Math.round(count(bytes) ?? 0),
      duration: count(duration),
    });
  }
  return out;
}

export function withinLimits(media: { kind: string }[]): boolean {
  const videos = media.filter((m) => m.kind === "video").length;
  return videos <= LIMITS.videos && media.length - videos <= LIMITS.images;
}
