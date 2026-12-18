import type { Metadata } from 'next'
import { Suspense } from 'react'

import { NewsletterAction } from '@/components/NewsletterAction'

export const metadata: Metadata = { title: 'Confirm your subscription', robots: { index: false, follow: false } }

async function Action({ searchParams }: { searchParams: PageProps<'/[edition]/newsletter/confirm'>['searchParams'] }) {
  const token = String((await searchParams).token ?? '').slice(0, 100)
  return <NewsletterAction action="confirm" token={token} />
}

/** Opened from the link in a Daily Pype email. */
export default function Page(props: PageProps<'/[edition]/newsletter/confirm'>) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:py-28">
      <p className="kicker text-orange">The Daily Pype</p>
      <div className="mt-3">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Action searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
