"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type Ad,
  buildCycle,
  HOUSE,
  type House,
  type Rotation,
  startTurn,
  youTubeId,
} from "@/lib/adRotation";

import { CallBanner, EmptySpaceCall, isCallSize } from "./CallForAdvert";

// Phone spaces take a 300×250 box or a 320×100 / 300×100 strip, so they size to the advert.
const SIZES: Record<string, string> = {
  "home-leaderboard": "max-w-[728px] min-h-[90px]",
  "mobile-banner": "max-w-[320px]",
  "mobile-top": "max-w-[320px]",
  "home-under-lead": "max-w-[560px] min-h-[150px]",
  "home-video": "max-w-[560px]",
  "mobile-in-feed": "max-w-[320px]",
  "home-mid": "max-w-[970px] min-h-[90px]",
  "home-lower-banner": "max-w-[728px] min-h-[90px]",
  "sidebar-mpu": "max-w-[300px] min-h-[250px]",
  "home-lower-mpu": "max-w-[300px] min-h-[600px]",
  "sidebar-half-page": "max-w-[300px] min-h-[600px]",
  "article-inline": "max-w-[320px]",
  "article-mid": "max-w-[728px] min-h-[90px]",
  "article-bottom": "max-w-[728px] min-h-[90px]",
  "article-end": "max-w-[728px] min-h-[90px]",
  "section-in-feed": "max-w-[728px] min-h-[90px]",
  "inner-banner": "max-w-[560px] min-h-[150px]",
  "inner-video": "max-w-[560px]",
  "inner-long": "max-w-[970px] min-h-[90px]",
};

/** Screen sizes a placement is for: phones (under 768px), computers (768px+, tablets too) or wide (1024px+, where the sidebar shows). */
type Only = "phones" | "computers" | "wide";
const MEDIA: Record<Only, string> = {
  phones: "(max-width: 767.98px)",
  computers: "(min-width: 768px)",
  wide: "(min-width: 1024px)",
};
const SHOW: Record<Only, string> = {
  phones: "md:hidden",
  computers: "hidden md:block",
  wide: "hidden lg:block",
};

/**
 * An ad space managed in the admin's Ad Manager. Fetched in the browser so the page itself stays cached.
 * When several ads are live in the space they take turns (Normal / Priority / Premium, timings in
 * Settings → Ads). Turns only run while the space is on screen and the tab is open, and an ad is
 * only counted as a view the first time it is actually seen. Shows nothing when no ad is live.
 * With `only`, it isn't even fetched on other screen sizes. `section` (the page's category slug) lets
 * adverts kept to some categories show there.
 * Video plays muted; readers can skip it after a few seconds, and the next ad (or video) follows when
 * it ends.
 */
