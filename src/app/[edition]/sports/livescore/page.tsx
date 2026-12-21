import type { Metadata } from "next";
import Link from "next/link";

import { LiveScoreBoard } from "@/components/LiveScoreBoard";
import { PageHeader } from "@/components/StoryGrid";

export const metadata: Metadata = {
  title: "Live scores",
  description:
    "Today's football scores: NPFL, Premier League, La Liga, Champions League, AFCON and more.",
  alternates: { canonical: "/sports/livescore" },
};

/**
 * Today's football, every competition chosen in admin → Site settings → Live scores.
 * The page itself is cached; the scores load in the browser and refresh while it is open.
 */
export default function LiveScorePage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="⚽ Sports" title="Live scores">
        <p className="mt-3 max-w-md text-sm text-white/70">
          Today&apos;s matches in the competitions we follow. Scores update by
          themselves while a match is on.
        </p>
        <Link
          href="/sports"
          className="mt-6 inline-flex h-10 items-center rounded-full bg-white px-5 text-[13px] font-semibold text-ink hover:bg-orange hover:text-white"
        >
          ← Sports news
        </Link>
      </PageHeader>
      <LiveScoreBoard />
    </div>
  );
}
