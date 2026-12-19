import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getSettings } from "./cms";

/**
 * Today's football scores for the homepage Sports block, from API-Football (api-sports.io).
 *
 * One request fetches every match of the day and is cached on the server. How long the copy is kept
 * depends on what's happening (see nextCheck):
 *   - one of the chosen competitions has a match on → the admin's interval (every minute on a paid plan)
 *   - a chosen match kicks off soon → wake up at kick-off
 *   - otherwise → every 30 minutes
 * and never faster than the requests left today allow (API-Football's daily allowance, shared by every
 * copy of the site using the same key). Visitors only ever read the cached copy, so traffic never adds
 * requests. Failures are cached too, so an outage can't burn the allowance.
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
  status: string;
  elapsed: number | null;
  extra: number | null;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
};

const API = "https://v3.football.api-sports.io";
const ZONE = "Africa/Lagos";

const LIVE = new Set([
  "1H",
  "HT",
  "2H",
  "ET",
  "BT",
  "P",
  "SUSP",
  "INT",
  "LIVE",
]);
const DONE = new Set(["FT", "AET", "PEN"]);
const UPCOMING = new Set(["NS", "TBD"]);

const lagosDate = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date()); // YYYY-MM-DD
const kickoff = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/** Between checks when nothing in the chosen competitions is on, and after a failed request. */
const QUIET_SECONDS = 30 * 60;
/** Requests kept back from the daily allowance, for emergencies. */
const SPARE_REQUESTS = 5;

type DayResult = {
  fixtures: Fixture[];
  error: string | null;
  remaining: number | null;
};

/** Every match on one day, cached for as long as nextCheck says. */
async function fetchDay(
  date: string,
  leagues: number[],
  liveSeconds: number,
): Promise<{ fixtures: Fixture[]; error: string | null }> {
  "use cache";
  cacheTag("live-scores");

  const result = await requestDay(date);
  const seconds = nextCheck(result, new Set(leagues), liveSeconds);
  cacheLife({ stale: 30, revalidate: seconds, expire: seconds * 4 });
  if (process.env.NODE_ENV === "development") {
    console.info(
      `[live-scores] fetched ${date} · ${result.remaining ?? "?"} requests left today · next check in ${seconds}s`,
    );
  }
  return { fixtures: result.fixtures, error: result.error };
}

/** How many seconds to keep this copy before asking API-Football again. */
function nextCheck(
  { fixtures, error, remaining }: DayResult,
  leagues: Set<number>,
  liveSeconds: number,
) {
  const now = Date.now();
  let seconds = QUIET_SECONDS;
  if (!error) {
    for (const f of fixtures) {
      if (!leagues.has(f.leagueId)) continue;
      if (LIVE.has(f.status)) {
        seconds = liveSeconds;
        break;
      }
      if (f.status === "NS") {
        const untilKickoff = (Date.parse(f.date) - now) / 1000;
        // Coming up: wake at kick-off. Kick-off passed but not started yet (late start): keep watching for 30 min.
        if (untilKickoff > -30 * 60)
          seconds = Math.min(seconds, Math.max(liveSeconds, untilKickoff));
      }
    }
  }
  // Safety: spread the requests left today evenly until the allowance resets (midnight UTC).
  if (remaining != null) {
    const midnight = new Date(now);
    midnight.setUTCHours(24, 0, 0, 0);
    const untilReset = (midnight.getTime() - now) / 1000;
    const usable = remaining - SPARE_REQUESTS;
    seconds = Math.max(seconds, usable > 0 ? untilReset / usable : untilReset);
  }
  return Math.max(60, Math.round(seconds));
}

async function requestDay(date: string): Promise<DayResult> {
  const key = process.env.FOOTBALL_API_KEY;
  if (!key)
    return {
      fixtures: [],
      error: "FOOTBALL_API_KEY is not set",
      remaining: null,
    };
  try {
    const res = await fetch(
      `${API}/fixtures?date=${date}&timezone=${encodeURIComponent(ZONE)}`,
      {
        headers: { "x-apisports-key": key, accept: "application/json" },
      },
    );
    const left = res.headers.get("x-ratelimit-requests-remaining");
    const remaining =
      left != null && left !== "" && Number.isFinite(Number(left))
        ? Number(left)
        : null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = await res.json().catch(() => null);
    const errors = json?.errors;
    const hasErrors = Array.isArray(errors)
      ? errors.length > 0
      : errors && Object.keys(errors).length > 0;
    if (!res.ok || !json || hasErrors) {
      const error = `API-Football ${res.status}: ${JSON.stringify(errors ?? json ?? "no body")}`;
      console.warn("[live-scores]", error);
      return { fixtures: [], error, remaining };
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fixtures: Fixture[] = (json.response ?? []).map((f: any) => ({
      id: f.fixture?.id,
      leagueId: f.league?.id,
      league: f.league?.name ?? "",
      date: f.fixture?.date,
      status: f.fixture?.status?.short ?? "",
      elapsed: f.fixture?.status?.elapsed ?? null,
      extra: f.fixture?.status?.extra ?? null,
      home: f.teams?.home?.name ?? "",
      away: f.teams?.away?.name ?? "",
      homeGoals: f.goals?.home ?? null,
      awayGoals: f.goals?.away ?? null,
    }));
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
        : null;

function labelOf(f: Fixture, state: Match["state"]) {
  if (state === "upcoming") return kickoff(f.date);
  if (state === "done") return f.status; // FT · AET · PEN
  if (f.status === "HT") return "HT";
  if (f.status === "BT") return "ET";
  if (f.status === "P") return "Pens";
  if (f.status === "SUSP" || f.status === "INT") return "Stop";
  return f.elapsed != null
    ? `${f.elapsed}${f.extra ? `+${f.extra}` : ""}'`
    : "Live";
}

/** The matches to show right now, or null when the box should be hidden. */
export async function getLiveScores(): Promise<LiveScores | null> {
  const { liveScores: cfg } = await getSettings();
  if (!cfg.enabled || !process.env.FOOTBALL_API_KEY || cfg.leagues.length === 0)
    return null;

  const { fixtures } = await fetchDay(
    lagosDate(),
    cfg.leagues,
    cfg.refreshSeconds,
  );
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
      homeGoals: f.homeGoals,
      awayGoals: f.awayGoals,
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
