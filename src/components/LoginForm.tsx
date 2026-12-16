"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { api } from "@/lib/api";
import { addDot } from "@/lib/pattern";

const DOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const centre = (dot: number) => ({ x: 50 + ((dot - 1) % 3) * 100, y: 50 + Math.floor((dot - 1) / 3) * 100 });

export default function LoginForm() {
  const [path, setPath] = useState<number[]>([]);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Pointer events can arrive faster than re-renders, so the live path is kept in a ref.
  const drawn = useRef<number[]>([]);
  const drawing = useRef(false);

  function show(next: number[]) {
    drawn.current = next;
    setPath(next);
  }

  function track(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 300;
    const y = ((event.clientY - box.top) / box.height) * 300;
    setFinger({ x, y });
    const hit = DOTS.find((dot) => Math.hypot(x - centre(dot).x, y - centre(dot).y) < 36);
    if (hit) show(addDot(drawn.current, hit));
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (busy) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    setError("");
    show([]);
    track(event);
  }

  async function unlock() {
    drawing.current = false;
    setFinger(null);
    const pattern = drawn.current.join("");
    if (!pattern) return;
    if (pattern.length < 4) {
      show([]);
      return setError("Join at least 4 dots.");
    }
    setBusy(true);
    try {
      await api("/api/login", "POST", { pattern });
      location.assign("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function keys(event: KeyboardEvent) {
    if (busy) return;
    if (/^[1-9]$/.test(event.key)) {
      setError("");
      show(addDot(error ? [] : drawn.current, Number(event.key)));
    } else if (event.key === "Enter") void unlock();
    else if (event.key === "Escape") show([]);
  }

  const points = [...path.map(centre), ...(finger && path.length ? [finger] : [])];

  return (
    <main className="login">
      <h1 className="title">
        Words of
        <br />
        Wisdom
      </h1>
      <div className={`panel login-panel${error ? " shake" : ""}`} key={error}>
        <p>Halt! Draw the secret shape.</p>
        <svg
          className={`pattern${error ? " wrong" : ""}`}
          viewBox="0 0 300 300"
          role="application"
          aria-label="Unlock pattern. Drag across the dots, or type dot numbers 1 to 9 and press Enter."
          tabIndex={0}
          onPointerDown={start}
          onPointerMove={(e) => drawing.current && track(e)}
          onPointerUp={() => drawing.current && void unlock()}
          onPointerCancel={() => {
            drawing.current = false;
            setFinger(null);
            show([]);
          }}
          onKeyDown={keys}
        >
          {points.length > 1 && <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} />}
          {DOTS.map((dot) => (
            <circle
              key={dot}
              cx={centre(dot).x}
              cy={centre(dot).y}
              r={path.includes(dot) ? 22 : 15}
              className={path.includes(dot) ? "on" : undefined}
            />
          ))}
        </svg>
        <p className={error ? "error" : "hint"} role="status">
          {error || (busy ? "Checking…" : "Lift your finger to unlock.")}
        </p>
      </div>
    </main>
  );
}
