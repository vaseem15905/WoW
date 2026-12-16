"use client";

import type { Entry, Media } from "@/lib/types";
import Icon from "./Icon";
import Modal from "./Modal";
import RichText from "./RichText";

type Props = { entry: Entry; onClose: () => void; onEdit: () => void; onMedia: (media: Media) => void };

/** One entry, in full. */
export default function Reader({ entry, onClose, onEdit, onMedia }: Props) {
  const when = new Date(entry.entryAt);
  return (
    <Modal className="sheet" label="Entry" onClose={onClose}>
      <article className="reader">
        <div className="sheet-head">
          <h2>{when.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</h2>
          <button className="btn close" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <p className="reader-time">
          <Icon name="clock" size={18} />
          {when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </p>
        <div className="words bubble">
          <RichText body={entry.body} />
        </div>
        {entry.media.map((m) => (
          <button
            key={m.id}
            className="reader-media"
            onClick={() => onMedia(m)}
            aria-label={m.kind === "video" ? "Play video" : "Open photo"}
          >
            {m.kind === "image" ? (
              <img src={`/api/media/${m.path}`} alt="" loading="lazy" />
            ) : (
              <>
                {m.thumbPath && <img src={`/api/media/${m.thumbPath}`} alt="" />}
                <span className="play">
                  <Icon name="play" size={14} />
                </span>
              </>
            )}
          </button>
        ))}
        <button className="btn red" onClick={onEdit}>
          <Icon name="pencil" size={18} /> Edit
        </button>
      </article>
    </Modal>
  );
}
