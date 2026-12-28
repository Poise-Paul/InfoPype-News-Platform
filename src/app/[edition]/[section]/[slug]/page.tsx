import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";

import { AdSlot } from "@/components/AdSlot";
import { Comments } from "@/components/Comments";
import { ArrowRight, Verified, Zap } from "@/components/icons";
import { StorySkeleton } from "@/components/Skeletons";
import { Reactions } from "@/components/Reactions";
import { plainText, RichText } from "@/components/RichText";
import { ShareButton, ShareRail, ShareRow } from "@/components/ShareButtons";
import { ShareTracker } from "@/components/ShareTracker";
import {
  FeaturedTag,
  DisplayTitle,
  OverlayCard,
  Pill,
  TrendingCard,
} from "@/components/StoryCards";
import { StoryVideo } from "@/components/StoryVideo";
import { ViewTracker } from "@/components/ViewTracker";
import {
  getBreaking,
  getEditions,
  getLatest,
  getRelated,
  getStory,
  getTrending,
} from "@/lib/cms";
import { HUB, editionOrigin } from "@/lib/editions";
import { formatDateTime, readingMinutes } from "@/lib/format";
import { sectionHref, storyHref, tagHref } from "@/lib/links";
import type { Story } from "@/lib/types";
import { Poll } from "@/components/Poll";

/**
 * Where a story lives: its home country's domain (infopype.ng/…). Copies on other countries'
 * domains and on infopype.com tell Google that address is the main one.
 */
async function storyAddresses(story: Story) {
  const editions = await getEditions().catch(() => []);
  const live = editions.filter(
    (e) => e.active && story.editions.includes(e.code),
  );
  const home =
    live.find((e) => e.code === story.edition?.code) ?? live[0] ?? null;
  const path = storyHref(story);
  return {
    home,
    path,
    canonical: `${editionOrigin(home?.code ?? HUB, home?.domain)}${path}`,
    /** hreflang: the same story on each country domain it runs in, plus infopype.com. */
    languages: {
      ...Object.fromEntries(
        live.map((e) => [
          `${e.language}-${e.code.toUpperCase()}`,
          `${editionOrigin(e.code, e.domain)}${path}`,
        ]),
      ),
      "x-default": `${editionOrigin(HUB)}${path}`,
    },
  };
}

