import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { RichText } from '@/components/RichText'
import { Bone, Lines } from '@/components/Skeletons'
import { getPage, getPageLinks } from '@/lib/cms'
import { formatDate } from '@/lib/format'

/** Fixed pages written in the admin under Content → Pages (About us, Careers, Privacy, Terms…). */
export async function generateMetadata(props: PageProps<'/[edition]/info/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params
  const page = await getPage(slug).catch(() => null)
  return page
    ? { title: page.title, description: page.intro ?? undefined, alternates: { canonical: `/info/${page.slug}` } }
    : { title: 'Page not found' }
}

async function InfoPageContent(props: PageProps<'/[edition]/info/[slug]'>) {
  const { slug } = await props.params
  const [page, links] = await Promise.all([getPage(slug).catch(() => null), getPageLinks().catch(() => [])])
  if (!page) notFound()
  const others = links.filter((l) => l.slug !== page.slug && l.footer !== 'none')

  return (
    <div className="mx-auto grid max-w-[1240px] gap-10 px-4 pt-6 pb-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:pt-10">
      <article className="min-w-0 max-w-[720px]">
        <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
          <Link href="/" className="hover:text-orange">
            Home
          </Link>{' '}
          / <span className="text-ink">{page.title}</span>
        </nav>
        <h1 className="mt-4 font-display text-[38px] leading-[0.98] font-extrabold tracking-[-0.04em] sm:text-[54px]">{page.title}</h1>
        {page.intro && <p className="mt-4 text-[17px] leading-relaxed text-body">{page.intro}</p>}
        <p className="mt-4 text-[12px] text-muted">Last updated {formatDate(page.updatedAt)}</p>
        <div className="mt-8 border-t border-line pt-8">
          <RichText content={page.content} />
        </div>
      </article>

      {others.length > 0 && (
        <aside className="lg:pt-12">
          <nav aria-label="More from InfoPype" className="rounded-md border border-line bg-white p-5 lg:sticky lg:top-24">
            <h2 className="kicker text-orange">More from InfoPype</h2>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              {others.map((l) => (
                <li key={l.slug}>
                  <Link href={`/info/${l.slug}`} className="hover:text-orange">
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      )}
    </div>
  )
}

function InfoPageSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5">
      <span className="sr-only">Loading…</span>
      <div className="max-w-[720px]">
        <Bone className="h-3 w-32" />
        <Bone className="mt-5 h-12 w-3/4" />
        <Lines count={2} className="mt-5" size="h-4" />
        <Lines count={8} className="mt-10" />
      </div>
    </div>
  )
}

export default function InfoPage(props: PageProps<'/[edition]/info/[slug]'>) {
  return (
    <Suspense fallback={<InfoPageSkeleton />}>
      <InfoPageContent {...props} />
    </Suspense>
  )
}
