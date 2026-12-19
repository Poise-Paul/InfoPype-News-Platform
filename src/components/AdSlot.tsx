'use client'

import { useEffect, useRef, useState } from 'react'

type Ad = {
  id: number
  type: 'banner' | 'javascript' | 'text' | string
  image: { url: string; alt?: string | null; width?: number | null; height?: number | null } | null
  code: string | null
  headline: string | null
  body: string | null
  clickUrl: string | null
}

const SIZES: Record<string, string> = {
  'home-leaderboard': 'max-w-[728px] min-h-[90px]',
  'mobile-banner': 'max-w-[320px] min-h-[100px]',
  'home-under-lead': 'max-w-[560px] min-h-[150px]',
  'mobile-in-feed': 'max-w-[300px] min-h-[250px]',
  'home-mid': 'max-w-[970px] min-h-[90px]',
  'sidebar-mpu': 'max-w-[300px] min-h-[250px]',
  'home-lower-mpu': 'max-w-[300px] min-h-[250px]',
  'sidebar-half-page': 'max-w-[300px] min-h-[600px]',
  'article-inline': 'max-w-[320px] min-h-[100px]',
  'article-bottom': 'max-w-[728px] min-h-[250px]',
  'section-in-feed': 'max-w-[728px] min-h-[90px]',
  'text-link': '',
}

/** Screen sizes a placement is for: phones (under 768px), computers (768px+, tablets too) or wide (1024px+, where the sidebar shows). */
type Only = 'phones' | 'computers' | 'wide'
const MEDIA: Record<Only, string> = { phones: '(max-width: 767.98px)', computers: '(min-width: 768px)', wide: '(min-width: 1024px)' }
const SHOW: Record<Only, string> = { phones: 'md:hidden', computers: 'hidden md:block', wide: 'hidden lg:block' }

/**
 * An ad placement managed in the admin's Ad Manager. Fetched in the browser so every page view
 * gets its own pick (and impression count) while the page itself stays cached.
 * Shows nothing at all when no ad is live for the placement. With `only`, it isn't even fetched on other
 * screen sizes, so advertisers are never charged a view for an ad that was hidden.
 */
export function AdSlot({ placement, className = '', only }: { placement: string; className?: string; only?: Only }) {
  const [ad, setAd] = useState<Ad | null>(null)
  const codeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (only && !window.matchMedia(MEDIA[only]).matches) return
    let alive = true
    fetch(`/api/ad/${placement}`)
      .then((r) => r.json())
      .then((d: { ad: Ad | null }) => alive && setAd(d.ad))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [placement, only])

  // Third-party ad code (e.g. AdSense) has to run its <script> tags, which innerHTML alone won't do.
  useEffect(() => {
    const el = codeRef.current
    if (!el || !ad?.code) return
    el.innerHTML = ad.code
    el.querySelectorAll('script').forEach((old) => {
      const s = document.createElement('script')
      for (const a of Array.from(old.attributes)) s.setAttribute(a.name, a.value)
      s.text = old.text
      old.replaceWith(s)
    })
  }, [ad])

  if (!ad) return null
  if (only) className = `${SHOW[only]} ${className}`

  // Sponsored text link: one line in the story, as in the Figma ("SPONSORED  Move to the island… →").
  if (placement === 'text-link' && ad.headline && ad.clickUrl) {
    return (
      <a
        href={ad.clickUrl}
        target="_blank"
        rel="sponsored noopener"
        className={`flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-[13px] font-semibold text-ink hover:border-orange ${className}`}
      >
        <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-muted uppercase">Sponsored</span>
        <span className="min-w-0 flex-1 truncate">{ad.headline}</span>
        <span aria-hidden className="text-orange">→</span>
      </a>
    )
  }

  return (
    <aside aria-label="Advertisement" className={`mx-auto w-full ${SIZES[placement] ?? ''} ${className}`}>
      <p className="mb-1 text-center text-[9px] tracking-[0.14em] text-muted uppercase">Advertisement</p>
      {ad.code ? (
        <div ref={codeRef} />
      ) : ad.image && ad.clickUrl ? (
        <a href={ad.clickUrl} target="_blank" rel="sponsored noopener">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ad.image.url} alt={ad.image.alt ?? ad.headline ?? 'Advertisement'} className="mx-auto h-auto w-full rounded-md" />
        </a>
      ) : ad.headline && ad.clickUrl ? (
        <a href={ad.clickUrl} target="_blank" rel="sponsored noopener" className="block rounded-lg border border-line bg-white p-4 hover:border-orange">
          <span className="block font-semibold">{ad.headline}</span>
          {ad.body && <span className="mt-1 block text-sm text-body">{ad.body}</span>}
        </a>
      ) : null}
    </aside>
  )
}
