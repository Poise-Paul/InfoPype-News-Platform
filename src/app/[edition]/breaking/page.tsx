import type { Metadata } from "next";
import { Suspense } from "react";

import { GridSkeleton } from "@/components/Skeletons";
import { PageHeader, StoryGrid } from "@/components/StoryGrid";
import { getBreaking } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Breaking Stories",
  description: "The latest stories, as they are published.",
  alternates: { canonical: "/breaking" },
};

async function BreakingList({
  params,
}: Pick<PageProps<"/[edition]/breaking">, "params">) {
  const { edition } = await params;
  const docs = await getBreaking(edition).catch(() => []);
  return (
    <StoryGrid
      edition={edition}
      list={{ docs, page: 1, totalPages: 1, totalDocs: docs.length }}
      emptyText="No breaking stories yet. Check back soon."
    />
  );
}

/** Breaking Stories: the admin's breaking feed (newest stories, pinned ones first). */
export default function BreakingPage({
  params,
}: PageProps<"/[edition]/breaking">) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="Just in" title="Breaking Stories">
        <p className="mt-3 max-w-md text-sm text-white/70">
          The newest stories, the moment they are published.
        </p>
      </PageHeader>
      <Suspense fallback={<GridSkeleton />}>
        <BreakingList params={params} />
      </Suspense>
    </div>
  );
}
