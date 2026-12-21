import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getLiveScoreDay, getLiveScoreDays, type ScoreDay } from "./cms";

/**
 * Today's football matches, for the homepage Sports box and the /sports/livescore page.
 *
 * The admin asks Highlightly and keeps one saved copy in the database for every copy of this site
 * (live, local, every server), so readers and servers here never add Highlightly requests. This file
 * only reads that copy (kept for a minute) and turns it into what the pages show.
 */

export type MatchState = "live" | "done" | "upcoming" | "off";

export type Match = {
  id: number;
  leagueId: number;
  league: string;
  home: string;
  away: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeGoals: number | null;
  awayGoals: number | null;
  /** live · done · upcoming, or off (postponed, cancelled…: only on the full page) */
  state: MatchState;
  /** What the status column shows: 78', HT, FT, the kick-off time (Lagos) or Postp. */
  label: string;
  /** Kick-off, ISO time. */
  date: string;
};
export type LiveScores = { matches: Match[]; anyLive: boolean };
export type Competition = {
  id: number;
  name: string;
  logo: string | null;
  matches: Match[];
};
export type ScoreBoard = {
  competitions: Competition[];
  anyLive: boolean;
  waiting?: boolean;
  /** A past day: yyyy-mm-dd (Lagos). */
  day?: string;
  /** A past day whose final scores (or tomorrow, whose fixtures) aren't all saved yet. */
  pending?: boolean;
  /** Tomorrow's fixtures. */
  ahead?: boolean;
  /** A past day further back than the site keeps. */
  outOfRange?: boolean;
};

/** How far back the Livescore page's date picker goes (the admin keeps the same). */
export const HISTORY_DAYS = 31;

type Fixture = {
  id: number;
  leagueId: number;
  league: string;
  leagueLogo?: string | null;
  date: string;
  status: string;
  clock: number | null;
  home: string;
  away: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeGoals: number | null;
  awayGoals: number | null;
};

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
const OFF: Record<string, string> = {
  Postponed: "Postp.",
  Cancelled: "Canc.",
  Abandoned: "Abd.",
};

const kickoff = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/** The admin's saved copy, kept here for a minute. */
async function savedDays() {
  "use cache";
  cacheTag("live-scores");
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  return getLiveScoreDays();
}

const stateOf = (status: string): MatchState =>
  LIVE.has(status)
    ? "live"
    : DONE.has(status)
      ? "done"
      : UPCOMING.has(status)
        ? "upcoming"
        : "off";

