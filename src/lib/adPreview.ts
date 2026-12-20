import { SAMPLE_CODE } from "./adSampleCode";

/**
 * Ad preview mode: shows sample ads in every ad space, only in the browser that turned it on
 * (via /api/ad-preview?key=…). Nothing is counted in Ad Manager and real readers see nothing.
 */
export const PREVIEW_COOKIE = "ip_ad_preview";
export type PreviewStyle = "gif" | "js";

export function previewStyle(cookieHeader: string | null): PreviewStyle | null {
  const m = cookieHeader?.match(/(?:^|;\s*)ip_ad_preview=(gif|js)(?:;|$)/);
  return (m?.[1] as PreviewStyle) ?? null;
}

type Sample = {
  gif: string;
  w: number;
  h: number;
  alt: string;
  url: string;
  js?: keyof typeof SAMPLE_CODE;
  displayType?: "normal" | "priority" | "premium";
};

const LUMO_728: Sample = {
  gif: "lumo-fibre-banner.gif",
  w: 728,
  h: 90,
  alt: "Lumo Fibre: unlimited home fibre",
  url: "https://example.com/lumo-fibre",
  js: "lumo",
};
const EKO_728: Sample = {
  gif: "eko-lights-banner.gif",
  w: 728,
  h: 90,
  alt: "Eko Lights Festival, 27–28 December",
  url: "https://example.com/eko-lights",
};
const JOLLOF_728: Sample = {
  gif: "jollof-rush-banner.gif",
  w: 728,
  h: 90,
  alt: "Jollof Rush: party jollof in 30 minutes",
  url: "https://example.com/jollof-rush",
};
const JOLLOF_BOX: Sample = {
  gif: "jollof-rush-box.gif",
  w: 300,
  h: 250,
  alt: "Jollof Rush: party jollof in 30 minutes",
  url: "https://example.com/jollof-rush",
};
const EKO_BOX: Sample = {
  gif: "eko-lights-box.gif",
  w: 300,
  h: 250,
  alt: "Eko Lights Festival, 27–28 December",
  url: "https://example.com/eko-lights",
  js: "eko",
};

/** Two or more samples in a space show the rotation (and Priority / Premium) at work. */
const SAMPLES: Record<string, Sample[]> = {
  // Homepage
  "home-leaderboard": [
    { ...LUMO_728, displayType: "premium" },
    EKO_728,
    JOLLOF_728,
  ],
  "mobile-banner": [
    {
      gif: "jollof-rush-phone.gif",
      w: 320,
      h: 100,
      alt: "Jollof Rush: party jollof in 30 minutes",
      url: "https://example.com/jollof-rush",
    },
  ],
  "home-under-lead": [
    {
      gif: "jollof-rush-card.gif",
      w: 560,
      h: 150,
      alt: "Jollof Rush: party jollof in 30 minutes",
      url: "https://example.com/jollof-rush",
    },
  ],
  "mobile-in-feed": [JOLLOF_BOX],
  "home-mid": [
    {
      gif: "eko-lights-long.gif",
      w: 970,
      h: 90,
      alt: "Eko Lights Festival, 27–28 December",
      url: "https://example.com/eko-lights",
    },
  ],
  "home-lower-mpu": [JOLLOF_BOX, EKO_BOX],
  "home-lower-banner": [EKO_728, LUMO_728],
  // Sidebar, every page
  "sidebar-mpu": [{ ...EKO_BOX, displayType: "priority" }, JOLLOF_BOX],
  "sidebar-half-page": [
    {
      gif: "gidi-gadgets-tall.gif",
      w: 300,
      h: 600,
      alt: "Gidi Gadgets Christmas mega sale",
      url: "https://example.com/gidi-gadgets",
      js: "gidi",
    },
  ],
  // Story pages
  "article-inline": [
    {
      gif: "jollof-rush-phone.gif",
      w: 320,
      h: 100,
      alt: "Jollof Rush: party jollof in 30 minutes",
      url: "https://example.com/jollof-rush",
    },
  ],
  "article-mid": [JOLLOF_728, LUMO_728],
  "article-bottom": [
    {
      gif: "gidi-gadgets-wide.gif",
      w: 728,
      h: 250,
      alt: "Gidi Gadgets Christmas mega sale",
      url: "https://example.com/gidi-gadgets",
    },
  ],
  "article-end": [LUMO_728, EKO_728],
  // Section, tag, trending and search pages
  "section-in-feed": [LUMO_728, JOLLOF_728],
};

/** Text ads (made-up brands): the homepage strip under the menu and the one-line link in stories. */
const TEXT_SAMPLES = [
  {
    advertiser: "Lumo Fibre",
    headline:
      "Unlimited home fibre from ₦15,000 a month, installed in 48 hours",
    url: "https://example.com/lumo-fibre",
  },
  {
    advertiser: "Jollof Rush",
    headline:
      "Party jollof delivered in 30 minutes anywhere in Lagos. Order now",
    url: "https://example.com/jollof-rush",
  },
  {
    advertiser: "Eko Lights Festival",
    headline:
      "Two nights of music by the lagoon, 27–28 December. Get your tickets",
    url: "https://example.com/eko-lights",
  },
  {
    advertiser: "Gidi Gadgets",
    headline: "Christmas mega sale: up to 40% off phones and laptops",
    url: "https://example.com/gidi-gadgets",
  },
];

/** Sample ads for a placement, in the same shape the Ad Manager's rotation endpoint returns. */
// Files live in public/preview-art with neutral names: ad blockers block paths like /ad-…/…-728x90.gif.
export function sampleAds(placement: string, style: PreviewStyle) {
  const base = {
    image: null,
    code: null,
    videoUrl: null,
    poster: null,
    headline: null,
    body: null,
    clickUrl: null,
    advertiser: null,
    displayType: "normal",
  };
  if (placement === "home-text-strip" || placement === "text-link") {
    return TEXT_SAMPLES.map((t, i) => ({
      ...base,
      id: -(i + 1),
      type: "text",
      advertiser: t.advertiser,
      headline: t.headline,
      clickUrl: t.url,
    }));
  }
  if (placement === "home-video") {
    return [
      {
        ...base,
        id: -1,
        type: "video",
        advertiser: "Eko Lights Festival",
        videoUrl: "/preview-art/eko-lights-video.webm",
        poster: "/preview-art/eko-lights-video.jpg",
        headline: "Two nights of music by the lagoon",
        body: "Eko Lights Festival, 27–28 December in Lagos. Early-bird tickets from ₦15,000 until Christmas Eve.",
        clickUrl: "https://example.com/eko-lights",
      },
    ];
  }
  return (SAMPLES[placement] ?? []).map((s, i) => {
    const ad = {
      ...base,
      id: -(i + 1),
      displayType: s.displayType ?? "normal",
    };
    if (style === "js" && s.js)
      return { ...ad, type: "javascript", code: SAMPLE_CODE[s.js] };
    return {
      ...ad,
      type: "banner",
      image: {
        url: `/preview-art/${s.gif}`,
        alt: `Sample ad. ${s.alt}`,
        width: s.w,
        height: s.h,
      },
      clickUrl: s.url,
    };
  });
}