export function AdSlot({
  placement,
  className = "",
  only,
  section,
}: {
  placement: string;
  className?: string;
  only?: Only;
  section?: string;
}) {
  const [rotation, setRotation] = useState<Rotation | null>(null);
  // No advert here, but Call for Advert is on for this space.
  const [empty, setEmpty] = useState<House | null>(null);
  const [turn, setTurn] = useState(0);
  const [visible, setVisible] = useState(false);
  // The reader skipped the only ad here: the space closes for this page view.
  const [closed, setClosed] = useState(false);
  const boxRef = useRef<HTMLElement>(null);
  // Materials already counted on this page view: each is counted once, however many turns it gets.
  const counted = useRef(new Set<string>());

  useEffect(() => {
    if (only && !window.matchMedia(MEDIA[only]).matches) return;
    let alive = true;
    const q = section ? `?section=${encodeURIComponent(section)}` : "";
    fetch(`/api/ad/${placement}${q}`)
      .then((r) => r.json())
      .then((d: Rotation) => {
        if (!alive || !d?.ads) return;
        const sizes = d.house?.sizes.filter(isCallSize) ?? [];
        // Targeting: drop adverts meant for the other kind of screen.
        const phone = window.matchMedia(MEDIA.phones).matches;
        const ads = d.ads.filter(
          (a) =>
            !a.device ||
            a.device === "all" ||
            (a.device === "mobile" ? phone : !phone),
        );
        if (!ads.length) {
          if (d.house && sizes.length) setEmpty({ ...d.house, sizes });
          return;
        }
        // Between adverts it takes the size of one of them, so the space never changes height for it.
        const size = sizes.find((s) => ads.some((a) => a.size === s));
        // Clicks say where they came from, for the Ad Manager's reports.
        const v = browserId();
        const from = `p=${placement}&d=${phone ? "phone" : "computer"}&o=${system()}${v ? `&v=${v}` : ""}`;
        const r = {
          ...d,
          house: size ? { ...d.house!, sizes: [size] } : null,
          ads: ads.map((a) =>
            a.clickUrl?.includes("/api/ads/click/")
              ? {
                  ...a,
                  clickUrl: `${a.clickUrl}${a.clickUrl.includes("?") ? "&" : "?"}${from}`,
                }
              : a,
          ),
        };
        setRotation(r);
        setTurn(startTurn(ads, buildCycle(r)));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [placement, only, section]);

  const cycle = useMemo(
    () =>
      rotation
        ? [
            ...buildCycle(rotation),
            // Every advert has had its turn: one short turn for the house banner.
            ...(rotation.house
              ? [
                  {
                    index: rotation.ads.length,
                    seconds: rotation.house.turnSeconds,
                  },
                ]
              : []),
          ]
        : [],
    [rotation],
  );
  const current =
    cycle.length && !closed
      ? (rotation!.ads[cycle[turn % cycle.length].index] ??
        houseAd(rotation!.house!.sizes[0]))
      : null;
  // Skip, or a video that has finished: on to the next ad, or close the space if there is no other.
  // A skipped advert that is the only one stays away, even when the house banner takes turns with it.
  const only1 = (rotation?.ads.length ?? 0) < 2;
  const next = useCallback(
    (skipped = false) => {
      if (cycle.length < 2 || (skipped && only1)) setClosed(true);
      else setTurn((n) => (n + 1) % cycle.length);
    },
    [cycle.length, only1],
  );
  // A video file says when it has ended, so it plays to the end; other ads get their seconds.
  const playsToEnd = isVideoFile(current);

  // Is the space on screen (and the tab in front)? Turns pause otherwise, and nothing is counted.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    let inView = false;
    const update = () =>
      setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(
      ([e]) => ((inView = e.isIntersecting), update()),
      { threshold: 0.5 },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [current !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Count the ad on screen (once per page view), then move to the next turn when its time is up.
  useEffect(() => {
    if (!visible || !current) return;
    const k = adKey(current);
    if (current.id > 0 && !counted.current.has(k)) {
      counted.current.add(k);
      report(current, placement, { v: browserId() });
    }
    if (cycle.length < 2 || playsToEnd) return;
    const t = window.setTimeout(
      () => setTurn((n) => (n + 1) % cycle.length),
      cycle[turn % cycle.length].seconds * 1000,
    );
    return () => window.clearTimeout(t);
  }, [visible, current, cycle, turn, playsToEnd]);

  // How far a video was watched: each step is counted once per page view, like views.
  const onWatch = useCallback(
    (ad: Ad, step: WatchStep) => {
      const k = `${adKey(ad)}:${step}`;
      if (ad.id <= 0 || counted.current.has(k)) return;
      counted.current.add(k);
      report(ad, placement, { e: step });
    },
    [placement],
  );

  // Viewable impression, the industry's way: half of the space on screen for one full second.
  useEffect(() => {
    if (!visible || !current) return;
    const t = window.setTimeout(() => onWatch(current, "viewable"), 1000);
    return () => window.clearTimeout(t);
  }, [visible, current, onWatch]);

  if (empty) {
    const call = (
      <EmptySpaceCall
        placement={placement}
        house={empty}
        className={className}
      />
    );
    return only ? <div className={SHOW[only]}>{call}</div> : call;
  }
  if (!rotation || !current) return null;
  if (only) className = `${SHOW[only]} ${className}`;
  // Third-party tags run their scripts once, so they stay mounted (hidden) between turns.
  const tags = rotation.ads.filter((a) => a.code);
  const body = (ad: Ad) => (
    <AdBody
      key={adKey(ad)}
      ad={ad}
      placement={placement}
      playing={visible}
      alone={cycle.length < 2}
      onDone={next}
      onWatch={onWatch}
    />
  );

  // Strip under the menu: one bold line of text, a different brand each turn, then the "Text ad"
  // label and "Next" for the reader to move on themselves.
  if (placement === "home-text-strip") {
    const skipTo = () =>
      setTurn((n) => {
        // The next turn showing a different advert (a Priority advert can have several turns in a row).
        for (let k = 1; k < cycle.length; k++) {
          const t = (n + k) % cycle.length;
          if (rotation.ads[cycle[t].index] !== current) return t;
        }
        return n;
      });
    const others = new Set(cycle.map((t) => t.index)).size > 1;
    return (
      <aside
        ref={boxRef}
        aria-label="Text ad"
        className={`border-b border-orange/15 bg-orange-soft ${className}`}
      >
        {/* The ad text, then the "Text ad" label and Next right beside it, all centred together */}
        <div className="mx-auto flex max-w-[1240px] items-center justify-center gap-3 px-4 sm:px-5">
          <div className="min-w-0">{body(current)}</div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-orange uppercase">
              Text ad
            </span>
            {others && (
              <button
                type="button"
                onClick={skipTo}
                aria-label="Next text ad"
                className="inline-flex h-7 items-center gap-1 rounded-full border border-orange/30 bg-white px-2.5 text-[11px] font-bold text-ink hover:border-orange hover:text-orange"
              >
                <span className="hidden sm:inline">Next</span>
                <span aria-hidden>›</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // Sponsored text line inside a story ("SPONSORED  Fibre from ₦18,500/month… →").
  if (TEXT_LINES.has(placement)) {
    return (
      <aside ref={boxRef} aria-label="Sponsored" className={className}>
        {body(current)}
      </aside>
    );
  }

  return (
    <aside
      ref={boxRef}
      aria-label="Advertisement"
      className={`mx-auto w-full ${SIZES[placement] ?? ""} ${className}`}
    >
      <p className="mb-1 text-center text-[9px] tracking-[0.14em] text-muted uppercase">
        Advertisement
      </p>
      {tags.map((ad) => (
        <div key={adKey(ad)} hidden={ad !== current} className="ad-turn">
          <AdCode code={ad.code!} />
        </div>
      ))}
      {!current.code && (
        <div key={adKey(current)} className="ad-turn">
          {body(current)}
        </div>
      )}
    </aside>
  );
}

/**
 * A random id for this browser, kept in localStorage, so the Ad Manager can count unique views.
 * It says nothing about the reader and is never linked to anything else.
 */
function browserId() {
  try {
    let id = localStorage.getItem("ip_vid");
    if (!id || !/^[a-f0-9]{32}$/.test(id)) {
      id = crypto.randomUUID().replace(/-/g, "");
      localStorage.setItem("ip_vid", id);
    }
    return id;
  } catch {
    return ""; // storage blocked: the view still counts, just not as unique
  }
}

/** The reader's operating system, for the Ad Manager's reports. Only its name is ever sent. */
function system() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  // iPads call themselves Macs, but no Mac has a touch screen.
  if (/Macintosh/i.test(ua))
    return navigator.maxTouchPoints > 1 ? "ios" : "mac";
  if (/Windows/i.test(ua)) return "windows";
  if (/CrOS/i.test(ua)) return "chromeos";
  return /Linux/i.test(ua) ? "linux" : "other";
}

/** On screen for a full second ("viewable"), or a step of watching a video advert: started, a quarter, half, three quarters, to the end, or skipped. */
type WatchStep = "viewable" | "play" | "q25" | "q50" | "q75" | "end" | "skip";

/** Tells the Ad Manager about a view (`v`) or a video step (`e`), with the space, kind of screen and system. */
function report(ad: Ad, placement: string, what: Record<string, string>) {
  const q = new URLSearchParams({
    ...what,
    p: placement,
    d: window.matchMedia(MEDIA.phones).matches ? "phone" : "computer",
    o: system(),
  });
  if (ad.materialId) q.set("m", ad.materialId);
  fetch(`/api/ad-seen/${ad.id}?${q}`, {
    method: "POST",
    keepalive: true,
  }).catch(() => {});
}

/** An advert can have several materials in one space: each is its own turn. */
const adKey = (ad: Ad) => `${ad.id}:${ad.materialId ?? ""}`;

/** One object per size, so the space sees the same "ad" on every render. */
const houseAds = new Map<string, Ad>();
function houseAd(size: string): Ad {
  let ad = houseAds.get(size);
  if (!ad) {
    ad = {
      id: 0,
      type: HOUSE,
      size,
      image: null,
      code: null,
      headline: null,
      body: null,
      clickUrl: null,
    };
    houseAds.set(size, ad);
  }
  return ad;
}

/** Text ad spaces shown as one sponsored line inside a story. */
const TEXT_LINES = new Set(["text-link", "article-text"]);

const isVideoFile = (ad: Ad | null) =>
  Boolean(ad?.type === "video" && ad.videoUrl && !youTubeId(ad.videoUrl));

type BodyProps = {
  ad: Ad;
  placement: string;
  /** On screen with the tab in front: video plays only then. */
  playing: boolean;
  /** The only ad in the space: a video loops instead of moving on. */
  alone: boolean;
  /** Skipped or finished. */
  onDone: (skipped?: boolean) => void;
  onWatch: (ad: Ad, step: WatchStep) => void;
};

/** One ad, drawn for the kind of space it is in. Keyed by advert + material, so each new turn fades in. */
function AdBody({ ad, placement, playing, alone, onDone, onWatch }: BodyProps) {
  if (placement === "home-text-strip") {
    if (!ad.headline || !ad.clickUrl) return null;
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className="ad-turn group flex min-h-12 items-center justify-center gap-3 py-2.5 text-[13.5px] font-extrabold tracking-[0.01em] text-ink"
      >
        <span className="min-w-0 line-clamp-2 group-hover:text-orange sm:truncate">
          {ad.headline}
          {ad.advertiser && (
            <span className="font-medium text-muted"> · {ad.advertiser}</span>
          )}
        </span>
        <span
          aria-hidden
          className="shrink-0 text-orange transition-transform group-hover:translate-x-0.5"
        >
          →
        </span>
      </a>
    );
  }

  if (TEXT_LINES.has(placement)) {
    if (!ad.headline || !ad.clickUrl) return null;
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className="ad-turn flex items-center gap-3 rounded-lg border border-orange/20 bg-orange-soft px-4 py-3 text-[13.5px] font-semibold text-ink hover:border-orange"
      >
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-orange uppercase">
          Sponsored
        </span>
        <span className="min-w-0 flex-1 line-clamp-2 sm:truncate">
          {ad.headline}
          {ad.advertiser && (
            <span className="font-medium text-muted"> · {ad.advertiser}</span>
          )}
        </span>
        <span aria-hidden className="text-orange">
          →
        </span>
      </a>
    );
  }

  if (ad.type === HOUSE) return <CallBanner size={ad.size ?? ""} />;

  if (ad.type === "video")
    return (
      <VideoAd
        ad={ad}
        wide={placement === "home-video" || placement === "inner-video"}
        playing={playing}
        alone={alone}
        onDone={onDone}
        onWatch={onWatch}
      />
    );

  if (ad.image && ad.clickUrl) {
    return (
      <a href={ad.clickUrl} target="_blank" rel="sponsored noopener">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ad.image.url}
          alt={ad.image.alt ?? ad.headline ?? "Advertisement"}
          className="mx-auto h-auto w-full rounded-md"
        />
      </a>
    );
  }
  if (ad.headline && ad.clickUrl) {
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className="block rounded-lg border border-line bg-white p-4 hover:border-orange"
      >
        <span className="block font-semibold">{ad.headline}</span>
        {ad.body && (
          <span className="mt-1 block text-sm text-body">{ad.body}</span>
        )}
      </a>
    );
  }
  return null;
}

/** Third-party ad code (e.g. AdSense) has to run its <script> tags, which innerHTML alone won't do. */
function AdCode({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = code;
    el.querySelectorAll("script").forEach((old) => {
      const s = document.createElement("script");
      for (const a of Array.from(old.attributes))
        s.setAttribute(a.name, a.value);
      s.text = old.text;
      old.replaceWith(s);
    });
  }, [code]);
  return <div ref={ref} />;
}

/** Readers can skip a video after this many seconds of it playing. */
const SKIP_AFTER = 5;

/**
 * A video advert filling its space: 560×300 under the lead story, or a 300×250 box. Plays muted while on
 * screen (paused otherwise), with sound, "Learn more" and, after a few seconds, Skip.
 */
/** The reader turned video sound on or off on this visit: later videos follow their choice. */
const SOUND_KEY = "ip-ad-sound";
function soundWanted(): boolean {
  try {
    const saved = sessionStorage.getItem(SOUND_KEY);
    if (saved) return saved === "on";
  } catch {}
  // Browsers only allow sound without a tap once the reader has clicked or tapped on the page.
  return navigator.userActivation?.hasBeenActive ?? false;
}

function VideoAd({
  ad,
  wide,
  playing,
  alone,
  onDone,
  onWatch,
}: {
  ad: Ad;
  wide: boolean;
  playing: boolean;
  alone: boolean;
  onDone: (skipped?: boolean) => void;
  onWatch: (ad: Ad, step: WatchStep) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [played, setPlayed] = useState(0);
  // Starts with sound when the browser allows it, else muted with a "Tap for sound" button.
  const [muted, setMuted] = useState(() =>
    typeof window === "undefined" ? true : !soundWanted(),
  );
  const yt = ad.videoUrl ? youTubeId(ad.videoUrl) : null;
  // YouTube only lets the page turn sound on by reloading its player unmuted (after the reader's tap),
  // so the player restarts from where it had got to.
  const [ytStart, setYtStart] = useState(0);

  // Native video: play only while on screen. If the browser refuses sound, play muted instead.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!playing) return void v.pause();
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
  }, [playing]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    try {
      sessionStorage.setItem(SOUND_KEY, next ? "off" : "on");
    } catch {}
    const v = ref.current;
    if (v) {
      v.muted = next;
      if (!next && playing) v.play().catch(() => {});
    }
    if (yt) setYtStart(played);
  };

  // YouTube can't tell us how far it got, so count on-screen seconds instead (also where sound picks up).
  useEffect(() => {
    if (!yt || !playing) return;
    if (played === 1) onWatch(ad, "play");
    const t = window.setTimeout(() => setPlayed((n) => n + 1), 1000);
    return () => window.clearTimeout(t);
  }, [yt, playing, played, ad, onWatch]);

  if (!ad.videoUrl) return null;
  const canSkip = played >= SKIP_AFTER;
  const pill =
    "rounded-full bg-black/60 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm";

  return (
    <div
      className={`ad-turn relative w-full overflow-hidden rounded-md bg-black text-white ${wide ? "aspect-[560/300]" : "aspect-[300/250]"}`}
    >
      {yt ? (
        <iframe
          key={`${muted}-${ytStart}`}
          src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=${muted ? 1 : 0}&start=${ytStart}&loop=1&playlist=${yt}&playsinline=1&rel=0&controls=0`}
          title={ad.headline ?? "Sponsored video"}
          allow="autoplay; encrypted-media; picture-in-picture"
          className="absolute inset-0 size-full"
        />
      ) : (
        <video
          ref={ref}
          src={ad.videoUrl}
          poster={ad.poster ?? undefined}
          muted={muted}
          loop={alone}
          playsInline
          preload="metadata"
          onTimeUpdate={(e) => {
            const { currentTime, duration } = e.currentTarget;
            const t = Math.floor(currentTime);
            if (currentTime > 0) onWatch(ad, "play");
            // A looping video never says it ended, so almost the end counts as the end.
            const share = duration > 0 ? currentTime / duration : 0;
            if (share >= 0.25) onWatch(ad, "q25");
            if (share >= 0.5) onWatch(ad, "q50");
            if (share >= 0.75) onWatch(ad, "q75");
            if (share >= 0.97) onWatch(ad, "end");
            setPlayed((p) => Math.max(p, t));
          }}
          onEnded={() => {
            onWatch(ad, "end");
            onDone();
          }}
          onError={() => onDone(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}

      <p
        className={`absolute top-2 left-2 ${pill} text-[10px] tracking-[0.08em] uppercase`}
      >
        Sponsored{ad.advertiser ? ` · ${ad.advertiser}` : ""}
      </p>
      {canSkip ? (
        <button
          type="button"
          onClick={() => {
            onWatch(ad, "skip");
            onDone(true);
          }}
          className={`absolute top-2 right-2 ${pill} hover:bg-black/80`}
        >
          Skip ad ›
        </button>
      ) : (
        <p
          aria-live="off"
          className={`absolute top-2 right-2 ${pill} text-white/80`}
        >
          Skip in {SKIP_AFTER - played}
        </p>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-black/75 to-transparent p-2.5 pt-10">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
          aria-pressed={!muted}
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold backdrop-blur-sm transition-colors ${muted ? "bg-white text-ink hover:bg-orange hover:text-white" : "bg-black/60 text-white hover:bg-black/80"}`}
        >
          <SoundIcon on={!muted} />
          {muted ? (wide ? "Tap for sound" : "Sound") : ""}
        </button>
        {ad.headline && wide && (
          <p className="min-w-0 flex-1 truncate text-[13px] font-semibold">
            {ad.headline}
          </p>
        )}
        {ad.clickUrl && (
          <a
            href={ad.clickUrl}
            target="_blank"
            rel="sponsored noopener"
            className="ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-orange px-3 text-[12px] font-semibold text-white hover:bg-orange-dark"
          >
            Learn more <span aria-hidden>→</span>
          </a>
        )}
      </div>
    </div>
  );
}

/** Speaker icon: waves when the sound is on, a cross when it is off. */
function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
      {on ? (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      ) : (
        <>
          <path d="m16 9 5 6" />
          <path d="m21 9-5 6" />
        </>
      )}
    </svg>
  );
}
