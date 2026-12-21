"use client";

import { useEffect, useRef, useState } from "react";

type Match = {
  id: number;
  home: string;
  away: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeGoals: number | null;
  awayGoals: number | null;
  state: "live" | "done" | "upcoming" | "off";
  label: string;
};
type Competition = {
  id: number;
  name: string;
  logo: string | null;
  matches: Match[];
};
type Board = {
  competitions?: Competition[];
  anyLive: boolean;
  off?: boolean;
  waiting?: boolean;
  day?: string;
  pending?: boolean;
  ahead?: boolean;
  outOfRange?: boolean;
};

/** How far back the date picker goes (the admin keeps the same number of days). */
const HISTORY_DAYS = 31;
const ZONE = "Africa/Lagos";
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today in Lagos, yyyy-mm-dd. */
const lagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date());
const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const format = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(
    new Date(`${day}T12:00:00Z`),
  );

/**
 * The /sports/livescore list: one card per competition, for today, tomorrow or a past day picked above it
 * (the last month). Today refreshes every minute while a match is live, every 5 minutes otherwise,
 * and not while the tab is hidden. The picked day is kept in the address (#2026-12-20), so it can
 * be shared.
 */
export function LiveScoreBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [today, setToday] = useState<string | null>(null);
  /** null: today. */
  const [day, setDay] = useState<string | null>(null);

  // The day from the address, once in the browser.
  useEffect(() => {
    const now = lagosToday();
    setToday(now);
    const fromHash = window.location.hash.slice(1);
    if (
      DAY_RE.test(fromHash) &&
      fromHash !== now &&
      fromHash <= addDays(now, 1) &&
      fromHash >= addDays(now, -HISTORY_DAYS)
    )
      setDay(fromHash);
  }, []);

  const pick = (next: string | null) => {
    setBoard(null);
    setDay(next && next !== today ? next : null);
    const url = `${window.location.pathname}${window.location.search}${next && next !== today ? `#${next}` : ""}`;
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    if (!today) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const demo =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(window.location.search).get("scores") === "demo";
    const load = async () => {
      let next: number | null = 5 * 60_000;
      if (!document.hidden) {
        try {
          const data: Board = await fetch(
            day
              ? `/api/live-scores/board/${day}`
              : `/api/live-scores/board${demo ? "?demo=1" : ""}`,
          ).then((r) => r.json());
          if (!alive) return;
          setBoard(data);
          if (data.anyLive) next = 60_000;
          // A past day doesn't change once its final scores are in; tomorrow's kick-offs might.
          if (day && !data.pending && !data.ahead) next = null;
        } catch {
          // keep what we have and try again later
        }
      }
      if (alive && next) timer = setTimeout(load, next);
    };
    load();
    const onShow = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        load();
      }
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [today, day]);

  return (
    <>
      {today && <DayPicker today={today} day={day ?? today} onPick={pick} />}
      <BoardBody
        board={board}
        when={!day || !today ? "today" : day > today ? "tomorrow" : "past"}
      />
    </>
  );
}

