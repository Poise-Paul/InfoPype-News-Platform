'use client'

import { useState } from 'react'

import { LinkIcon, Share } from './icons'

const targets = (url: string, title: string) => {
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)
  return [
    { short: 'f', label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { short: 'X', label: 'Share on X', href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { short: 'WA', label: 'Share on WhatsApp', href: `https://wa.me/?text=${t}%20${u}` },
    { short: 'in', label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ]
}

function useCopy(url: string) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard blocked: nothing else to do.
    }
  }
  return { copied, copy }
}

const circle = 'grid size-9 place-items-center rounded-full border border-line bg-white text-[11px] font-bold hover:border-orange hover:text-orange'

/** Vertical rail beside the story on desktop (SHARE · f · X · WA · in · link). */
export function ShareRail({ url, title }: { url: string; title: string }) {
  const { copied, copy } = useCopy(url)
  return (
    <div className="flex flex-col items-center gap-2.5">
      <span className="kicker text-muted">Share</span>
      {targets(url, title).map((t) => (
        <a key={t.short} href={t.href} target="_blank" rel="noopener noreferrer" aria-label={t.label} className={circle}>
          {t.short}
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="Copy link" title={copied ? 'Copied!' : 'Copy link'} className="grid size-9 place-items-center rounded-full bg-ink text-white hover:bg-orange">
        <LinkIcon size={14} />
      </button>
      <span role="status" className="h-3 text-[10px] text-orange">
        {copied ? 'Copied' : ''}
      </span>
    </div>
  )
}

/** Horizontal row under the photo on phones. */
export function ShareRow({ url, title }: { url: string; title: string }) {
  const { copied, copy } = useCopy(url)
  return (
    <div className="flex items-center gap-2">
      <span className="kicker mr-1 text-muted">Share</span>
      {targets(url, title).map((t) => (
        <a key={t.short} href={t.href} target="_blank" rel="noopener noreferrer" aria-label={t.label} className={circle}>
          {t.short}
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="Copy link" className="grid size-9 place-items-center rounded-full bg-ink text-white">
        <LinkIcon size={14} />
      </button>
      {copied && (
        <span role="status" className="text-[11px] text-orange">
          Copied
        </span>
      )}
    </div>
  )
}

/** "Share" pill in the byline: opens the phone's share sheet, or copies the link on desktop. */
export function ShareButton({ url, title }: { url: string; title: string }) {
  const { copied, copy } = useCopy(url)
  const onClick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ url, title })
        return
      } catch {
        return
      }
    }
    await copy()
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-semibold hover:border-orange hover:text-orange"
    >
      <Share size={13} /> {copied ? 'Link copied' : 'Share'}
    </button>
  )
}
