"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = { className: string; label: string; onClose: () => void; children: ReactNode };

/** Native dialog: traps focus, and closes with Escape or Android's back gesture. */
export default function Modal({ className, label, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  );
}