/** Previous / next day, the last week as buttons, and a calendar for the rest of the month. */
function DayPicker({
  today,
  day,
  onPick,
}: {
  today: string;
  day: string;
  onPick: (day: string) => void;
}) {
  const first = addDays(today, -HISTORY_DAYS);
  // On a phone the days scroll sideways: keep the picked one in view (Today is last).
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current;
    const on = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !on) return;
    const left = on.offsetLeft;
    if (
      left < box.scrollLeft ||
      left + on.offsetWidth > box.scrollLeft + box.clientWidth
    )
      box.scrollLeft = left + on.offsetWidth - box.clientWidth;
  }, [day]);
  const tomorrow = addDays(today, 1);
  // The last 6 days, today and tomorrow.
  const week = Array.from({ length: 8 }, (_, i) => addDays(today, i - 6));
  const label = (d: string) =>
    d === today
      ? "Today"
      : d === tomorrow
        ? "Tomorrow"
        : d === addDays(today, -1)
          ? "Yesterday"
          : format(d, { weekday: "short", day: "numeric" });
  const arrow =
    "grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white text-[15px] hover:border-orange hover:text-orange disabled:pointer-events-none disabled:opacity-35";

  return (
    <div className="mt-8">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={arrow}
          aria-label="Previous day"
          disabled={day <= first}
          onClick={() => onPick(addDays(day, -1))}
        >
          ‹
        </button>
        <div
          ref={strip}
          className="relative flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none]"
        >
          {week.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={d === day}
              onClick={() => onPick(d)}
              className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap ${
                d === day
                  ? "bg-ink text-white"
                  : "border border-line bg-white text-body hover:border-orange hover:text-orange"
              }`}
            >
              {label(d)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={arrow}
          aria-label="Next day"
          disabled={day >= tomorrow}
          onClick={() => onPick(addDays(day, 1))}
        >
          ›
        </button>
        <label className="relative ml-auto flex h-9 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-body hover:border-orange hover:text-orange">
          <span aria-hidden>📅</span>
          <span className="max-sm:sr-only">Pick a date</span>
          <input
            type="date"
            value={day}
            min={first}
            max={tomorrow}
            onChange={(e) =>
              DAY_RE.test(e.target.value) && onPick(e.target.value)
            }
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label="Pick a date"
          />
        </label>
      </div>
      <p className="mt-4 text-[15px] font-bold">
        {day === today
          ? "Today"
          : day === tomorrow
            ? `Tomorrow, ${format(day, { weekday: "long", day: "numeric", month: "long" })}`
            : format(day, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
      </p>
    </div>
  );
}

function BoardBody({
  board,
  when,
}: {
  board: Board | null;
  when: "today" | "past" | "tomorrow";
}) {
  if (!board)
    return (
      <div className="mt-4 grid gap-6 lg:grid-cols-2" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-[14px] bg-sand" />
        ))}
      </div>
    );

  const competitions = board.competitions ?? [];
  if (!competitions.length)
    return (
      <p className="mt-4 rounded-[14px] border border-line bg-white px-6 py-10 text-center text-[14px] text-body">
        {board.off
          ? "Live scores aren't available right now. Please check back later."
          : when === "tomorrow"
            ? board.pending
              ? "Tomorrow's fixtures are on their way. Please check back later."
              : "No matches tomorrow in the competitions we follow."
            : when === "past"
              ? board.outOfRange
                ? `We keep results for the last ${HISTORY_DAYS} days.`
                : board.pending
                  ? "Results for this day are being added. Please check back tomorrow."
                  : "No matches on this day in the competitions we follow."
              : board.waiting
                ? "Today's scores are on their way. Please check back a little later."
                : "No matches today in the competitions we follow. Check back tomorrow."}
      </p>
    );

  return (
    <>
      {when !== "today" && board.pending && (
        <p className="mt-4 text-[13px] text-muted">
          {when === "tomorrow"
            ? "More of tomorrow's fixtures are still being added."
            : "Some results for this day are still being added."}
        </p>
      )}
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-2">
        {competitions.map((c) => (
          <section
            key={c.id}
            aria-label={c.name}
            className="overflow-hidden rounded-[14px] border border-line bg-white"
          >
            <h2 className="flex items-center gap-2.5 border-b border-line bg-sand/60 px-5 py-3 text-[13px] font-bold tracking-[0.02em]">
              {c.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.logo}
                  alt=""
                  loading="lazy"
                  className="size-5 object-contain"
                />
              )}
              {c.name}
              {c.matches.some((m) => m.state === "live") && (
                <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-breaking uppercase">
                  <span
                    aria-hidden
                    className="size-1.5 animate-pulse rounded-full bg-breaking"
                  />
                  Live
                </span>
              )}
            </h2>
            <ul className="divide-y divide-line">
              {c.matches.map((m) => (
                <li
                  key={m.id}
                  className={`grid grid-cols-[3.25rem_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-5 py-3.5 text-[14px] ${m.state === "live" ? "bg-orange-soft/60" : ""}`}
                >
                  <span
                    className={`text-[11.5px] tabular-nums ${m.state === "live" ? "font-bold text-orange" : "text-muted"}`}
                  >
                    {m.label}
                  </span>
                  <span className="flex min-w-0 items-center justify-end gap-2 text-right font-medium">
                    <span className="truncate">{m.home}</span>
                    <Logo src={m.homeLogo} />
                  </span>
                  <span
                    className={`min-w-[3.25rem] rounded-md px-2 py-1 text-center font-bold tabular-nums ${
                      m.state === "live"
                        ? "bg-orange text-white"
                        : m.state === "done"
                          ? "bg-ink text-white"
                          : "bg-sand text-muted"
                    }`}
                  >
                    {m.homeGoals != null && m.awayGoals != null
                      ? `${m.homeGoals} – ${m.awayGoals}`
                      : "vs"}
                  </span>
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <Logo src={m.awayLogo} />
                    <span className="truncate">{m.away}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function Logo({ src }: { src: string | null }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className="size-5 shrink-0 object-contain"
    />
  );
}
