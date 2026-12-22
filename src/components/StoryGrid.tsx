import Link from "next/link";

import { getBreaking, getTrending } from "@/lib/cms";
import type { Paged, StoryCard } from "@/lib/types";

import { AdSlot } from "./AdSlot";
import { ArrowDown } from "./icons";
import { MorningGistCard } from "./NewsletterCards";
import { GridCard, OverlayCard, TrendingCard } from "./StoryCards";

/** Shared body for section, tag, trending and search pages: lead photo, 3-column grid, sidebar. */
export async function StoryGrid({
  edition,
  list,
  badge,
  moreHref,
  moreLabel = "Load more gists",
  emptyText,
  section,
}: {
  edition: string;
  list: Paged<StoryCard>;
  badge?: string;
  moreHref?: (page: number) => string;
  moreLabel?: string;
  emptyText: string;
  /** The category slug on section pages, for adverts kept to some categories. */
  section?: string;
}) {
  const [lead, ...rest] = list.docs;

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        {/* 320×100 banner at the top on phones */}
        <AdSlot placement="mobile-top" section={section} only="phones" className="mb-6" />
        {!lead ? (
          <p className="rounded-xl border border-dashed border-line bg-white py-16 text-center text-body">
            {emptyText}
          </p>
        ) : (
          <>
            <OverlayCard story={lead} badge={badge} lead />
            <AdSlot
              placement="inner-banner"
              section={section}
              only="computers"
              className="mt-8"
            />
            {rest.length > 0 && (
              <div className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((s) => (
                  <GridCard key={s.id} story={s} />
                ))}
              </div>
            )}
            <AdSlot
              placement="section-in-feed"
              section={section}
              className="mt-10"
            />
            {/* Video ads (560×300) */}
            <AdSlot placement="inner-video" section={section} className="mt-10" />
            {moreHref && (list.page < list.totalPages || list.page > 1) && (
              <div className="mt-10 flex justify-center gap-3">
                {list.page > 1 && (
                  <Link
                    href={moreHref(list.page - 1)}
                    className="inline-flex h-10 items-center rounded-full border border-line bg-white px-5 text-[13px] font-semibold hover:border-orange"
                  >
                    ← Newer
                  </Link>
                )}
                {list.page < list.totalPages && (
                  <Link
                    href={moreHref(list.page + 1)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-white hover:bg-orange"
                  >
                    {moreLabel} <ArrowDown size={13} />
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <StorySidebar edition={edition} section={section} />
      {/* 970×90 at the bottom, across both columns */}
      <AdSlot
        placement="inner-long"
        section={section}
        only="computers"
        className="lg:col-span-2"
      />
    </div>
  );
}

/** Beside the stories (under them on phones): trending, the 300×250 advert, then the newsletter. */
export async function StorySidebar({
  edition,
  section,
}: {
  edition: string;
  section?: string;
}) {
  const [trending, breaking] = await Promise.all([
    getTrending(edition).catch(() => []),
    getBreaking(edition).catch(() => []),
  ]);
  const trendingNow = (trending.length ? trending : breaking).slice(0, 5);
  return (
    <aside className="space-y-6">
      <TrendingCard stories={trendingNow} />
      <AdSlot placement="sidebar-mpu" section={section} />
      <MorningGistCard />
    </aside>
  );
}

/** Plain header for tag, search and trending pages. */
export function PageHeader({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mt-6 rounded-[22px] bg-ink px-6 py-9 text-white sm:px-10 sm:py-12">
      <p className="kicker text-orange">{kicker}</p>
      <h1 className="mt-2 font-display text-[42px] leading-[0.95] font-extrabold tracking-[-0.045em] sm:text-[64px]">
        {title}
      </h1>
      {children}
    </header>
  );
}
