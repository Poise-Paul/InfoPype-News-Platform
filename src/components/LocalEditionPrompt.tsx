'use client'

import { useEffect, useState } from 'react'

export type PromptEdition = { code: string; name: string; flag: string | null; href: string }

const KEY = 'infopype:edition-prompt'
const QUIET_DAYS = 30

/**
 * "Looks like you're in Ghana" popup. When a reader opens infopype.com (or another country's
 * site) from a country that has its own live edition, offer to take them there. It never
 * redirects on its own: readers abroad, and Google, keep seeing the page they asked for.
 * "Stay here" (or closing it) keeps it away for 30 days.
 */
export function LocalEditionPrompt({ current, editions }: { current: string; editions: PromptEdition[] }) {
  const [offer, setOffer] = useState<PromptEdition | null>(null)

  useEffect(() => {
    let quietUntil = 0
    try {
      quietUntil = Number(localStorage.getItem(KEY)) || 0
    } catch {
      // storage blocked: just ask
    }
    if (quietUntil > Date.now()) return
    const test = new URLSearchParams(location.search).get('geo') // local testing only
    const controller = new AbortController()
    fetch(`/api/geo${test ? `?test=${encodeURIComponent(test)}` : ''}`, { signal: controller.signal })
      .then((r) => r.json() as Promise<{ country: string | null }>)
      .then(({ country }) => {
        const match = editions.find((e) => e.code === country)
        if (match && match.code !== current) setOffer(match)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [current, editions])

  if (!offer) return null

  const stay = () => {
    try {
      localStorage.setItem(KEY, String(Date.now() + QUIET_DAYS * 86_400_000))
    } catch {
      // ignore
    }
    setOffer(null)
  }

  return (
    <div
      role="dialog"
      aria-labelledby="edition-prompt-title"
      className="fixed inset-x-3 bottom-20 z-50 rounded-2xl border border-line bg-white p-5 shadow-2xl md:inset-x-auto md:right-6 md:bottom-6 md:w-[360px]"
    >
      <button type="button" onClick={stay} aria-label="Close" className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-muted hover:bg-sand hover:text-ink">
        ✕
      </button>
      <p className="text-[30px] leading-none" aria-hidden>
        {offer.flag}
      </p>
      <p id="edition-prompt-title" className="mt-3 pr-6 font-display text-[19px] leading-tight font-extrabold tracking-[-0.02em]">
        Reading from {offer.name}?
      </p>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-body">
        InfoPype {offer.name} has the local stories, breaking news and gist from {offer.name}.
      </p>
      <div className="mt-4 flex gap-2">
        <a href={offer.href} className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-orange px-4 text-[13px] font-semibold text-white hover:bg-orange-dark">
          Go to InfoPype {offer.name}
        </a>
        <button type="button" onClick={stay} className="h-10 rounded-full border border-line px-4 text-[13px] font-semibold hover:border-ink">
          Stay here
        </button>
      </div>
    </div>
  )
}
