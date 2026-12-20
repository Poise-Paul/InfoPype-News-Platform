"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  type Ad,
  buildCycle,
  type Rotation,
  startTurn,
  youTubeId,
} from "@/lib/adRotation";

const SIZES: Record<string, string> = {
  "home-leaderboard": "max-w-[728px] min-h-[90px]",
  "mobile-banner": "max-w-[320px] min-h-[100px]",
  "home-under-lead": "max-w-[560px] min-h-[150px]",
  "mobile-in-feed": "max-w-[300px] min-h-[250px]",
  "home-mid": "max-w-[970px] min-h-[90px]",
  "home-lower-banner": "max-w-[728px] min-h-[90px]",
  "sidebar-mpu": "max-w-[300px] min-h-[250px]",
  "home-lower-mpu": "max-w-[300px] min-h-[250px]",
  "sidebar-half-page": "max-w-[300px] min-h-[600px]",
  "article-inline": "max-w-[320px] min-h-[100px]",
  "article-mid": "max-w-[728px] min-h-[90px]",
  "article-bottom": "max-w-[728px] min-h-[250px]",
  "article-end": "max-w-[728px] min-h-[90px]",
  "section-in-feed": "max-w-[728px] min-h-[90px]",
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
 * With `only`, it isn't even fetched on other screen sizes.
 */
export function AdSlot({
  placement,
  className = "",
  only,
}: {
  placement: string;
  className?: string;
  only?: Only;
}) {
  const [rotation, setRotation] = useState<Rotation | null>(null);
  const [turn, setTurn] = useState(0);
  const [visible, setVisible] = useState(false);
  const boxRef = useRef<HTMLElement>(null);
  // Materials already counted on this page view: each is counted once, however many turns it gets.
  const counted = useRef(new Set<string>());

  useEffect(() => {
    if (only && !window.matchMedia(MEDIA[only]).matches) return;
    let alive = true;
    fetch(`/api/ad/${placement}`)
      .then((r) => r.json())
      .then((d: Rotation) => {
        if (!alive || !d?.ads?.length) return;
        setRotation(d);
        setTurn(startTurn(d.ads, buildCycle(d)));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [placement, only]);

  const cycle = useMemo(
    () => (rotation ? buildCycle(rotation) : []),
    [rotation],
  );
  const current = cycle.length
    ? rotation!.ads[cycle[turn % cycle.length].index]
    : null;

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
      const m = current.materialId
        ? `?m=${encodeURIComponent(current.materialId)}`
        : "";
      fetch(`/api/ad-seen/${current.id}${m}`, {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    }
    if (cycle.length < 2) return;
    const t = window.setTimeout(
      () => setTurn((n) => (n + 1) % cycle.length),
      cycle[turn % cycle.length].seconds * 1000,
    );
    return () => window.clearTimeout(t);
  }, [visible, current, cycle, turn]);

  if (!rotation || !current) return null;
  if (only) className = `${SHOW[only]} ${className}`;
  // Third-party tags run their scripts once, so they stay mounted (hidden) between turns.
  const tags = rotation.ads.filter((a) => a.code);
  const body = (ad: Ad) => (
    <AdBody key={adKey(ad)} ad={ad} placement={placement} />
  );

  // Homepage strip under the menu: one line of text, a different brand each turn.
  if (placement === "home-text-strip") {
    return (
      <aside
        ref={boxRef}
        aria-label="Sponsored"
        className={`border-b border-orange/15 bg-orange-soft ${className}`}
      >
        <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
          {body(current)}
        </div>
      </aside>
    );
  }

  // Sponsored text link inside a story ("SPONSORED  Move to the island… →").
  if (placement === "text-link") {
    return (
      <aside ref={boxRef} aria-label="Sponsored" className={className}>
        {body(current)}
      </aside>
    );
  }

  if (placement === "home-video") {
    return (
      <aside ref={boxRef} aria-label="Sponsored video" className={className}>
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

/** An advert can have several materials in one space: each is its own turn. */
const adKey = (ad: Ad) => `${ad.id}:${ad.materialId ?? ""}`;

/** One ad, drawn for the kind of space it is in. Keyed by advert + material, so each new turn fades in. */
function AdBody({ ad, placement }: { ad: Ad; placement: string }) {
  if (placement === "home-text-strip") {
    if (!ad.headline || !ad.clickUrl) return null;
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className="ad-turn group flex min-h-12 items-center justify-center gap-3 py-2.5 text-[13px] font-semibold text-ink"
      >
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-orange uppercase">
          Sponsored
        </span>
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

  if (placement === "text-link") {
    if (!ad.headline || !ad.clickUrl) return null;
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className="ad-turn flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-[13px] font-semibold text-ink hover:border-orange"
      >
        <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-muted uppercase">
          Sponsored
        </span>
        <span className="min-w-0 flex-1 truncate">{ad.headline}</span>
        <span aria-hidden className="text-orange">
          →
        </span>
      </a>
    );
  }

  if (placement === "home-video") return <VideoAd ad={ad} />;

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

/** Signature video: the video plays muted on a loop, with the advertiser's message and button beside it. */
function VideoAd({ ad }: { ad: Ad }) {
  if (!ad.videoUrl && !ad.code && !ad.image) return null;
  const yt = ad.videoUrl ? youTubeId(ad.videoUrl) : null;
  return (
    <div className="ad-turn overflow-hidden rounded-xl bg-ink text-white md:grid md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="relative aspect-video bg-black">
        {yt ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&playsinline=1&rel=0`}
            title={ad.headline ?? "Sponsored video"}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : ad.videoUrl ? (
          <video
            src={ad.videoUrl}
            poster={ad.poster ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            className="absolute inset-0 size-full object-cover"
          />
        ) : ad.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ad.image.url}
            alt={ad.image.alt ?? ""}
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
        <p className="text-[10px] font-bold tracking-[0.14em] text-orange uppercase">
          Sponsored{ad.advertiser ? ` · ${ad.advertiser}` : ""}
        </p>
        {ad.headline && (
          <h2 className="font-serif text-[22px] leading-tight font-bold sm:text-[26px]">
            {ad.headline}
          </h2>
        )}
        {ad.body && (
          <p className="text-[13.5px] leading-relaxed text-white/70">
            {ad.body}
          </p>
        )}
        {ad.clickUrl && (
          <a
            href={ad.clickUrl}
            target="_blank"
            rel="sponsored noopener"
            className="mt-2 inline-flex h-10 w-fit items-center gap-2 rounded-md bg-orange px-5 text-[13px] font-semibold text-white hover:bg-orange-dark"
          >
            Learn more <span aria-hidden>→</span>
          </a>
        )}
      </div>
    </div>
  );
}
