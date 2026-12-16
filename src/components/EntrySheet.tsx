"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { api, putFile } from "@/lib/api";
import { prepareImage, prepareVideo, type Prepared } from "@/lib/compress";
import { toLocalInput } from "@/lib/date";
import { toHtml } from "@/lib/rich";
import { LIMITS, type Entry, type MediaKind, type NewMedia } from "@/lib/types";
import Editor from "./Editor";
import Icon from "./Icon";
import Modal from "./Modal";

type Pending = { key: string; kind: MediaKind; progress: number; ready?: Prepared; preview?: string };

type Props = { entry: Entry | null; onClose: () => void; onSaved: (date: Date, isNew: boolean) => void };

const DRAFT = "wow-draft";
const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function EntrySheet({ entry, onClose, onSaved }: Props) {
  const [initial] = useState(() => toHtml(entry?.body ?? localStorage.getItem(DRAFT) ?? ""));
  const [body, setBody] = useState(initial);
  const [when, setWhen] = useState(() => toLocalInput(entry ? new Date(entry.entryAt) : new Date()));
  const [timeChanged, setTimeChanged] = useState(false);
  const [removed, setRemoved] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const previews = useRef<string[]>([]);

  useEffect(() => () => previews.current.forEach(URL.revokeObjectURL), []);

  // Keeps unsent words safe if the phone closes the app.
  useEffect(() => {
    if (entry) return;
    if (body) localStorage.setItem(DRAFT, body);
    else localStorage.removeItem(DRAFT);
  }, [body, entry]);

  const kept = (entry?.media ?? []).filter((m) => !removed.includes(m.id));
  const total = (kind: MediaKind) =>
    kept.filter((m) => m.kind === kind).length + pending.filter((p) => p.kind === kind).length;
  const working = pending.some((p) => !p.ready);
  const tooLong = body.length > LIMITS.body;

  function close() {
    if (busy) return;
    // A new entry's words survive as a draft, so only other changes need a warning.
    const dirty = pending.length > 0 || removed.length > 0 || (entry && (timeChanged || body !== initial));
    if (dirty && !confirm("Throw away your changes?")) return;
    onClose();
  }

  async function pick(event: ChangeEvent<HTMLInputElement>, kind: MediaKind) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    setNote("");
    const room = (kind === "image" ? LIMITS.images : LIMITS.videos) - total(kind);
    if (files.length > room) setNote(`Up to ${LIMITS.images} photos and ${LIMITS.videos} video per entry.`);

    // One at a time: several large photos at once can exhaust a phone's memory.
    for (const file of files.slice(0, Math.max(0, room))) {
      const key = `${Date.now()}-${Math.random()}`;
      setPending((list) => [...list, { key, kind, progress: 0 }]);
      const update = (patch: Partial<Pending>) =>
        setPending((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
      try {
        const ready =
          kind === "image" ? await prepareImage(file) : await prepareVideo(file, (progress) => update({ progress }));
        const preview = ready.thumb ? URL.createObjectURL(ready.thumb) : undefined;
        if (preview) previews.current.push(preview);
        if (ready.note) setNote(ready.note);
        update({ ready, preview });
      } catch (e) {
        setPending((list) => list.filter((p) => p.key !== key));
        setError((e as Error).message);
      }
    }
  }

  /** Sends the compressed files to storage and returns what to record for each. */
  async function upload(items: Prepared[], uploaded: string[]): Promise<NewMedia[]> {
    if (!items.length) return [];
    const blobs = items.flatMap((item) => (item.thumb ? [item.file, item.thumb] : [item.file]));
    const { uploads } = await api<{ uploads: { path: string; url: string }[] }>("/api/uploads", "POST", {
      types: blobs.map((b) => b.type),
    });
    uploaded.push(...uploads.map((u) => u.path));

    const all = blobs.reduce((sum, b) => sum + b.size, 0);
    let done = 0;
    for (const [index, blob] of blobs.entries()) {
      await putFile(uploads[index].url, blob, (sent) =>
        setBusy(`Uploading ${Math.min(99, Math.round(((done + sent) / all) * 100))}%`),
      );
      done += blob.size;
    }

    let next = 0;
    return items.map((item) => ({
      kind: item.kind,
      path: uploads[next++].path,
      thumbPath: item.thumb ? uploads[next++].path : null,
      width: item.width,
      height: item.height,
      bytes: item.file.size,
      duration: item.duration,
    }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || tooLong || working || busy) return;
    // Untouched: a new entry gets this exact moment, an old one keeps its time.
    const date = timeChanged && when ? new Date(when) : entry ? new Date(entry.entryAt) : new Date();
    if (Number.isNaN(date.getTime())) return setError("That date does not look right.");

    setError("");
    setBusy("Saving…");
    const uploaded: string[] = [];
    try {
      const media = await upload(pending.map((p) => p.ready!), uploaded);
      setBusy("Saving…");
      await api(entry ? `/api/entries/${entry.id}` : "/api/entries", entry ? "PATCH" : "POST", {
        body: text,
        entryAt: date.toISOString(),
        media,
        removeMedia: removed,
      });
      if (!entry) localStorage.removeItem(DRAFT);
      onSaved(date, !entry);
    } catch (e) {
      if (uploaded.length) void api("/api/uploads", "DELETE", { paths: uploaded }).catch(() => undefined);
      setError((e as Error).message);
      setBusy("");
    }
  }

  async function destroy() {
    if (!entry || !confirm("Delete this wisdom forever?")) return;
    setBusy("Deleting…");
    try {
      await api(`/api/entries/${entry.id}`, "DELETE");
      onSaved(new Date(entry.entryAt), false);
    } catch (e) {
      setError((e as Error).message);
      setBusy("");
    }
  }

  return (
    <Modal className="sheet" label={entry ? "Edit entry" : "New entry"} onClose={close}>
      <form onSubmit={submit}>
        <div className="sheet-head">
          <h2>{entry ? "Fix it up!" : "So, what happened?"}</h2>
          <button type="button" className="btn close" onClick={close} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <Editor initial={initial} autoFocus={!entry} onChange={setBody} />
        {tooLong && (
          <p className="error" role="alert">
            That is a bit too long. Trim {body.length - LIMITS.body} letters.
          </p>
        )}

        <label className="when">
          <span>
            <Icon name="clock" /> When
          </span>
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => {
              setWhen(e.target.value);
              setTimeChanged(true);
            }}
          />
        </label>

        <div className="pickers">
          <label className={`btn blue${total("image") >= LIMITS.images ? " off" : ""}`}>
            <Icon name="camera" /> Photo
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => pick(e, "image")}
              disabled={Boolean(busy) || total("image") >= LIMITS.images}
            />
          </label>
          <label className={`btn blue${total("video") >= LIMITS.videos ? " off" : ""}`}>
            <Icon name="video" /> Video
            <input
              type="file"
              accept="video/*"
              onChange={(e) => pick(e, "video")}
              disabled={Boolean(busy) || total("video") >= LIMITS.videos}
            />
          </label>
        </div>

        {(kept.length > 0 || pending.length > 0) && (
          <ul className="thumbs">
            {kept.map((m) => (
              <li key={m.id} className="thumb">
                {m.thumbPath && <img src={`/api/media/${m.thumbPath}`} alt="" />}
                {m.kind === "video" && (
                  <span className="play">
                    <Icon name="play" size={14} />
                  </span>
                )}
                <button type="button" className="remove" onClick={() => setRemoved([...removed, m.id])} aria-label="Remove">
                  <Icon name="close" size={14} stroke={3.5} />
                </button>
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.key} className="thumb">
                {p.preview && <img src={p.preview} alt="" />}
                {p.ready ? (
                  <>
                    <span className="size">{size(p.ready.file.size)}</span>
                    <button
                      type="button"
                      className="remove"
                      onClick={() => setPending((list) => list.filter((x) => x.key !== p.key))}
                      aria-label="Remove"
                    >
                      <Icon name="close" size={14} stroke={3.5} />
                    </button>
                  </>
                ) : (
                  <span className="size">{p.kind === "video" ? `${Math.round(p.progress * 100)}%` : "…"}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        {working && <p className="hint">Squishing files to save space…</p>}
        {note && <p className="hint">{note}</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="actions">
          {entry && (
            <button type="button" className="btn" onClick={destroy} disabled={Boolean(busy)}>
              <Icon name="trash" /> Delete
            </button>
          )}
          <button className="btn red submit" disabled={!body.trim() || tooLong || working || Boolean(busy)}>
            {busy || (entry ? "Save changes" : "Submit!")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