export async function generateMetadata(
  props: PageProps<"/[edition]/[section]/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const story = await getStory(slug).catch(() => null);
  if (!story) return { title: "Story not found" };
  const { canonical, languages } = await storyAddresses(story);
  const description =
    story.metaDescription || story.excerpt || story.subtitle || undefined;
  const image =
    story.featuredImage?.sizes.hero ||
    story.featuredImage?.sizes.card ||
    story.featuredImage?.url;
  return {
    title: story.metaTitle || story.title,
    description,
    alternates: { canonical, languages },
    openGraph: {
      type: "article",
      title: story.metaTitle || story.title,
      description: story.socialCaption || description,
      url: canonical,
      publishedTime: story.publishedAt ?? undefined,
      modifiedTime: story.updatedAt,
      section: story.category?.name,
      authors: story.author?.name ? [story.author.name] : undefined,
      tags: story.tags.map((t) => t.name),
      images: image
        ? [{ url: image, alt: story.featuredImage?.alt ?? "" }]
        : undefined,
    },
  };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

async function StoryPageContent(
  props: PageProps<"/[edition]/[section]/[slug]">,
) {
  const { edition, section, slug } = await props.params;
  const story = await getStory(slug).catch(() => null);
  if (!story) notFound();

  // One address per story: /<primary-section>/<slug>. Old or wrong section links are redirected.
  const { home, path, canonical } = await storyAddresses(story);
  if (!home) notFound(); // none of the story's countries is live yet
  // On a country domain the story doesn't run in, send readers to its home country.
  if (edition !== HUB && !story.editions.includes(edition))
    permanentRedirect(canonical);
  if (section !== (story.category?.slug ?? "news")) permanentRedirect(path);

  const [related, trending, breaking, latest] = await Promise.all([
    getRelated(edition, story, 3).catch(() => []),
    getTrending(edition).catch(() => []),
    getBreaking(edition).catch(() => []),
    getLatest(edition, 6).catch(() => []),
  ]);
  const keepReading = (
    related.length ? related : latest.filter((s) => s.id !== story.id)
  ).slice(0, 3);
  const trendingNow = (trending.length ? trending : breaking)
    .filter((s) => s.id !== story.id)
    .slice(0, 5);

  // Where the mid-story banner goes: at the section break (just before a heading) nearest the middle,
  // so it sits between two parts of the story; else halfway down. Never before the 4th paragraph.
  const blocks = story.content?.root?.children ?? [];
  const half = Math.floor(blocks.length / 2);
  const breaks = blocks
    .map((b, i) => (b.type === "heading" && i >= 4 ? i - 1 : -1))
    .filter((i) => i >= 3);
  const midPoint = breaks.length
    ? breaks.reduce((a, b) => (Math.abs(b - half) < Math.abs(a - half) ? b : a))
    : Math.max(3, half);
  // Where the text ad goes: about a third of the way down, always above the banner.
  const textPoint = Math.max(
    2,
    Math.min(
      Math.floor((story.content?.root?.children?.length ?? 0) / 3),
      midPoint - 1,
    ),
  );
  const words = plainText(story.content?.root)
    .split(/\s+/)
    .filter(Boolean).length;
  const hero = story.featuredImage;
  const heroSrc = hero?.sizes.hero || hero?.sizes.card || hero?.url;
  const url = canonical;
  const shareTitle = story.socialCaption || story.title;
  const place = story.tags[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: story.title,
    description: story.excerpt ?? undefined,
    image: heroSrc ? [heroSrc] : undefined,
    datePublished: story.publishedAt ?? undefined,
    dateModified: story.updatedAt,
    author: story.author
      ? [{ "@type": "Person", name: story.author.name }]
      : undefined,
    publisher: { "@type": "Organization", name: "InfoPype" },
    mainEntityOfPage: url,
    articleSection: story.category?.name,
    // Google lists a story's video only when it knows its cover, date and address.
    video:
      story.video && heroSrc
        ? {
            "@type": "VideoObject",
            name: story.title,
            description: story.excerpt ?? story.title,
            thumbnailUrl: [heroSrc],
            uploadDate: story.publishedAt ?? story.updatedAt,
            ...(story.video.type === "youtube"
              ? {
                  embedUrl: `https://www.youtube-nocookie.com/embed/${story.video.id}`,
                }
              : { contentUrl: story.video.url }),
          }
        : undefined,
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <ViewTracker postId={story.id} />
      <ShareTracker slug={story.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* 320×100 banner at the top on phones */}
      <AdSlot
        placement="mobile-top"
        section={section}
        only="phones"
        className="mt-4"
      />

      <div className="grid gap-10 pt-6 lg:grid-cols-[48px_minmax(0,1fr)_300px] lg:pt-8 xl:grid-cols-[56px_minmax(0,1fr)_340px] xl:gap-12">
        {/* Share rail */}
        <aside className="hidden lg:block">
          <div data-share className="sticky top-24 pt-28">
            <ShareRail url={url} title={shareTitle} />
          </div>
        </aside>

        <article className="min-w-0 max-w-[720px]">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted"
          >
            <Link href="/" className="hover:text-orange">
              Home
            </Link>
            {story.category && (
              <>
                <span aria-hidden>/</span>
                <Link
                  href={sectionHref(story.category)}
                  className={
                    place ? "hover:text-orange" : "font-semibold text-ink"
                  }
                >
                  {story.category.name}
                </Link>
              </>
            )}
            {place && (
              <>
                <span aria-hidden>/</span>
                <Link
                  href={tagHref(place)}
                  className="font-semibold text-ink hover:text-orange"
                >
                  {place.name}
                </Link>
              </>
            )}
          </nav>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Pill section={story.category} extra={place?.name} />
            {story.featured && <FeaturedTag />}
          </div>
          <h1 className="mt-3 font-display text-[34px] leading-[1.02] font-extrabold tracking-[-0.035em] sm:text-[44px] xl:text-[48px]">
            {story.title}
          </h1>
          {story.subtitle && (
            <p className="mt-4 text-[15px] leading-relaxed text-body sm:text-base">
              {story.subtitle}
            </p>
          )}

          {/* Byline */}
          <div className="mt-5 flex items-center gap-3">
            {story.author?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={story.author.avatar}
                alt=""
                className="size-9 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-orange text-[11px] font-bold text-white">
                {initials(story.author?.name ?? "InfoPype")}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[13px] font-bold">
                {story.author?.name ?? "InfoPype"} <Verified />
              </p>
              <p className="text-[11px] text-muted">
                {[
                  story.author?.jobTitle,
                  formatDateTime(story.publishedAt),
                  words > 0 ? `${readingMinutes(words)} min read` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <span data-share>
              <ShareButton url={url} title={shareTitle} />
            </span>
          </div>

          {story.video ? (
            <figure className="mt-5">
              <StoryVideo
                youTube={
                  story.video.type === "youtube" ? story.video.id : undefined
                }
                src={story.video.type === "file" ? story.video.url : undefined}
                type={
                  story.video.type === "file" ? story.video.mimeType : undefined
                }
                upright={story.video.type === "youtube" && story.video.upright}
                poster={heroSrc}
                title={story.title}
              />
              {story.video.type === "file" &&
                (story.video.caption || story.video.credit) && (
                  <figcaption className="mt-2 text-[10.5px] text-muted">
                    {[
                      story.video.caption?.replace(/\.?\s*$/, "."),
                      story.video.credit && `Video: ${story.video.credit}`,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  </figcaption>
                )}
            </figure>
          ) : heroSrc ? (
            <figure className="mt-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroSrc}
                alt={hero?.alt ?? ""}
                className="aspect-[16/11] w-full rounded-xl object-cover"
              />
              {(hero?.caption || hero?.credit) && (
                <figcaption className="mt-2 text-[10.5px] text-muted">
                  {[
                    hero?.caption?.replace(/\.?\s*$/, "."),
                    hero?.credit && `Photo: ${hero.credit}`,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </figcaption>
              )}
            </figure>
          ) : null}

          <div data-share className="mt-5 lg:hidden">
            <ShareRow url={url} title={shareTitle} />
          </div>

          {story.gist.length > 0 && (
            <aside
              aria-labelledby="quick-gist"
              className="mt-6 rounded-2xl bg-lime px-5 py-5 sm:px-7 sm:py-6"
            >
              <h2
                id="quick-gist"
                className="flex items-center gap-2 font-display text-lg font-extrabold tracking-[-0.02em] sm:text-xl"
              >
                <Zap size={20} className="text-orange" /> Quick gist
              </h2>
              <ul className="mt-3 space-y-2.5">
                {story.gist.map((point, i) => (
                  <li
                    key={i}
                    className="flex gap-3 text-[15px] leading-snug sm:text-base"
                  >
                    <ArrowRight size={18} className="mt-[3px] shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          <div className="mt-7">
            <RichText
              content={story.content}
              inserts={{
                0: (
                  <AdSlot
                    placement="article-inline"
                    section={section}
                    only="phones"
                    className="my-2"
                  />
                ),
                1: <AdSlot placement="text-link" section={section} />,
                // Text ad a third of the way down, before the banner.
                [textPoint]: (
                  <AdSlot
                    placement="article-text"
                    section={section}
                    className="my-5"
                  />
                ),
                // 728×90 halfway down the story (never right under the sponsored link).
                [midPoint]: (
                  <AdSlot
                    placement="article-mid"
                    section={section}
                    only="computers"
                    className="my-6"
                  />
                ),
              }}
            />
          </div>
          <p className="mt-8 text-[13px] italic text-muted">
            {story.sourceName || story.sourceUrl ? (
              <>
                Original story from{" "}
                {story.sourceUrl ? (
                  <a
                    href={story.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline hover:text-orange"
                  >
                    {story.sourceName || "the source"}
                  </a>
                ) : (
                  story.sourceName
                )}
              </>
            ) : (
              "Story under remains allegedly as written. Supporting Stories may come with Source(s)."
            )}
          </p>
          {story.tags.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
              {story.tags.map((t) => (
                <li key={t.id}>
                  <Link
                    href={tagHref(t)}
                    className="inline-block rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-orange hover:text-orange"
                  >
                    #{t.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <AdSlot
            placement="article-bottom"
            section={section}
            only="computers"
            className="mt-10"
          />
          <Poll story={story.slug} className="mt-10" />
          <Reactions slug={story.slug} />
          {/* Video ads (560×300) */}
          <AdSlot placement="inner-video" section={section} className="mt-10" />
          <Comments slug={story.slug} />
          <AdSlot
            placement="inner-banner"
            section={section}
            only="computers"
            className="mt-10"
          />
        </article>

        <aside className="space-y-6">
          <AdSlot placement="sidebar-mpu" section={section} only="wide" />
          <Poll story={story.slug} className="hidden lg:block" />
          <TrendingCard stories={trendingNow} />
          <div className="sticky top-20">
            <AdSlot
              placement="sidebar-half-page"
              section={section}
              only="wide"
            />
          </div>
        </aside>
      </div>

      <AdSlot
        placement="article-end"
        section={section}
        only="computers"
        className="mt-12"
      />

      {keepReading.length > 0 && (
        <section className="mt-14">
          <DisplayTitle
            title="Keep reading"
            href={story.category ? sectionHref(story.category) : undefined}
            cta={
              story.category ? `More from ${story.category.name}` : undefined
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {keepReading.map((s) => (
              <OverlayCard key={s.id} story={s} />
            ))}
          </div>
        </section>
      )}

      {/* 970×90 at the bottom of the page */}
      <AdSlot
        placement="inner-long"
        section={section}
        only="computers"
        className="mt-14"
      />
    </div>
  );
}

/** The address-specific part streams in behind a placeholder, so the page frame shows instantly. */
export default function StoryPage(
  props: PageProps<"/[edition]/[section]/[slug]">,
) {
  return (
    <Suspense fallback={<StorySkeleton />}>
      <StoryPageContent {...props} />
    </Suspense>
  );
}
