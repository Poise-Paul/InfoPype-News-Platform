import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { HUB } from "./editions";
import type {
  Edition,
  LexicalNode,
  Media,
  Navigation,
  Paged,
  Section,
  SiteSettings,
  Story,
  StoryCard,
} from "./types";

/**
 * Everything the site reads from the InfoPype admin goes through here.
 *
 * Each read is cached ('use cache') and tagged with the same tags the admin sends to
 * /api/revalidate when content changes, so a save in the admin refreshes exactly the
 * pages that show that content:
 *   posts · breaking · trending · top-stories · post:<slug> · layout · settings · ads · pages · page:<slug>
 * cacheLife('hours') is only a safety net in case a refresh message is ever missed.
 */

const CMS_URL = (process.env.CMS_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

export class CmsError extends Error {}

async function cms<T>(path: string): Promise<T> {
  const res = await fetch(`${CMS_URL}/api${path}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new CmsError(`CMS ${res.status} for ${path}`);
  return (await res.json()) as T;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== "") q.set(k, String(v));
  return q.toString();
};

/** The ?edition= value the admin expects: a country code, or nothing for the hub. */
const ed = (edition: string) => (edition === HUB ? undefined : edition);
const feed = (path: string, edition: string) =>
  `${path}${ed(edition) ? `?edition=${edition}` : ""}`;

// ---------- Shaping raw Payload documents ----------

type AnyDoc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const mediaOf = (m: AnyDoc | null | undefined): Media | null =>
  m && typeof m === "object"
    ? {
        url: m.url ?? null,
        alt: m.alt ?? null,
        caption: m.caption ?? null,
        credit: m.credit ?? null,
        width: m.width ?? null,
        height: m.height ?? null,
        sizes: {
          // The feeds already flatten sizes to URLs; raw documents keep them as objects.
          thumbnail:
            typeof m.sizes?.thumbnail === "string"
              ? m.sizes.thumbnail
              : (m.sizes?.thumbnail?.url ?? null),
          card:
            typeof m.sizes?.card === "string"
              ? m.sizes.card
              : (m.sizes?.card?.url ?? null),
          hero:
            typeof m.sizes?.hero === "string"
              ? m.sizes.hero
              : (m.sizes?.hero?.url ?? null),
        },
      }
    : null;

const refOf = (r: AnyDoc | null | undefined) =>
  r && typeof r === "object"
    ? {
        id: r.id as number,
        name: String(r.name ?? ""),
        slug: String(r.slug ?? ""),
      }
    : null;

/** Works for both feed items (already shaped) and raw /api/posts documents. */
export function toCard(p: AnyDoc): StoryCard {
  const category = refOf(p.category);
  const sections = Array.isArray(p.sections)
    ? p.sections.map(refOf).filter(Boolean)
    : [];
  return {
    id: p.id,
    title: p.title ?? "",
    subtitle: p.subtitle ?? null,
    excerpt: p.excerpt || p.subtitle || null,
    slug: p.slug,
    publishedAt: p.publishedAt ?? null,
    views: Number(p.views) || 0,
    category,
    sections: (sections.length
      ? sections
      : category
        ? [category]
        : []) as StoryCard["sections"],
    author:
      p.author && typeof p.author === "object"
        ? {
            id: p.author.id,
            name: p.author.name,
            jobTitle: p.author.jobTitle ?? null,
            avatar: p.author.avatar ?? null,
          }
        : null,
    featuredImage: mediaOf(p.featuredImage),
    pinned: {
      breaking: Boolean(p.pinned?.breaking ?? p.pinBreaking),
      trending: Boolean(p.pinned?.trending ?? p.pinTrending),
      top: Boolean(p.pinned?.top ?? p.pinTopStories),
    },
    featured: Boolean(p.featured),
    hasVideo: Boolean(p.hasVideo ?? (p.video || p.videoUrl)),
    edition:
      p.edition && typeof p.edition === "object"
        ? {
            code: String(p.edition.code),
            name: String(p.edition.name),
            flag: p.edition.flag ?? null,
          }
        : null,
  };
}

const videoOf = (v: AnyDoc | null | undefined): Story["video"] => {
  if (v?.type === "youtube" && /^[\w-]{11}$/.test(v.id ?? ""))
    return { type: "youtube", id: v.id, upright: Boolean(v.upright) };
  if (v?.type === "file" && v.url)
    return {
      type: "file",
      url: String(v.url),
      mimeType: String(v.mimeType ?? "video/mp4"),
      caption: v.caption ?? null,
      credit: v.credit ?? null,
    };
  return null;
};

function toStory(p: AnyDoc): Story {
  return {
    ...toCard(p),
    content: p.content ?? null,
    video: videoOf(p.video),
    gist: Array.isArray(p.gist) ? p.gist.map(String).filter(Boolean) : [],
    tags: Array.isArray(p.tags)
      ? (p.tags.map(refOf).filter(Boolean) as Story["tags"])
      : [],
    metaTitle: p.metaTitle ?? null,
    metaDescription: p.metaDescription ?? null,
    socialCaption: p.socialCaption ?? null,
    sourceName: p.sourceName || null,
    sourceUrl: p.sourceUrl || null,
    updatedAt: p.updatedAt,
    editions: Array.isArray(p.editions) ? p.editions.map(String) : [],
  };
}

type ListQuery = {
  edition: string;
  section?: number;
  tag?: number;
  q?: string;
  exclude?: number;
  sort?: "latest" | "popular";
};

/** Published stories, newest first (the admin's /api/public/stories: author name included, nothing private). */
async function listPosts(
  query: ListQuery,
  page = 1,
  limit = 12,
): Promise<Paged<StoryCard>> {
  const res = await cms<{
    docs: AnyDoc[];
    page: number;
    totalPages: number;
    totalDocs: number;
  }>(
    `/public/stories?${qs({ ...query, edition: ed(query.edition), page, limit })}`,
  );
  return {
    docs: res.docs.map(toCard),
    page: res.page,
    totalPages: res.totalPages,
    totalDocs: res.totalDocs,
  };
}

// ---------- Feeds ----------

export async function getBreaking(edition: string): Promise<StoryCard[]> {
  "use cache";
  cacheTag("breaking", "posts");
  cacheLife("hours");
  const { posts } = await cms<{ posts: AnyDoc[] }>(
    feed("/feeds/breaking", edition),
  );
  return posts.map(toCard);
}

export async function getTrending(edition: string): Promise<StoryCard[]> {
  "use cache";
  cacheTag("trending", "posts");
  cacheLife("hours");
  const data = await cms<{ posts?: AnyDoc[] } | AnyDoc[]>(
    feed("/feeds/trending", edition),
  );
  const posts = Array.isArray(data) ? data : (data.posts ?? []);
  return posts.map(toCard);
}

/**
 * News of the day: the story pinned in the admin, while its pin lasts (Settings → Feeds hours).
 * Kept only until the pin runs out, so the homepage switches to the newest story on time.
 */
export async function getTopStories(edition: string): Promise<StoryCard[]> {
  "use cache";
  cacheTag("top-stories", "posts");
  const { posts, expiresAt } = await cms<{
    posts: AnyDoc[];
    expiresAt?: string | null;
  }>(feed("/feeds/top-stories", edition));
  const left = expiresAt
    ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000)
    : NaN;
  if (left > 0 && left < 3600)
    cacheLife({
      stale: 30,
      revalidate: Math.max(left, 60),
      expire: Math.max(left, 60) * 2,
    });
  else cacheLife("hours");
  return posts.map(toCard);
}

export async function getLatest(
  edition: string,
  limit = 12,
): Promise<StoryCard[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return (await listPosts({ edition }, 1, limit)).docs;
}

/** Most read stories of all time (the "Most Read" box). */
export async function getMostRead(
  edition: string,
  limit = 4,
): Promise<StoryCard[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return (await listPosts({ edition, sort: "popular" }, 1, limit)).docs;
}

// ---------- Sections, tags, settings ----------

export async function getNavigation(): Promise<Navigation> {
  "use cache";
  cacheTag("layout");
  cacheLife("hours");
  return cms<Navigation>("/navigation");
}

/** A fixed page from the admin's Pages (About us, Privacy…). Only published pages are visible. */
export type InfoPage = {
  title: string;
  slug: string;
  intro: string | null;
  content: { root: LexicalNode } | null;
  updatedAt: string;
};
export type PageLink = {
  title: string;
  slug: string;
  footer: "infopype" | "legal" | "none";
};

/** Published pages for the footer, in their chosen order. */
export async function getPageLinks(): Promise<PageLink[]> {
  "use cache";
  cacheTag("pages");
  cacheLife("hours");
  const res = await cms<{ docs: AnyDoc[] }>(
    `/pages?${qs({ "where[status][equals]": "published", sort: "order", limit: 50, depth: 0, "select[title]": "true", "select[slug]": "true", "select[footer]": "true" })}`,
  );
  return res.docs.map((d) => ({
    title: d.title,
    slug: d.slug,
    footer: d.footer ?? "none",
  }));
}

export async function getPage(slug: string): Promise<InfoPage | null> {
  "use cache";
  cacheTag("pages", `page:${slug}`);
  cacheLife("hours");
  const res = await cms<{ docs: AnyDoc[] }>(
    `/pages?${qs({ "where[slug][equals]": slug, "where[status][equals]": "published", limit: 1, depth: 0 })}`,
  );
  const d = res.docs[0];
  return d
    ? {
        title: d.title,
        slug: d.slug,
        intro: d.intro ?? null,
        content: d.content ?? null,
        updatedAt: d.updatedAt,
      }
    : null;
}

export async function getSection(slug: string): Promise<Section | null> {
  "use cache";
  cacheTag("layout", `section:${slug}`);
  cacheLife("hours");
  const res = await cms<{ docs: AnyDoc[] }>(
    `/categories?${qs({ "where[slug][equals]": slug, limit: 1, depth: 0 })}`,
  );
  const c = res.docs[0];
  return c
    ? {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description ?? null,
      }
    : null;
}

/** Stories filed in a section, whether it is their primary section or an extra one. */
export async function getSectionStories(
  edition: string,
  sectionId: number,
  page = 1,
  limit = 12,
  sort: "latest" | "popular" = "latest",
): Promise<Paged<StoryCard>> {
  "use cache";
  cacheTag("posts", "layout");
  cacheLife("hours");
  return listPosts({ edition, section: sectionId, sort }, page, limit);
}

export async function getTag(
  slug: string,
): Promise<{ id: number; name: string; slug: string } | null> {
  "use cache";
  cacheTag("posts", `tag:${slug}`);
  cacheLife("hours");
  const res = await cms<{ docs: AnyDoc[] }>(
    `/tags?${qs({ "where[slug][equals]": slug, limit: 1, depth: 0 })}`,
  );
  const t = res.docs[0];
  return t ? { id: t.id, name: t.name, slug: t.slug } : null;
}

export async function getTagStories(
  edition: string,
  tagId: number,
  page = 1,
  limit = 12,
): Promise<Paged<StoryCard>> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return listPosts({ edition, tag: tagId }, page, limit);
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const s = await cms<AnyDoc>("/globals/site-settings?depth=0").catch(
    () => ({}) as AnyDoc,
  );
  return {
    siteName: s.siteName || "InfoPype",
    tagline: s.tagline ?? null,
    contactEmail: s.contactEmail ?? null,
    contactBox: {
      email: s.contactBox?.email || null,
      whatsapp: s.contactBox?.whatsapp || null,
    },
    breakingTickerText: s.breakingTickerText ?? null,
    social: {
      linkedin: s.linkedin || undefined,
      facebook: s.facebook || undefined,
      instagram: s.instagram || undefined,
      x: s.x || undefined,
      threads: s.threads || undefined,
      bluesky: s.bluesky || undefined,
      tiktok: s.tiktok || undefined,
      whatsappChannel: s.whatsappChannel || undefined,
      telegram: s.telegram || undefined,
      lekeelekee: s.lekeelekee || undefined,
    },
    liveScores: {
      enabled: s.liveScoresEnabled !== false,
      max: Math.min(6, Math.max(1, Number(s.liveScoresMax) || 3)),
    },
  };
}

// ---------- Football scores ----------

/** One competition's matches today, as the admin keeps them (see the admin's lib/liveScores.ts). */
export type ScoreDay = { id: number; fixtures: Record<string, unknown>[] };

/**
 * Today's matches in the competitions chosen in the admin. The admin asks Highlightly and keeps one
 * copy for every copy of this site, so this costs no Highlightly requests. Null when unreachable.
 */
export async function getLiveScoreDays(): Promise<{
  enabled: boolean;
  max: number;
  /** True when today's scores couldn't be fetched yet (not "no matches today"). */
  waiting?: boolean;
  leagues: ScoreDay[];
} | null> {
  try {
    return await cms("/public/live-scores");
  } catch {
    return null;
  }
}

/**
 * One past day's matches or tomorrow's fixtures (yyyy-mm-dd, Lagos), as the admin saved them.
 * `pending`: some aren't saved yet. `inRange`: false outside the days the admin keeps. Null when unreachable.
 */
export async function getLiveScoreDay(date: string): Promise<{
  enabled: boolean;
  day: string;
  inRange: boolean;
  /** Tomorrow's fixtures. */
  ahead?: boolean;
  pending: boolean;
  leagues: ScoreDay[];
} | null> {
  try {
    return await cms(`/public/live-scores?${qs({ date })}`);
  } catch {
    return null;
  }
}

// ---------- Stories ----------

export async function getStory(slug: string): Promise<Story | null> {
  "use cache";
  cacheTag("posts", `post:${slug}`);
  cacheLife("hours");
  const res = await fetch(
    `${CMS_URL}/api/public/story/${encodeURIComponent(slug)}`,
    { headers: { accept: "application/json" } },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new CmsError(`CMS ${res.status} for story ${slug}`);
  const { story } = (await res.json()) as { story: AnyDoc };
  return toStory(story);
}

/** Other recent stories from the same section, for "More from …". */
export async function getRelated(
  edition: string,
  story: Pick<StoryCard, "id" | "category">,
  limit = 4,
): Promise<StoryCard[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  if (!story.category) return [];
  const res = await listPosts(
    { edition, section: story.category.id, exclude: story.id },
    1,
    limit,
  );
  return res.docs;
}

/** Search is per-visitor, so it is not cached. */
export async function searchStories(
  edition: string,
  term: string,
  page = 1,
): Promise<Paged<StoryCard>> {
  return listPosts({ edition, q: term }, page, 12);
}

// ---------- Country editions ----------

/** Every country set up in the admin, live or not, in the admin's order. */
export async function getEditions(): Promise<Edition[]> {
  "use cache";
  cacheTag("editions", "layout");
  cacheLife("hours");
  const res = await cms<{ docs: AnyDoc[] }>(
    `/editions?${qs({ limit: 100, sort: "order", depth: 0 })}`,
  );
  return res.docs.map((e) => ({
    code: String(e.code),
    name: String(e.name),
    flag: e.flag ?? null,
    domain: e.domain ?? null,
    active: Boolean(e.active),
    language: e.language ?? "en",
    timeZone: e.timeZone ?? "Africa/Lagos",
    tagline: e.tagline ?? null,
  }));
}

/** Live countries only (what readers can pick from). */
export async function getLiveEditions(): Promise<Edition[]> {
  return (await getEditions()).filter((e) => e.active);
}
