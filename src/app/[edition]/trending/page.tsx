import type { Metadata } from 'next'
import { Suspense } from 'react'

import { PageSkeleton } from '@/components/PageSkeleton'
import { PageHeader, StoryGrid } from '@/components/StoryGrid'
import { getBreaking, getTrending } from '@/lib/cms'

export const metadata: Metadata = {
  title: 'Hot & Trending',
  description: 'The stories everyone is reading right now.',
  alternates: { canonical: '/trending' },
}

async function TrendingList({ params }: Pick<PageProps<'/[edition]/trending'>, 'params'>) {
  const { edition } = await params
  const [trending, breaking] = await Promise.all([getTrending(edition).catch(() => []), getBreaking(edition).catch(() => [])])
  const docs = trending.length ? trending : breaking
  return (
    <StoryGrid
      edition={edition}
      list={{ docs, page: 1, totalPages: 1, totalDocs: docs.length }}
      badge="#1 Trending"
      emptyText="Nothing trending yet. Check back soon."
    />
  )
}

/** Hot & Trending: the admin's trending feed (falls back to the newest stories until it is calculated). */
export default function TrendingPage({ params }: PageProps<'/[edition]/trending'>) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="🔥 Right now" title="Hot & Trending">
        <p className="mt-3 max-w-md text-sm text-white/70">The stories everyone is reading, updated through the day.</p>
      </PageHeader>
      <Suspense fallback={<PageSkeleton />}>
        <TrendingList params={params} />
      </Suspense>
    </div>
  )
}
