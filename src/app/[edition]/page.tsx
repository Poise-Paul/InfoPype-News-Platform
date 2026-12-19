import Link from "next/link";
import { Suspense } from "react";

import { AdSlot } from "@/components/AdSlot";
import { Flame } from "@/components/icons";
import { EditionLinks } from "@/components/EditionSwitcher";
import { LiveScores } from "@/components/LiveScores";
import { DailyPypeCard } from "@/components/NewsletterCards";
import { HomeSkeleton } from "@/components/Skeletons";
import {
  BlockTitle,
  Byline,
  Img,
  Kicker,
  LeadStory,
  ListItem,
  RankedItem,
  SerifCard,
  SmallRow,
  UnverifiedItem,
} from "@/components/StoryCards";
import { TimeAgo } from "@/components/TimeAgo";
import {
  getBreaking,
  getEditions,
  getMostRead,
  getNavigation,
  getSectionStories,
  getTopStories,
  getTrending,
} from "@/lib/cms";
import { HUB } from "@/lib/editions";
import { storyHref } from "@/lib/links";
import { isSports, isUnconfirmed } from "@/lib/sectionColors";
import type { SectionRef, StoryCard } from "@/lib/types";

type Block = { section: SectionRef; stories: StoryCard[] };

/**
 * Homepage (Figma "Home"). Every block is cached and refreshed by the admin:
 * Top Stories = pinned Top Stories (else newest) · Trending News = trending feed ·
 * Breaking Stories = breaking feed · Most Read = most viewed · then one block per section.
 * Blocks with no stories are left out.
 */
export default function HomePage({ params }: PageProps<"/[edition]">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent params={params} />
    </Suspense>
  );
}