function labelOf(f: Fixture, state: MatchState) {
  if (state === "upcoming") return kickoff(f.date);
  if (state === "off") return OFF[f.status] ?? "—";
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

function toMatch(f: Fixture): Match {
  const state = stateOf(f.status);
  const scored = state === "live" || state === "done";
  return {
    id: f.id,
    leagueId: f.leagueId,
    league: f.league,
    home: f.home,
    away: f.away,
    homeLogo: f.homeLogo ?? null,
    awayLogo: f.awayLogo ?? null,
    homeGoals: scored ? f.homeGoals : null,
    awayGoals: scored ? f.awayGoals : null,
    state,
    label: labelOf(f, state),
    date: f.date,
  };
}

const order: Record<MatchState, number> = {
  live: 0,
  done: 1,
  upcoming: 2,
  off: 3,
};

/** A past day's (or tomorrow's) saved copy: final days are kept an hour, others 5 minutes. */
async function savedDay(date: string) {
  "use cache";
  cacheTag("live-scores");
  const day = await getLiveScoreDay(date);
  cacheLife(
    day && !day.pending && !day.ahead
      ? { stale: 300, revalidate: 3600, expire: 86400 }
      : { stale: 60, revalidate: 300, expire: 3600 },
  );
  return day;
}

/** One card per competition that has matches, most important competition first. */
function competitionsOf(leagues: ScoreDay[]): Competition[] {
  return leagues.flatMap((day) => {
    const fixtures = day.fixtures as unknown as Fixture[];
    if (!fixtures.length) return [];
    // Live first, then the rest of the day by kick-off.
    const matches = fixtures
      .map(toMatch)
      .sort(
        (a, b) =>
          (a.state === "live" ? 0 : 1) - (b.state === "live" ? 0 : 1) ||
          a.date.localeCompare(b.date),
      );
    return [
      {
        id: day.id,
        name: fixtures[0].league,
        logo: fixtures[0].leagueLogo ?? null,
        matches,
      },
    ];
  });
}

/** Every chosen competition with matches today, most important first: for /sports/livescore. */
export async function getScoreBoard(): Promise<ScoreBoard | null> {
  const saved = await savedDays().catch(() => null);
  if (!saved?.enabled) return null;
  const competitions = competitionsOf(saved.leagues);
  return {
    competitions,
    waiting: !competitions.length && saved.waiting === true,
    anyLive: competitions.some((c) =>
      c.matches.some((m) => m.state === "live"),
    ),
  };
}

/** A past day's matches or tomorrow's fixtures (yyyy-mm-dd, Lagos), for the date picker. */
export async function getScoreBoardOn(date: string): Promise<ScoreBoard | null> {
  const saved = await savedDay(date).catch(() => null);
  if (!saved?.enabled) return null;
  return {
    competitions: competitionsOf(saved.leagues),
    anyLive: false,
    day: date,
    pending: saved.pending,
    ahead: saved.ahead === true,
    outOfRange: !saved.inRange,
  };
}

/** The few matches for the homepage box right now, or null when the box should be hidden. */
export async function getLiveScores(): Promise<LiveScores | null> {
  const saved = await savedDays().catch(() => null);
  if (!saved?.enabled) return null;
  const rank = new Map(saved.leagues.map((d, i) => [d.id, i]));
  const matches = saved.leagues
    .flatMap((d) => (d.fixtures as unknown as Fixture[]).map(toMatch))
    .filter((m) => m.state !== "off")
    .sort(
      (a, b) =>
        order[a.state] - order[b.state] ||
        (rank.get(a.leagueId) ?? 99) - (rank.get(b.leagueId) ?? 99) ||
        // finished: most recent first · live and upcoming: earliest first
        (a.state === "done"
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)),
    )
    .slice(0, saved.max);
  return matches.length
    ? { matches, anyLive: matches.some((m) => m.state === "live") }
    : null;
}

const demo = (
  id: number,
  league: string,
  home: string,
  away: string,
  goals: [number | null, number | null],
  state: MatchState,
  label: string,
): Match => ({
  id,
  leagueId: id,
  league,
  home,
  away,
  homeLogo: null,
  awayLogo: null,
  homeGoals: goals[0],
  awayGoals: goals[1],
  state,
  label,
  date: new Date().toISOString(),
});

/** Made-up scores for checking the design locally (only in development, with ?scores=demo on the page). */
export const DEMO_SCORES: LiveScores = {
  anyLive: true,
  matches: [
    demo(1, "Premier League", "Arsenal", "Chelsea", [2, 1], "live", "78'"),
    demo(2, "NPFL", "Enyimba", "Rivers United", [1, 0], "done", "FT"),
    demo(3, "CAF Champions League", "Al Ahly", "Mamelodi Sundowns", [null, null], "upcoming", "18:00"),
  ],
};

/** Made-up board for the live score page (development only, ?scores=demo). */
export const DEMO_BOARD: ScoreBoard = {
  anyLive: true,
  competitions: [
    {
      id: 1,
      name: "Premier League",
      logo: null,
      matches: [
        demo(11, "Premier League", "Arsenal", "Chelsea", [2, 1], "live", "78'"),
        demo(12, "Premier League", "Liverpool", "Everton", [0, 0], "live", "HT"),
        demo(13, "Premier League", "Man City", "Spurs", [null, null], "upcoming", "18:30"),
      ],
    },
    {
      id: 2,
      name: "NPFL",
      logo: null,
      matches: [
        demo(21, "NPFL", "Enyimba", "Rivers United", [1, 0], "done", "FT"),
        demo(22, "NPFL", "Kano Pillars", "Shooting Stars", [null, null], "off", "Postp."),
      ],
    },
    {
      id: 3,
      name: "La Liga",
      logo: null,
      matches: [
        demo(31, "La Liga", "Real Madrid", "Sevilla", [3, 0], "done", "FT"),
        demo(32, "La Liga", "Barcelona", "Valencia", [null, null], "upcoming", "21:00"),
      ],
    },
  ],
};
