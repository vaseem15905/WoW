"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { addMonths, dayKey, startOfMonth } from "@/lib/date";
import type { Entry, Media } from "@/lib/types";
import Calendar from "./Calendar";
import EntrySheet from "./EntrySheet";
import Viewer from "./Viewer";

const SHOUTS = ["POW!", "BAM!", "ZAP!", "BOOM!", "KAPOW!"];

export default function Journal() {
  // Dates depend on the phone's timezone, so nothing is drawn until mounted.
  const [today, setToday] = useState<Date | null>(null);
  const [month, setMonth] = useState<Date | null>(null);
  const [selected, setSelected] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<{ entry: Entry | null } | null>(null);
  const [viewing, setViewing] = useState<Media | null>(null);
  const [shout, setShout] = useState("");
  const latest = useRef(0);

  useEffect(() => {
    const refresh = () => setToday(new Date());
    const now = new Date();
    setToday(now);
    setMonth(startOfMonth(now));
    setSelected(dayKey(now));
    // An installed app can stay open past midnight.
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const load = useCallback(async (target: Date) => {
    const request = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ from: target.toISOString(), to: addMonths(target, 1).toISOString() });
      const data = await api<{ entries: Entry[] }>(`/api/entries?${query}`);
      if (request === latest.current) setEntries(data.entries);
    } catch (e) {
      if (request === latest.current) setError((e as Error).message);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (month) void load(month);
  }, [month, load]);

  const byDay = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of entries) {
      const key = dayKey(new Date(entry.entryAt));
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return map;
  }, [entries]);

  if (!today || !month) return <main className="app" />;

  function showMonth(target: Date) {
    setEntries([]);
    setLoading(true);
    setMonth(target);
  }

  function changeMonth(step: number) {
    const next = addMonths(month!, step);
    const isCurrent = next.getTime() === startOfMonth(today!).getTime();
    setSelected(dayKey(isCurrent ? today! : next));
    showMonth(next);
  }

  function goTo(date: Date) {
    const target = startOfMonth(date);
    setSelected(dayKey(date));
    if (target.getTime() === month!.getTime()) void load(target);
    else showMonth(target);
  }

  function saved(date: Date, isNew: boolean) {
    setSheet(null);
    goTo(date);
    setShout(isNew ? SHOUTS[Math.floor(Math.random() * SHOUTS.length)] : "DONE!");
    setTimeout(() => setShout(""), 1100);
  }

  async function logout() {
    await api("/api/logout", "POST").catch(() => undefined);
    location.assign("/login");
  }

  const [year, monthNumber, dayNumber] = selected.split("-").map(Number);
  const selectedDate = new Date(year, monthNumber - 1, dayNumber);
  const dayEntries = byDay.get(selected) ?? [];

  return (
    <main className="app">
      <header className="masthead">
        <h1 className="title">Words of Wisdom</h1>
        <button className="lock" onClick={logout} aria-label="Lock the app">
          🔒
        </button>
      </header>

      <div className="layout">
        <Calendar
          month={month}
          todayKey={dayKey(today)}
          selected={selected}
          byDay={byDay}
          onSelect={setSelected}
          onStep={changeMonth}
          onToday={() => goTo(today)}
        />

        <section className="day" aria-live="polite">
          <h2 className="day-title">
            {selectedDate.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </h2>

          {error ? (
            <div className="panel notice" role="alert">
              <p>{error}</p>
              <button className="btn" onClick={() => load(month)}>
                Try again
              </button>
            </div>
          ) : loading && !dayEntries.length ? (
            <p className="notice">Flipping pages…</p>
          ) : !dayEntries.length ? (
            <div className="bubble empty">
              <p>Zzz… no wisdom on this day.</p>
              <p>Hit the big + and say something clever!</p>
            </div>
          ) : (
            <ul className="entries">
              {dayEntries.map((entry) => (
                <li key={entry.id}>
                  <article className="bubble">
                    <p className="words">{entry.body}</p>
                    {entry.media.length > 0 && (
                      <div className="thumbs">
                        {entry.media.map((m) => (
                          <button
                            key={m.id}
                            className="thumb"
                            onClick={() => setViewing(m)}
                            aria-label={m.kind === "video" ? "Play video" : "Open photo"}
                          >
                            {m.thumbPath && <img src={`/api/media/${m.thumbPath}`} alt="" loading="lazy" />}
                            {m.kind === "video" && <span className="play">▶</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                  <footer className="meta">
                    <time dateTime={entry.entryAt}>
                      {new Date(entry.entryAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </time>
                    <button className="btn small" onClick={() => setSheet({ entry })}>
                      ✏️ Edit
                    </button>
                  </footer>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="add-wrap">
        <button className="add" onClick={() => setSheet({ entry: null })} aria-label="Add words of wisdom">
          <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
            <path d="M12 4v16M4 12h16" />
          </svg>
        </button>
      </div>

      {sheet && <EntrySheet entry={sheet.entry} onClose={() => setSheet(null)} onSaved={saved} />}
      {viewing && <Viewer media={viewing} onClose={() => setViewing(null)} />}
      {shout && (
        <div className="shout" role="status">
          <span>{shout}</span>
        </div>
      )}
    </main>
  );
}
