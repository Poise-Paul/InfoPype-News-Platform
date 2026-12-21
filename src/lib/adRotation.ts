/** One material of an advert, as the admin's /api/ads/rotation/:placement sends it (see the Ad Manager). */
export type Ad = {
  id: number;
  /** Which of the advert's materials (creatives) this is. */
  materialId?: string;
  type: "banner" | "javascript" | "text" | "video" | string;
  displayType?: "normal" | "priority" | "premium" | string;
  /** Targeting: shown on every screen ('all'), phones only ('mobile') or computers only ('desktop'). */
  device?: "all" | "mobile" | "desktop" | string;
  advertiser?: string | null;
  image: {
    url: string;
    alt?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
  code: string | null;
  videoUrl?: string | null;
  poster?: string | null;
  headline: string | null;
  body: string | null;
  clickUrl: string | null;
};

export type Rotation = {
  ads: Ad[];
  rotateSeconds: number;
  premiumSeconds: number;
};

/** One turn on screen: which ad (index into `ads`) and for how many seconds. */
export type Turn = { index: number; seconds: number };

/** Video needs longer than a banner to say anything, so a video turn is never shorter than this. */
const MIN_VIDEO_SECONDS = 30;

/**
 * The order ads in one space take turns, repeated for as long as the page is open:
 * - Normal: one after another, each for `rotateSeconds`.
 * - Priority: comes back after every other ad (A, B, A, C, A, B…). Several priority ads take turns at that.
 * - Premium: stays on screen for `premiumSeconds` each turn (goes first, before the normal ads).
 */
export function buildCycle({
  ads,
  rotateSeconds,
  premiumSeconds,
}: Rotation): Turn[] {
  const seconds = (a: Ad) => {
    const s = a.displayType === "premium" ? premiumSeconds : rotateSeconds;
    return a.type === "video" ? Math.max(s, MIN_VIDEO_SECONDS) : s;
  };
  const turn = (i: number): Turn => ({ index: i, seconds: seconds(ads[i]) });
  const all = ads.map((_, i) => i);
  const priority = all.filter((i) => ads[i].displayType === "priority");
  const rest = [
    ...all.filter((i) => ads[i].displayType === "premium"),
    ...all.filter(
      (i) =>
        ads[i].displayType !== "premium" && ads[i].displayType !== "priority",
    ),
  ];
  if (!priority.length || !rest.length) return [...priority, ...rest].map(turn);
  const out: Turn[] = [];
  for (let k = 0; k < Math.max(priority.length, rest.length); k++) {
    out.push(turn(priority[k % priority.length]), turn(rest[k % rest.length]));
  }
  return out;
}

/**
 * Where a page view starts in the cycle. Priority and Premium ads always go first; when every ad
 * is Normal, each visitor starts on a random one so they all get seen, not just the first.
 */
export function startTurn(ads: Ad[], cycle: Turn[]): number {
  const allNormal = ads.every(
    (a) => a.displayType !== "priority" && a.displayType !== "premium",
  );
  return allNormal && cycle.length > 1
    ? Math.floor(Math.random() * cycle.length)
    : 0;
}

/** YouTube video id from a watch, share, shorts or embed link (null for anything else). */
export function youTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/,
  );
  return m?.[1] ?? null;
}
