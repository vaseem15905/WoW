export const LIMITS = {
  body: 5000,
  images: 4,
  videos: 1,
  videoSeconds: 30,
  fileBytes: 5 * 1024 * 1024,
} as const;

export const EXT_BY_TYPE: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

export type MediaKind = "image" | "video";

export type NewMedia = {
  kind: MediaKind;
  path: string;
  thumbPath: string | null;
  width: number | null;
  height: number | null;
  bytes: number;
  duration: number | null;
};

export type Media = NewMedia & { id: string };

export type Entry = {
  id: string;
  body: string;
  entryAt: string;
  media: Media[];
};
