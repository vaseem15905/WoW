"use client";

import { useRef, type TouchEvent } from "react";
import { dayKey, monthCells } from "@/lib/date";
import type { Entry } from "@/lib/types";

type Props = {
  month: Date;
  todayKey: string;
  selected: string;
  byDay: Map<string, Entry[]>;
  onSelect: (key: string) => void;
  onStep: (step: number) => void;
  onToday: () => void;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Calendar({ month, todayKey, selected, byDay, onSelect, onStep, onToday }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const label = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  function touchStart(event: TouchEvent) {
    start.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  function touchEnd(event: TouchEvent) {
    if (!start.current) return;
    const dx = event.changedTouches[0].clientX - start.current.x;
    const dy = event.changedTouches[0].clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onStep(dx < 0 ? 1 : -1);
  }

  return (
    <section className="panel calendar" onTouchStart={touchStart} onTouchEnd={touchEnd}>
      <div className="cal-head">
        <button className="btn arrow" onClick={() => onStep(-1)} aria-label="Previous month">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button className="month" onClick={onToday} title="Back to today">
          {label}
        </button>
        <button className="btn arrow" onClick={() => onStep(1)} aria-label="Next month">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="grid" key={label}>
        {WEEKDAYS.map((d) => (
          <abbr key={d} className="weekday" title={d}>
            {d[0]}
          </abbr>
        ))}
        {monthCells(month).map((date, index) => {
          if (!date) return <span key={`blank-${index}`} />;
          const key = dayKey(date);
          const list = byDay.get(key) ?? [];
          const photo = list.flatMap((e) => e.media).find((m) => m.thumbPath)?.thumbPath;
          const classes = [
            "cell",
            list.length && `full tone-${date.getDate() % 3}`,
            photo && "photo",
            key === todayKey && "today",
            key === selected && "selected",
          ];
          return (
            <button
              key={key}
              className={classes.filter(Boolean).join(" ")}
              onClick={() => onSelect(key)}
              aria-pressed={key === selected}
              aria-label={`${date.toDateString()}, ${list.length} ${list.length === 1 ? "entry" : "entries"}`}
              style={photo ? { backgroundImage: `url(/api/media/${photo})` } : undefined}
            >
              <span className="num">{date.getDate()}</span>
              {list.length > 1 && <span className="count">{list.length}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
