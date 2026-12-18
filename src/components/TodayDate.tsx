'use client'

import { useSyncExternalStore } from 'react'

const format = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Africa/Lagos',
})

const subscribe = () => () => {}

/** Today's date in Lagos, worked out in the browser so cached pages never show a stale date. */
export function TodayDate() {
  const text = useSyncExternalStore(
    subscribe,
    () => format.format(new Date()),
    () => '\u00a0',
  )
  return <span>{text}</span>
}
