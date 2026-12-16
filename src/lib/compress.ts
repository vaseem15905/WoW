import { EXT_BY_TYPE, LIMITS, type MediaKind } from "./types";

export type Prepared = {
  kind: MediaKind;
  file: Blob;
  thumb: Blob | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  note?: string;
};

const PHOTO_EDGE = 1280;
const PHOTO_BYTES = 150 * 1024;
const THUMB_EDGE = 240;
const VIDEO_SHORT_SIDE = 480;
const AUDIO_BITRATE = 96_000; // the lowest AAC bitrate several browsers accept

function draw(source: CanvasImageSource, width: number, height: number, edge: number) {
  const scale = Math.min(1, edge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This phone ran out of memory. Try fewer photos.");
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** WebP where the browser can write it, JPEG otherwise (notably iPhone Safari). */
async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const webp = await toBlob(canvas, "image/webp", quality);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob(canvas, "image/jpeg", quality);
  if (!jpeg) throw new Error("This photo could not be processed.");
  return jpeg;
}

export async function prepareImage(source: File): Promise<Prepared> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${source.name}" is not a photo this browser can read.`);
  }
  try {
    let edge = PHOTO_EDGE;
    let quality = 0.78;
    let canvas = draw(bitmap, bitmap.width, bitmap.height, edge);
    let file = await encode(canvas, quality);
    // Lower the quality first, then the size, until it fits.
    for (let step = 0; step < 8 && file.size > PHOTO_BYTES; step++) {
      if (quality > 0.55) quality -= 0.08;
      else canvas = draw(bitmap, bitmap.width, bitmap.height, (edge = Math.round(edge * 0.82)));
      file = await encode(canvas, quality);
    }
    const thumb = await encode(draw(bitmap, bitmap.width, bitmap.height, THUMB_EDGE), 0.7);
    return { kind: "image", file, thumb, width: canvas.width, height: canvas.height, duration: null };
  } finally {
    bitmap.close();
  }
}

export async function prepareVideo(source: File, onProgress: (fraction: number) => void): Promise<Prepared> {
  const media = await import("mediabunny");
  const input = new media.Input({ source: new media.BlobSource(source), formats: media.ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null);
    if (!track) throw new Error("That file is not a video this app can read.");
    const duration = await input.computeDuration();
    const sourceWidth = await track.getDisplayWidth();
    const sourceHeight = await track.getDisplayHeight();

    let thumb: Blob | null = null;
    try {
      const frame = await new media.CanvasSink(track).getCanvas(Math.min(0.5, duration / 2));
      if (frame) {
        const { width, height } = frame.canvas;
        thumb = await encode(draw(frame.canvas, width, height, THUMB_EDGE), 0.7);
      }
    } catch {
      // A missing preview is fine; a placeholder is shown.
    }

    const scale = Math.min(1, VIDEO_SHORT_SIDE / Math.min(sourceWidth, sourceHeight));
    const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2);
    const width = even(sourceWidth);
    const height = even(sourceHeight);
    const trimmed = duration > LIMITS.videoSeconds + 0.5;
    const usableAsIs = !trimmed && source.size <= LIMITS.fileBytes && Boolean(EXT_BY_TYPE[source.type]);
    const original: Prepared = {
      kind: "video",
      file: source,
      thumb,
      width: sourceWidth,
      height: sourceHeight,
      duration,
    };

    try {
      // Some browsers cannot write AAC sound themselves; add an encoder only for them.
      // Check with this clip's own settings: support varies by bitrate, rate and channels.
      const sound = await input.getPrimaryAudioTrack();
      const settings = sound && {
        numberOfChannels: await sound.getNumberOfChannels(),
        sampleRate: await sound.getSampleRate(),
        bitrate: AUDIO_BITRATE,
      };
      if (settings && !(await media.canEncodeAudio("aac", settings))) {
        const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
        registerAacEncoder();
      }
      const target = new media.BufferTarget();
      const output = new media.Output({ format: new media.Mp4OutputFormat({ fastStart: "in-memory" }), target });
      const conversion = await media.Conversion.init({
        input,
        output,
        tracks: "primary",
        video: { width, height, fit: "fill", codec: "avc", bitrate: 650_000, frameRate: 30, forceTranscode: true },
        audio: { codec: "aac", bitrate: AUDIO_BITRATE, forceTranscode: true },
        trim: trimmed ? { start: 0, end: LIMITS.videoSeconds } : undefined,
        tags: {}, // drops location and device details
        showWarnings: false,
      });
      if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.isVideoTrack())) {
        throw new Error("unsupported");
      }
      const silent = conversion.discardedTracks.some((d) => d.track.isAudioTrack());
      if (silent && usableAsIs) return original;

      conversion.onProgress = (progress) => onProgress(progress);
      await conversion.execute();
      if (!target.buffer || target.buffer.byteLength > LIMITS.fileBytes) throw new Error("too big");

      const notes = [
        trimmed ? `Only the first ${LIMITS.videoSeconds} seconds are kept.` : "",
        silent ? "This browser could not keep the sound." : "",
      ];
      return {
        kind: "video",
        file: new Blob([target.buffer], { type: "video/mp4" }),
        thumb,
        width,
        height,
        duration: Math.min(duration, LIMITS.videoSeconds),
        note: notes.filter(Boolean).join(" ") || undefined,
      };
    } catch {
      if (usableAsIs) return original;
      throw new Error(
        `This browser cannot shrink that video. Pick one under ${LIMITS.videoSeconds} seconds and 5 MB, or try Chrome.`,
      );
    }
  } finally {
    input.dispose();
  }
}
