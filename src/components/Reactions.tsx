'use client'

import { useEffect, useRef, useState } from 'react'

import { formatCount } from '@/lib/format'

/**
 * "How does this story make you feel?" with 🔥 😂 😮 😡 🙏, as in the Figma story page.
 * One reaction per reader per story: tap another to change it, tap yours again to remove it.
 * No sign-in; the site remembers the browser with a cookie.
 */

const REACTIONS = [
  { key: 'fire', emoji: '🔥', label: 'Fire' },
  { key: 'laugh', emoji: '😂', label: 'Funny' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
  { key: 'angry', emoji: '😡', label: 'Angry' },
  { key: 'pray', emoji: '🙏', label: 'Praying' },
] as const
type Key = (typeof REACTIONS)[number]['key']
type State = { counts: Record<Key, number>; mine: Key | null }

export function Reactions({ slug }: { slug: string }) {
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const ref = useRef<HTMLElement>(null)

  // Load once the row is close to the screen, so the story itself loads first.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        io.disconnect()
        fetch(`/api/reactions?story=${encodeURIComponent(slug)}`, { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: State | null) => d?.counts && setState({ counts: d.counts, mine: d.mine ?? null }))
          .catch(() => {})
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [slug])

  const choose = async (key: Key) => {
    if (!state || busy.current) return
    busy.current = true
    setError('')
    const before = state
    // Show it straight away, then settle on the server's numbers.
    const counts = { ...state.counts }
    if (state.mine) counts[state.mine] = Math.max(0, counts[state.mine] - 1)
    const mine = state.mine === key ? null : key
    if (mine) counts[mine] += 1
    setState({ counts, mine })
    try {
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ story: slug, reaction: mine }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.message ?? 'Something went wrong. Please try again.')
      setState({ counts: d.counts, mine: d.mine ?? null })
    } catch (e) {
      setState(before)
      setError((e as Error).message)
    } finally {
      busy.current = false
    }
  }

  return (
    <section ref={ref} aria-labelledby="reactions-title" className="mt-10 border-t border-line pt-7 font-sans">
      <h2 id="reactions-title" className="font-display text-xl font-extrabold tracking-[-0.025em]">
        How does this story make you feel?
      </h2>
      <div className="mt-4 flex flex-wrap gap-2.5" role="group" aria-label="Reactions">
        {REACTIONS.map((r) => {
          const on = state?.mine === r.key
          const n = state?.counts[r.key] ?? 0
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => choose(r.key)}
              disabled={!state}
              aria-pressed={on}
              aria-label={`${r.label}: ${n}${on ? ', your reaction' : ''}`}
              className={`flex min-w-[68px] items-center justify-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-bold transition disabled:opacity-60 ${
                on ? 'border-orange text-ink ring-1 ring-orange' : 'border-line text-ink hover:border-ink/30'
              }`}
            >
              <span aria-hidden className="text-base leading-none">
                {r.emoji}
              </span>
              <span>{state ? formatCount(n).toLowerCase() : '–'}</span>
            </button>
          )
        })}
      </div>
      {error && <p className="mt-2 text-xs text-breaking">{error}</p>}
    </section>
  )
}
