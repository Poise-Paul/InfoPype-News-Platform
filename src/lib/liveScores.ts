import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getSettings } from "./cms";

/**
 * Today's football scores for the homepage Sports block, from Highlightly (highlightly.net, free plan:
 * 100 requests a day, reset at midnight UTC).
 *
 * Each chosen competition is asked for its matches of the day on its own, and that answer is cached on
 * the server for as long as nothing can change (see nextCheck):
 *   - a match is on → the admin's interval (15 minutes on the free plan)
 *   - the next match kicks off later → until kick-off
 *   - no more matches today → until the end of the day, at most 6 hours (a few requests a day for a
 *     quiet competition)
 * and never faster than the requests left today allow (shared by every copy of the site using the same
 * key). Visitors only ever read the cached copies, so traffic never adds requests. Failures are cached
 * too, so an outage can't burn the allowance.
 */

export type Match = {
  id: number;
  league: string;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
  /** 'live' | 'done' | 'upcoming' */
  state: "live" | "done" | "upcoming";
  /** What the status column shows: 78', HT, FT, or the kick-off time (Lagos). */
  label: string;
};
export type LiveScores = { matches: Match[]; anyLive: boolean };

type Fixture = {
  id: number;
  leagueId: number;
  league: string;
  date: string;
  /** Highlightly's state.description, e.g. "Second half". */
  status: string;
  /** Minute of play. */
  clock: number | null;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
};

const API = "https://soccer.highlightly.net";
const ZONE = "Africa/Lagos";

// Highlightly's match states (state.description).
const LIVE = new Set([
  "First half",
  "Half time",
  "Second half",
  "Extra time",
  "Break time",
  "Penalties",
  "Suspended",
  "Interrupted",
  "In progress",
]);
const DONE = new Set([
  "Finished",
  "Finished after extra time",
  "Finished after penalties",
  "Awarded",
]);
const UPCOMING = new Set(["Not started", "To be announced"]);

const lagosDate = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date()); // YYYY-MM-DD
const kickoff = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/** After a failed request. */
const RETRY_SECONDS = 30 * 60;
/** Longest a competition's day is kept without asking again (in case a match is moved to today). */
const LONGEST_SECONDS = 6 * 60 * 60;
/** Requests kept back from the daily allowance, for emergencies. */
const SPARE_REQUESTS = 5;

type DayResult = {
  fixtures: Fixture[];
  error: string | null;
  remaining: number | null;
};

/** One competition's matches on one day, cached for as long as nextCheck says. */
async function fetchLeagueDay(
  leagueId: number,
  date: string,
  liveSeconds: number,
): Promise<{ fixtures: Fixture[]; error: string | null }> {
  "use cache";
  cacheTag("live-scores");

  const result = await requestLeagueDay(leagueId, date);
  const seconds = nextCheck(result, liveSeconds);
  cacheLife({ stale: 30, revalidate: seconds, expire: seconds * 4 });
  if (process.env.NODE_ENV === "development") {
    console.info(
      `[live-scores] competition ${leagueId} on ${date}: ${result.error ?? `${result.fixtures.length} matches`} · ${result.remaining ?? "?"} requests left today · next check in ${seconds}s`,
    );
  }
  return { fixtures: result.fixtures, error: result.error };
}

/** How many seconds to keep this competition's day before asking Highlightly again. */
function nextCheck(
  { fixtures, error, remaining }: DayResult,
  liveSeconds: number,
) {
  const now = Date.now();
  // Nothing more to come today: keep it until the end of the day (Lagos).
  const endOfDay = (() => {
    const [y, m, d] = lagosDate().split("-").map(Number);
    // Lagos is UTC+1 all year: its midnight is 23:00 UTC the day before.
    return (Date.UTC(y, m - 1, d + 1) - 60 * 60 * 1000 - now) / 1000;
  })();
  let seconds = error ? RETRY_SECONDS : Math.min(LONGEST_SECONDS, endOfDay);
  if (!error) {
    for (const f of fixtures) {
      if (LIVE.has(f.status)) {
        seconds = liveSeconds;
        break;
      }
      if (UPCOMING.has(f.status)) {
        const untilKickoff = (Date.parse(f.date) - now) / 1000;
        // Coming up: wake at kick-off. Kick-off passed but not started (late start): keep watching for an hour.
        if (untilKickoff > -60 * 60)
          seconds = Math.min(seconds, Math.max(liveSeconds, untilKickoff));
      }
    }
  }
  // Safety: spread the requests left today until the allowance resets (midnight UTC).
  if (remaining != null) {
    const midnight = new Date(now);
    midnight.setUTCHours(24, 0, 0, 0);
    const untilReset = (midnight.getTime() - now) / 1000;
    const usable = remaining - SPARE_REQUESTS;
    seconds = Math.max(seconds, usable > 0 ? untilReset / usable : untilReset);
  }
  return Math.max(60, Math.round(seconds));
}

/** "2 - 1" → [2, 1] */
function goals(score: unknown): [number | null, number | null] {
  const m = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(String(score ?? ""));
  return m ? [Number(m[1]), Number(m[2])] : [null, null];
}

