"use client";

import type { Media } from "@/lib/types";
import Modal from "./Modal";

export default function Viewer({ media, onClose }: { media: Media; onClose: () => void }) {
  const src = `/api/media/${media.path}`;
  return (
    <Modal className="viewer" label="Attachment" onClose={onClose}>
      <button className="btn close" onClick={onClose} aria-label="Close">
        ✕
      </button>
      {media.kind === "video" ? (
        <video
          src={src}
          poster={media.thumbPath ? `/api/media/${media.thumbPath}` : undefined}
          controls
          autoPlay
          playsInline
        />
      ) : (
        <img src={src} alt="Attached photo" />
      )}
    </Modal>
  );
}
