import type { Metadata } from 'next'
import Link from 'next/link'

import { ArrowRight, Flame } from '@/components/icons'
import { getNavigation } from '@/lib/cms'
import { sectionColor } from '@/lib/sectionColors'

export const metadata: Metadata = { title: 'All sections', alternates: { canonical: '/sections' } }

/** Every section as a coloured tile (the "Sections" tab on phones). */
export default async function SectionsPage() {
  const nav = await getNavigation().catch(() => ({ main: [], more: [] }))
  const all = [...nav.main, ...nav.more]
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <h1 className="mt-8 font-display text-[40px] leading-none font-extrabold tracking-[-0.04em] sm:text-[56px]">Sections</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <li>
          <Link href="/trending" className="flex h-24 items-center justify-between rounded-2xl bg-ink px-6 text-white hover:opacity-90">
            <span className="flex items-center gap-2 font-display text-[22px] font-extrabold tracking-[-0.03em]">
              <Flame size={20} className="text-orange" /> Hot &amp; Trending
            </span>
            <ArrowRight size={18} />
          </Link>
        </li>
        {all.map((s) => {
          const c = sectionColor(s.slug)
          return (
            <li key={s.id}>
              <Link
                href={`/${s.slug}`}
                className="flex h-24 items-center justify-between rounded-2xl px-6 hover:opacity-90"
                style={{ background: c.bg, color: c.fg }}
              >
                <span className="font-display text-[22px] font-extrabold tracking-[-0.03em]">{s.name}</span>
                <ArrowRight size={18} />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
