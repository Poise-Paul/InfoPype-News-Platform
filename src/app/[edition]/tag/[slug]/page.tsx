import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PageSkeleton } from '@/components/PageSkeleton'
import { PageHeader, StoryGrid } from '@/components/StoryGrid'
import { getTag, getTagStories } from '@/lib/cms'

export async function generateMetadata(props: PageProps<'/[edition]/tag/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params
  const t = await getTag(slug).catch(() => null)
  return t ? { title: `#${t.name}`, alternates: { canonical: `/tag/${t.slug}` } } : { title: 'Tag not found' }
}

async function TagPageContent(props: PageProps<'/[edition]/tag/[slug]'>) {
  const [{ edition, slug }, sp] = await Promise.all([props.params, props.searchParams])
  const tag = await getTag(slug).catch(() => null)
  if (!tag) notFound()
  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  const list = await getTagStories(edition, tag.id, page, 13)

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="Tag" title={`#${tag.name}`}>
        <p className="mt-3 text-sm text-white/70">
          {list.totalDocs} {list.totalDocs === 1 ? 'story' : 'stories'}
        </p>
      </PageHeader>
      <StoryGrid
        edition={edition}
        list={list}
        moreHref={(n) => (n === 1 ? `/tag/${tag.slug}` : `/tag/${tag.slug}?page=${n}`)}
        moreLabel="Load more stories"
        emptyText={`No stories tagged #${tag.name} yet.`}
      />
    </div>
  )
}

/** The address-specific part streams in behind a placeholder, so the page frame shows instantly. */
export default function TagPage(props: PageProps<'/[edition]/tag/[slug]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TagPageContent {...props} />
    </Suspense>
  )
}
