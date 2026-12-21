"use client";

import { useEffect, useState } from "react";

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
type Board = { competitions?: Competition[]; anyLive: boolean; off?: boolean; waiting?: boolean };

/**
 * The /sports/livescore list: one card per competition with today's matches. Refreshes every minute
 * while a match is live, every 5 minutes otherwise, and not while the tab is hidden.
 */
export function LiveScoreBoard() {
  const [board, setBoard] = useState<Board | null>(null);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const demo =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(window.location.search).get("scores") === "demo";
    const load = async () => {
      let next = 5 * 60_000;
      if (!document.hidden) {
        try {
          const data: Board = await fetch(
            `/api/live-scores/board${demo ? "?demo=1" : ""}`,
          ).then((r) => r.json());
          if (!alive) return;
          setBoard(data);
          if (data.anyLive) next = 60_000;
        } catch {
          // keep what we have and try again later
        }
      }
      if (alive) timer = setTimeout(load, next);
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
  }, []);

  if (!board)
    return (
      <div className="mt-8 grid gap-6 lg:grid-cols-2" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-[14px] bg-sand" />
        ))}
      </div>
    );

  const competitions = board.competitions ?? [];
  if (!competitions.length)
    return (
      <p className="mt-8 rounded-[14px] border border-line bg-white px-6 py-10 text-center text-[14px] text-body">
        {board.off
          ? "Live scores aren't available right now. Please check back later."
          : board.waiting
            ? "Today's scores are on their way. Please check back a little later."
            : "No matches today in the competitions we follow. Check back tomorrow."}
      </p>
    );

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
      {competitions.map((c) => (
        <section
          key={c.id}
          aria-label={c.name}
          className="overflow-hidden rounded-[14px] border border-line bg-white"
        >
          <h2 className="flex items-center gap-2.5 border-b border-line bg-sand/60 px-5 py-3 text-[13px] font-bold tracking-[0.02em]">
            {c.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.logo} alt="" loading="lazy" className="size-5 object-contain" />
            )}
            {c.name}
            {c.matches.some((m) => m.state === "live") && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-breaking uppercase">
                <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-breaking" />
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
  );
}

function Logo({ src }: { src: string | null }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" className="size-5 shrink-0 object-contain" />;
}
