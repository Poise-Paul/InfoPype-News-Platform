import type { Metadata } from 'next'
import { Suspense } from 'react'

import { Search } from '@/components/icons'
import { GridSkeleton } from '@/components/Skeletons'
import { PageHeader, StoryGrid } from '@/components/StoryGrid'
import { searchStories } from '@/lib/cms'

export const metadata: Metadata = { title: 'Search', robots: { index: false } }

async function Results({ params, searchParams }: PageProps<'/[edition]/search'>) {
  const [{ edition }, sp] = await Promise.all([params, searchParams])
  const q = String(sp.q ?? '').trim().slice(0, 100)
  const page = Math.max(1, Number.parseInt(String(sp.page ?? '1'), 10) || 1)
  if (!q) return <p className="py-10 text-body">Type a word or name to find stories.</p>

  const list = await searchStories(edition, q, page).catch(() => null)
  if (!list) return <p className="py-10 text-body">Search is unavailable right now. Please try again shortly.</p>

  return (
    <>
      <p className="mt-6 text-sm text-body">
        {list.totalDocs} {list.totalDocs === 1 ? 'result' : 'results'} for <strong className="text-ink">“{q}”</strong>
      </p>
      <StoryGrid
        edition={edition}
        list={list}
        moreHref={(n) => `/search?q=${encodeURIComponent(q)}&page=${n}`}
        moreLabel="More results"
        emptyText="No stories match. Try a different word."
      />
    </>
  )
}

async function SearchBox({ searchParams }: { searchParams: PageProps<'/[edition]/search'>['searchParams'] }) {
  const q = String((await searchParams).q ?? '')
  return <Field defaultValue={q} />
}

function Field({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <input
      id="q"
      name="q"
      type="search"
      defaultValue={defaultValue}
      placeholder="Search news, gists, people…"
      className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[15px] text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-orange"
    />
  )
}

export default function SearchPage(props: PageProps<'/[edition]/search'>) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="Search" title="Find a story">
        <form action="/search" role="search" className="mt-6 flex max-w-2xl gap-2">
          <label className="sr-only" htmlFor="q">
            Search stories
          </label>
          <Suspense fallback={<Field />}>
            <SearchBox searchParams={props.searchParams} />
          </Suspense>
          <button type="submit" aria-label="Search" className="grid size-12 shrink-0 place-items-center rounded-full bg-orange text-white hover:bg-orange-dark">
            <Search size={18} />
          </button>
        </form>
      </PageHeader>
      <Suspense fallback={<GridSkeleton />}>
        <Results {...props} />
      </Suspense>
    </div>
  )
}
