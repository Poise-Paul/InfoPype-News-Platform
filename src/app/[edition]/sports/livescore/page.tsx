import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdSlot } from "@/components/AdSlot";
import { LiveScoreBoard } from "@/components/LiveScoreBoard";
import { BlockTitle, GridCard } from "@/components/StoryCards";
import { PageHeader, StorySidebar } from "@/components/StoryGrid";
import { getSection, getSectionStories } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Live scores",
  description:
    "Today's football scores, tomorrow's fixtures and last month's results: NPFL, Premier League, La Liga, Champions League, AFCON and more.",
  alternates: { canonical: "/sports/livescore" },
};

/**
 * Today's football, every competition chosen in admin → Site settings → Live scores, then the
 * latest sports news. The page itself is cached; the scores load in the browser and refresh while
 * it is open. Adverts sit in the same order as on the category pages.
 */
export default function LiveScorePage({
  params,
}: PageProps<"/[edition]/sports/livescore">) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="⚽ Sports" title="Live scores">
        <p className="mt-3 max-w-md text-sm text-white/70">
          Today&apos;s matches in the competitions we follow, tomorrow&apos;s
          fixtures and results from the last month. Scores update by themselves
          while a match is on.
        </p>
        <Link
          href="/sports"
          className="mt-6 inline-flex h-10 items-center rounded-full bg-white px-5 text-[13px] font-semibold text-ink hover:bg-orange hover:text-white"
        >
          ← Sports news
        </Link>
      </PageHeader>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {/* 320×100 banner at the top on phones */}
          <AdSlot
            placement="mobile-top"
            section="sports"
            only="phones"
            className="mb-6"
          />
          <LiveScoreBoard />
          <AdSlot
            placement="section-in-feed"
            section="sports"
            className="mt-10"
          />
          <AdSlot
            placement="inner-banner"
            section="sports"
            only="computers"
            className="mt-10"
          />
          {/* Video ads (560×300) */}
          <AdSlot placement="inner-video" section="sports" className="mt-10" />
        </div>
        <Suspense fallback={<div />}>
          <Sidebar params={params} />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <SportsNews params={params} />
      </Suspense>
      <AdSlot
        placement="inner-long"
        section="sports"
        only="computers"
        className="mt-14"
      />
    </div>
  );
}

async function Sidebar({
  params,
}: Pick<PageProps<"/[edition]/sports/livescore">, "params">) {
  const { edition } = await params;
  return <StorySidebar edition={edition} section="sports" />;
}

/** The latest sports stories under the scores. */
async function SportsNews({
  params,
}: Pick<PageProps<"/[edition]/sports/livescore">, "params">) {
  const { edition } = await params;
  const section = await getSection("sports").catch(() => null);
  if (!section) return null;
  const stories =
    (await getSectionStories(edition, section.id, 1, 8).catch(() => null))
      ?.docs ?? [];
  if (!stories.length) return null;
  return (
    <section className="mt-14">
      <BlockTitle title="Latest sports news" href="/sports" />
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {stories.map((s) => (
          <GridCard key={s.id} story={s} />
        ))}
      </div>
    </section>
  );
}
