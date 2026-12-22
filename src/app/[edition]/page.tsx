import Link from "next/link";
import { type ReactNode, Suspense } from "react";

import { AdSlot } from "@/components/AdSlot";
import { Flame } from "@/components/icons";
import { ContactCard, DailyPypeCard } from "@/components/NewsletterCards";
import { HomeSkeleton } from "@/components/Skeletons";
import {
  BlockTitle,
  Byline,
  CompactItem,
  Img,
  Kicker,
  LeadStory,
  ListItem,
  RankedItem,
  SerifCard,
  SmallRow,
  VideoMark,
} from "@/components/StoryCards";
import { TimeAgo } from "@/components/TimeAgo";
import {
  getBreaking,
  getLatest,
  getMostRead,
  getNavigation,
  getSectionStories,
  getSettings,
  getStory,
  getTopStories,
  getTrending,
} from "@/lib/cms";
import { storyHref } from "@/lib/links";
import { isSports, isUnconfirmed } from "@/lib/sectionColors";

const isEntertainment = (slug: string) => slug === "entertainment";
import type { SectionRef, StoryCard } from "@/lib/types";

type Block = { section: SectionRef; stories: StoryCard[] };

/**
 * Homepage (Figma "Home"). Every block is cached and refreshed by the admin:
 * News of the day = the story pinned in the admin (for Settings → Feeds hours), else the newest ·
 * Breaking Stories (left column) = breaking feed · Most Read = most viewed · Trending News (row) =
 * trending feed · then one block per section, with Technology beside the first two.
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
  const [top, latest, breaking, trending, mostRead, nav, settings] =
    await Promise.all([
      getTopStories(edition).catch(() => []),
      getLatest(edition, 1).catch(() => []),
      getBreaking(edition).catch(() => []),
      getTrending(edition).catch(() => []),
      getMostRead(edition, 5).catch(() => []),
      getNavigation().catch(() => ({ main: [], more: [] })),
      getSettings().catch(() => null),
    ]);

  const lead = top[0] ?? latest[0] ?? breaking[0];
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

  // A lead story with a main video plays right on the homepage.
  const leadVideo = lead.hasVideo
    ? ((await getStory(lead.slug).catch(() => null))?.video ?? null)
    : null;

  const breakingList = breaking.filter((s) => s.id !== lead.id).slice(0, 7);
  const trendingRow = (trending.length ? trending : breaking)
    .filter((s) => s.id !== lead.id)
    .slice(0, 4);

  const blocks: Block[] = (
    await Promise.all(
      [...nav.main, ...nav.more].map(async (section) => ({
        section,
        stories:
          // Entertainment gets more: it has its own list of stories at the side (below)
          (
            await getSectionStories(
              edition,
              section.id,
              1,
              isEntertainment(section.slug) ? 8 : 6,
            ).catch(() => null)
          )?.docs ?? [],
      })),
    )
  ).filter((b) => b.stories.length > 0);

  const sports = blocks.find((b) => isSports(b.section.slug));
  // The list beside the first two sections: Technology (Un-Confirmed if there is no Technology).
  const side =
    blocks.find((b) => b.section.slug === "technology") ??
    blocks.find((b) => isUnconfirmed(b.section.slug));
  // Entertainment has its own block after Sports and the advert under it, with more stories at the side.
  const entertainment = blocks.find((b) => isEntertainment(b.section.slug));
  const regular = blocks.filter(
    (b) => b !== sports && b !== side && b !== entertainment,
  );
  // Two sections beside the Technology list (always two, advert or not), then one story from each of the next four.
  const features = regular.slice(0, 2);
  const bottom = regular.slice(2, 6);

  return (
    <div className="group/home">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
        <AdSlot
          section="home"
          placement="home-leaderboard"
          only="computers"
          className="mt-6"
        />
        <AdSlot
          section="home"
          placement="mobile-banner"
          only="phones"
          className="mt-4"
        />

        {/* Breaking Stories · News of the day · sidebar (300px on wide screens, as in the Figma, so the 300×250 box fits) */}
        <section className="mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)_250px] xl:grid-cols-[270px_minmax(0,1fr)_300px]">
          <div className="order-2 lg:order-1">
            <BlockTitle
              title="Breaking Stories"
              icon={<LiveDot />}
              href="/breaking"
            />
            <ul>
              {breakingList.map((s) => (
                <ListItem key={s.id} story={s} />
              ))}
            </ul>
            {breakingList.length > 0 && (
              <MoreButton href="/breaking" className="mt-4">
                See more breaking news
              </MoreButton>
            )}
            <ContactCard
              email={settings?.contactBox.email ?? null}
              whatsapp={settings?.contactBox.whatsapp ?? null}
            />
          </div>

          <div className="order-1 lg:order-2">
            <BlockTitle title="News of the day" />
            <LeadStory story={lead} video={leadVideo} />
            <AdSlot
              section="home"
              placement="home-under-lead"
              only="computers"
              className="mt-6"
            />
            {/* Video ads (560×300): skippable, several take turns */}
            <AdSlot section="home" placement="home-video" className="mt-6" />
            <AdSlot
              section="home"
              placement="mobile-in-feed"
              only="phones"
              className="mt-6"
            />
          </div>

          <aside className="order-3 space-y-6">
            <AdSlot section="home" placement="sidebar-mpu" />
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
            <ReportCard href="/send-a-gist" />
          </aside>
        </section>
      </div>

      {/* Trending News: a dark band, like Sports */}
      {trendingRow.length > 0 && (
        <section className="mt-14 bg-ink py-10 text-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
            <BlockTitle
              title="Trending News"
              icon={<Flame className="text-breaking" />}
              href="/trending"
              dark
            />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trendingRow.map((s) => (
                <SerifCard key={s.id} story={s} dark />
              ))}
            </div>
            <div className="mt-8 text-center">
              <MoreButton href="/trending">Read more trending news</MoreButton>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
        <AdSlot
          section="home"
          placement="home-mid"
          only="computers"
          className="mt-14"
        />

        {/* Section features + Technology */}
        {(features.length > 0 || side) && (
          <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="flex flex-col gap-14">
              {features.map(({ section, stories }) => (
                <section key={section.id}>
                  <BlockTitle title={section.name} href={`/${section.slug}`} />
                  <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
                    <SerifCard story={stories[0]} big excerpt={false} />
                    <div className="space-y-5">
                      {/* Four beside the big story, so the list ends level with it */}
                      {stories.slice(1, 5).map((s) => (
                        <SmallRow key={s.id} story={s} />
                      ))}
                    </div>
                  </div>
                </section>
              ))}
            </div>
            <aside className="space-y-8">
              {side && (
                <section>
                  <BlockTitle
                    title={side.section.name}
                    href={`/${side.section.slug}`}
                  />
                  {isUnconfirmed(side.section.slug) && (
                    <p className="-mt-2 text-[11.5px] leading-relaxed text-muted">
                      Gists we’re still checking. Treat with caution — we’ll
                      update when confirmed.
                    </p>
                  )}
                  <ul className="mt-2">
                    {side.stories.slice(0, 4).map((s) => (
                      <CompactItem key={s.id} story={s} />
                    ))}
                  </ul>
                </section>
              )}
              {/* 300×600 under the Technology list; it stays in view while the sections scroll past */}
              <div className="tall-ad sticky top-20">
                <AdSlot
                  section="home"
                  placement="home-lower-mpu"
                  only="computers"
                />
              </div>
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
              after={
                <>
                  <span
                    aria-hidden
                    className="font-serif text-[22px] leading-none font-bold text-orange"
                  >
                    /
                  </span>
                  <Link
                    href="/sports/livescore"
                    className="inline-flex h-7 items-center gap-1.5 rounded-full border border-orange px-3 text-[12px] font-semibold text-orange transition-colors hover:bg-orange hover:text-white"
                  >
                    <span
                      aria-hidden
                      className="size-1.5 animate-pulse rounded-full bg-breaking"
                    />
                    Livescores
                  </Link>
                </>
              }
            />
            <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              <article className="group">
                <Link
                  href={storyHref(sports.stories[0])}
                  className="relative block overflow-hidden rounded-md"
                >
                  <Img
                    media={sports.stories[0].featuredImage}
                    size="hero"
                    className="aspect-[16/8] w-full transition duration-500 group-hover:scale-[1.02]"
                  />
                  <VideoMark story={sports.stories[0]} />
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
                {/* Scores have their own page (the Livescores link above): more sports stories here. */}
                <ul className="divide-y divide-white/10">
                  {sports.stories.slice(1, 6).map((s) => (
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

      <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
        <AdSlot
          section="home"
          placement="home-lower-banner"
          only="computers"
          className="mt-12"
        />
      </div>

      {/* Entertainment: the big story with four beside it, and up to three more at the side */}
      {entertainment && (
        <section className="mx-auto mt-12 max-w-[1240px] px-4 sm:px-5">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <BlockTitle
                title={entertainment.section.name}
                href={`/${entertainment.section.slug}`}
              />
              <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
                <SerifCard
                  story={entertainment.stories[0]}
                  big
                  excerpt={false}
                />
                <div className="space-y-5">
                  {entertainment.stories.slice(1, 5).map((s) => (
                    <SmallRow key={s.id} story={s} />
                  ))}
                </div>
              </div>
            </div>
            {entertainment.stories.length > 5 && (
              <aside className="lg:pt-[68px]">
                <ul>
                  {entertainment.stories.slice(5, 8).map((s) => (
                    <CompactItem key={s.id} story={s} />
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </section>
      )}

      {/* One story from each remaining section */}
      {bottom.length > 0 && (
        <section className="mx-auto mt-12 max-w-[1240px] px-4 sm:px-5">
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

/** Small pulsing red dot beside "Breaking Stories". */
function LiveDot() {
  return (
    <span aria-hidden className="relative ml-1 flex size-2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-breaking opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-breaking" />
    </span>
  );
}

/** Outlined orange button under a list ("See more breaking news", "Read more trending news"). */
function MoreButton({
  href,
  className = "",
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-orange px-4 text-[12.5px] font-semibold text-orange transition-colors hover:bg-orange hover:text-white ${className}`}
    >
      {children} <span aria-hidden>→</span>
    </Link>
  );
}

/** "Do you have a report?" box in the sidebar: opens an email to the newsroom. */
function ReportCard({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="group block rounded-md border border-dashed border-orange/50 bg-white p-5 text-center transition-colors hover:border-orange hover:bg-orange-soft"
    >
      <span className="block font-serif text-[18px] font-bold text-ink">
        Do you have a report?
      </span>
      <span className="mt-1 block text-[12.5px] leading-relaxed text-body">
        Seen something happening near you? Tell us and we’ll look into it.
      </span>
      <span className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md bg-orange px-4 text-[12.5px] font-semibold text-white group-hover:bg-orange-dark">
        Click to share it here <span aria-hidden>→</span>
      </span>
    </Link>
  );
}
