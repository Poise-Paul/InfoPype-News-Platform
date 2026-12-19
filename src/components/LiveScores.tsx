'use client'

import { useEffect, useState } from 'react'

type Match = {
  id: number
  league: string
  home: string
  away: string
  homeGoals: number | null
  awayGoals: number | null
  state: 'live' | 'done' | 'upcoming'
  label: string
}
type Scores = { matches: Match[]; anyLive: boolean }

/**
 * The Live scores box in the homepage Sports block (Figma: "● LIVE SCORES").
 * Loads in the browser so the cached homepage stays fast; refreshes every minute while a match is live,
 * every 5 minutes otherwise, and not at all while the tab is hidden. Hidden when there are no matches.
 */
export function LiveScores({ className = '' }: { className?: string }) {
  const [scores, setScores] = useState<Scores | null>(null)

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const demo = process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).get('scores') === 'demo'
    const load = async () => {
      let next = 5 * 60_000
      if (!document.hidden) {
        try {
          const data: Scores = await fetch(`/api/live-scores${demo ? '?demo=1' : ''}`).then((r) => r.json())
          if (!alive) return
          setScores(data)
          if (data.anyLive) next = 60_000
        } catch {
          // keep what we have and try again later
        }
      }
      if (alive) timer = setTimeout(load, next)
    }
    load()
    const onShow = () => {
      if (!document.hidden) {
        clearTimeout(timer)
        load()
      }
    }
    document.addEventListener('visibilitychange', onShow)
    return () => {
      alive = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [])

  if (!scores?.matches.length) return null

  return (
    <section aria-label={scores.anyLive ? 'Live scores' : "Today's matches"} className={`rounded-[10px] bg-white/[0.06] px-5 pt-4 pb-1 ${className}`}>
      <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] uppercase">
        <span aria-hidden className={`size-2 rounded-full ${scores.anyLive ? 'animate-pulse bg-breaking' : 'bg-white/40'}`} />
        {scores.anyLive ? 'Live scores' : "Today's matches"}
      </h3>
      <ul className="mt-3">
        {scores.matches.map((m) => (
          <li
            key={m.id}
            title={m.league}
            className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_2.75rem] items-center gap-3 border-t border-white/10 py-3.5 text-[14px]"
          >
            <span className="truncate">{m.home}</span>
            <span className={`text-center font-bold tabular-nums ${m.state === 'upcoming' ? 'text-white/50' : 'text-orange'}`}>
              {m.state === 'upcoming' ? 'vs' : `${m.homeGoals ?? 0} – ${m.awayGoals ?? 0}`}
            </span>
            <span className="truncate text-right">{m.away}</span>
            <span className={`text-right text-[11px] ${m.state === 'live' ? 'font-semibold text-orange' : 'text-white/55'}`}>{m.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