async function requestLeagueDay(
  leagueId: number,
  date: string,
): Promise<DayResult> {
  const key = process.env.HIGHLIGHTLY_API_KEY;
  if (!key)
    return {
      fixtures: [],
      error: "HIGHLIGHTLY_API_KEY is not set",
      remaining: null,
    };
  try {
    const q = new URLSearchParams({
      leagueId: String(leagueId),
      date,
      timezone: ZONE,
    });
    const res = await fetch(`${API}/matches?${q}`, {
      headers: { "x-rapidapi-key": key, accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    const left = res.headers.get("x-ratelimit-requests-remaining");
    const remaining =
      left != null && left !== "" && Number.isFinite(Number(left))
        ? Number(left)
        : null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json().catch(() => null);
    if (!res.ok || !json || !Array.isArray(json.data)) {
      const error = `Highlightly ${res.status}: ${JSON.stringify(json?.message ?? json?.error ?? json ?? "no body").slice(0, 300)}`;
      console.warn("[live-scores]", error);
      return { fixtures: [], error, remaining };
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fixtures: Fixture[] = json.data.map((f: any) => {
      const [homeGoals, awayGoals] = goals(f.state?.score?.current);
      return {
        id: f.id,
        leagueId: f.league?.id ?? leagueId,
        league: f.league?.name ?? "",
        date: f.date,
        status: f.state?.description ?? "",
        clock: typeof f.state?.clock === "number" ? f.state.clock : null,
        home: f.homeTeam?.name ?? "",
        away: f.awayTeam?.name ?? "",
        homeGoals,
        awayGoals,
      };
    });
    return { fixtures, error: null, remaining };
  } catch (e) {
    console.warn("[live-scores] request failed", e);
    return { fixtures: [], error: "request failed", remaining: null };
  }
}

const stateOf = (status: string): Match["state"] | null =>
  LIVE.has(status)
    ? "live"
    : DONE.has(status)
      ? "done"
      : UPCOMING.has(status)
        ? "upcoming"
        : null; // postponed, cancelled, abandoned: left out

function labelOf(f: Fixture, state: Match["state"]) {
  if (state === "upcoming") return kickoff(f.date);
  if (state === "done")
    return f.status === "Finished after extra time"
      ? "AET"
      : f.status === "Finished after penalties"
        ? "PEN"
        : f.status === "Awarded"
          ? "Awd"
          : "FT";
  if (f.status === "Half time") return "HT";
  if (f.status === "Break time") return "ET";
  if (f.status === "Penalties") return "Pens";
  if (f.status === "Suspended" || f.status === "Interrupted") return "Stop";
  return f.clock != null ? `${f.clock}'` : "Live";
}

/** The matches to show right now, or null when the box should be hidden. */
export async function getLiveScores(): Promise<LiveScores | null> {
  const { liveScores: cfg } = await getSettings();
  if (
    !cfg.enabled ||
    !process.env.HIGHLIGHTLY_API_KEY ||
    cfg.leagues.length === 0
  )
    return null;

  const date = lagosDate();
  const days = await Promise.all(
    cfg.leagues.map((id) =>
      fetchLeagueDay(id, date, cfg.refreshSeconds).catch(() => null),
    ),
  );
  const fixtures = days.flatMap((d) => d?.fixtures ?? []);
  const rank = new Map(cfg.leagues.map((id, i) => [id, i]));
  const order = { live: 0, done: 1, upcoming: 2 };

  const matches = fixtures
    .flatMap((f) => {
      const state = stateOf(f.status);
      return state && rank.has(f.leagueId) ? [{ f, state }] : [];
    })
    .sort(
      (a, b) =>
        order[a.state] - order[b.state] ||
        rank.get(a.f.leagueId)! - rank.get(b.f.leagueId)! ||
        // finished: most recent first · live and upcoming: earliest first
        (a.state === "done"
          ? b.f.date.localeCompare(a.f.date)
          : a.f.date.localeCompare(b.f.date)),
    )
    .slice(0, cfg.max)
    .map(({ f, state }) => ({
      id: f.id,
      league: f.league,
      home: f.home,
      away: f.away,
      homeGoals: state === "upcoming" ? null : f.homeGoals,
      awayGoals: state === "upcoming" ? null : f.awayGoals,
      state,
      label: labelOf(f, state),
    }));

  return matches.length
    ? { matches, anyLive: matches.some((m) => m.state === "live") }
    : null;
}

/** Made-up scores for checking the design locally (only in development, with ?scores=demo on the page). */
export const DEMO_SCORES: LiveScores = {
  anyLive: true,
  matches: [
    {
      id: 1,
      league: "Premier League",
      home: "Arsenal",
      away: "Chelsea",
      homeGoals: 2,
      awayGoals: 1,
      state: "live",
      label: "78'",
    },
    {
      id: 2,
      league: "NPFL",
      home: "Enyimba",
      away: "Rivers United",
      homeGoals: 1,
      awayGoals: 0,
      state: "done",
      label: "FT",
    },
    {
      id: 3,
      league: "CAF Champions League",
      home: "Al Ahly",
      away: "Mamelodi Sundowns",
      homeGoals: null,
      awayGoals: null,
      state: "upcoming",
      label: "18:00",
    },
  ],
};