async function HomeContent({
  params,
}: Pick<PageProps<"/[edition]">, "params">) {
  const { edition } = await params;
  const [top, breaking, trending, mostRead, nav, editions] = await Promise.all([
    getTopStories(edition).catch(() => []),
    getBreaking(edition).catch(() => []),
    getTrending(edition).catch(() => []),
    getMostRead(edition, 4).catch(() => []),
    getNavigation().catch(() => ({ main: [], more: [] })),
    edition === HUB ? getEditions().catch(() => []) : [],
  ]);

  const lead = top[0] ?? breaking[0];
  if (!lead) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-extrabold">No stories yet</h1>
        <p className="mt-3 text-body">
          Stories published in the InfoPype admin appear here straight away.
        </p>
      </div>
    );
  }

  const trendingList = (trending.length ? trending : breaking).slice(0, 7);
  const breakingRow = breaking.filter((s) => s.id !== lead.id).slice(0, 4);

  const blocks: Block[] = (
    await Promise.all(
      [...nav.main, ...nav.more].map(async (section) => ({
        section,
        stories:
          (await getSectionStories(edition, section.id, 1, 4).catch(() => null))
            ?.docs ?? [],
      })),
    )
  ).filter((b) => b.stories.length > 0);

  const sports = blocks.find((b) => isSports(b.section.slug));
  const unconfirmed = blocks.find((b) => isUnconfirmed(b.section.slug));
  const regular = blocks.filter((b) => b !== sports && b !== unconfirmed);
  const features = regular.slice(0, 2);
  const bottom = regular.slice(2, 6);

  return (
    <div>
      {/* infopype.com: the Africa hub, with a way into each country's own site */}
      {edition === HUB && editions.some((e) => e.active) && (
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between">
            <p className="text-[13px] text-body">
              <strong className="text-ink">Across Africa.</strong> Pick your
              country for local news:
            </p>
            <EditionLinks current={edition} editions={editions} />
          </div>
        </div>
      )}
      <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
        <AdSlot
          placement="home-leaderboard"
          only="computers"
          className="mt-6"
        />
        <AdSlot placement="mobile-banner" only="phones" className="mt-4" />

        {/* Trending News · Top Stories · sidebar (300px on wide screens, as in the Figma, so the 300×250 box fits) */}
        <section className="mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)_250px] xl:grid-cols-[270px_minmax(0,1fr)_300px]">
          <div className="order-2 lg:order-1">
            <BlockTitle
              title="Trending News"
              icon={<Flame className="text-breaking" />}
              href="/trending"
            />
            <ul>
              {trendingList.map((s) => (
                <ListItem key={s.id} story={s} flame />
              ))}
            </ul>
          </div>

          <div className="order-1 lg:order-2">
            <BlockTitle title="Top Stories" />
            <LeadStory story={lead} />
            <AdSlot
              placement="home-under-lead"
              only="computers"
              className="mt-6"
            />
            <AdSlot placement="mobile-in-feed" only="phones" className="mt-6" />
          </div>

          <aside className="order-3 space-y-6">
            <AdSlot placement="sidebar-mpu" />
            {mostRead.length > 0 && (
              <section className="rounded-md border border-line bg-white p-4">
                <h2 className="title-rule font-serif text-[19px] font-bold">
                  Most Read
                </h2>
                <ol className="mt-2.5">
                  {mostRead.map((s, i) => (
                    <RankedItem key={s.id} story={s} rank={i + 1} />
                  ))}
                </ol>
              </section>
            )}
            <DailyPypeCard />
          </aside>
        </section>

        {/* Breaking Stories */}
        {breakingRow.length > 0 && (
          <section className="mt-14">
            <BlockTitle title="Breaking Stories" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {breakingRow.map((s) => (
                <SerifCard key={s.id} story={s} />
              ))}
            </div>
          </section>
        )}

        <AdSlot placement="home-mid" only="computers" className="mt-14" />

        {/* Section features + Un-Confirmed */}
        {(features.length > 0 || unconfirmed) && (
          <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-14">
              {features.map(({ section, stories }) => (
                <section key={section.id}>
                  <BlockTitle title={section.name} href={`/${section.slug}`} />
                  <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
                    <SerifCard story={stories[0]} big />
                    <div className="space-y-5">
                      {stories.slice(1, 4).map((s) => (
                        <SmallRow key={s.id} story={s} />
                      ))}
                    </div>
                  </div>
                </section>
              ))}
            </div>
            <aside className="space-y-8">
              {unconfirmed && (
                <section>
                  <BlockTitle
                    title={unconfirmed.section.name}
                    href={`/${unconfirmed.section.slug}`}
                  />
                  <p className="-mt-2 text-[11.5px] leading-relaxed text-muted">
                    Gists we’re still checking. Treat with caution — we’ll
                    update when confirmed.
                  </p>
                  <ul className="mt-2">
                    {unconfirmed.stories.map((s) => (
                      <UnverifiedItem key={s.id} story={s} />
                    ))}
                  </ul>
                </section>
              )}
              <AdSlot placement="home-lower-mpu" only="computers" />
            </aside>
          </div>
        )}
      </div>

      {/* Sports band */}
      {sports && (
        <section className="mt-16 bg-ink py-10 text-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
            <BlockTitle
              title={sports.section.name}
              href={`/${sports.section.slug}`}
              dark
            />
            <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              <article className="group">
                <Link
                  href={storyHref(sports.stories[0])}
                  className="block overflow-hidden rounded-md"
                >
                  <Img
                    media={sports.stories[0].featuredImage}
                    size="hero"
                    className="aspect-[16/8] w-full transition duration-500 group-hover:scale-[1.02]"
                  />
                </Link>
                <Kicker story={sports.stories[0]} className="mt-3" />
                <h3 className="mt-1 font-serif text-[22px] leading-tight font-bold sm:text-[26px]">
                  <Link
                    href={storyHref(sports.stories[0])}
                    className="hover:text-orange"
                  >
                    {sports.stories[0].title}
                  </Link>
                </h3>
                <Byline story={sports.stories[0]} light className="mt-2" />
              </article>
              <div>
                <LiveScores className="mb-5" />
                <ul className="divide-y divide-white/10">
                  {sports.stories.slice(1, 4).map((s) => (
                    <li key={s.id} className="py-4 first:pt-0">
                      <h3 className="font-serif text-[15px] leading-snug font-bold">
                        <Link href={storyHref(s)} className="hover:text-orange">
                          {s.title}
                        </Link>
                      </h3>
                      <p className="mt-1 text-[11px] text-white/60">
                        <TimeAgo iso={s.publishedAt} />
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* One story from each remaining section */}
      {bottom.length > 0 && (
        <section className="mx-auto mt-14 max-w-[1240px] px-4 sm:px-5">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {bottom.map(({ section, stories }) => (
              <div key={section.id}>
                <BlockTitle
                  title={section.name}
                  href={`/${section.slug}`}
                  cta="More"
                />
                <SerifCard story={stories[0]} excerpt={false} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
