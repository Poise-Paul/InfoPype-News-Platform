'use client'

import { useSyncExternalStore } from 'react'

import { formatDate } from '@/lib/format'

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 60_000)
  return () => clearInterval(id)
}

function ago(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(iso)
}

/** "5 mins ago" — worked out in the browser, so cached pages stay accurate. */
export function TimeAgo({ iso }: { iso: string | null | undefined }) {
  const text = useSyncExternalStore(
    subscribe,
    () => (iso ? ago(iso) : ''),
    () => (iso ? formatDate(iso) : ''),
  )
  if (!iso) return null
  return <time dateTime={iso}>{text}</time>
}

/** Current year for the footer, worked out in the browser. */
export function CurrentYear() {
  return <>{useSyncExternalStore(() => () => {}, () => String(new Date().getFullYear()), () => '2026')}</>
}
