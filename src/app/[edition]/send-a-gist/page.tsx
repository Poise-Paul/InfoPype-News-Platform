import type { Metadata } from 'next'
import { Suspense } from 'react'

import { MessageForm } from '@/components/MessageForm'
import { PageHeader } from '@/components/StoryGrid'

export const metadata: Metadata = {
  title: 'Send a gist',
  description: 'Seen something happen? Send InfoPype your story tip, with photos. You can stay anonymous.',
  alternates: { canonical: '/send-a-gist' },
}

async function GistForm({ params }: Pick<PageProps<'/[edition]/send-a-gist'>, 'params'>) {
  const { edition } = await params
  return <MessageForm kind="gist" edition={edition} />
}

const TIPS = [
  ['Tell us what you saw', 'Who, what, where and when. The more detail, the faster we can check it.'],
  ['Add photos if you have them', 'Up to three. Only our editors see them.'],
  ['Stay anonymous if you like', 'Your details are optional, and we never publish your name if you ask us not to.'],
]

/** Send a gist: readers' story tips (with photos) for the editors, landing in the admin Inbox. */
export default function SendAGistPage({ params }: PageProps<'/[edition]/send-a-gist'>) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <PageHeader kicker="Your story, our newsroom" title="Send a gist">
        <p className="mt-3 max-w-lg text-sm text-white/70">
          Seen something happen in your area? Tell InfoPype. Our editors check every gist before anything is published.
        </p>
      </PageHeader>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="max-w-[720px]">
          <Suspense fallback={<div className="h-[640px]" />}>
            <GistForm params={params} />
          </Suspense>
        </div>
        <aside>
          <ol className="space-y-5 rounded-md border border-line bg-white p-5">
            {TIPS.map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-orange text-[13px] font-bold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[14px] font-semibold">{title}</span>
                  <span className="mt-0.5 block text-[13px] text-body">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  )
}
