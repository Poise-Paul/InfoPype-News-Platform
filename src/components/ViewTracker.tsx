'use client'

import { useEffect } from 'react'

/** Counts one read per story per browser tab session (feeds Hot & Trending and the admin's Analytics). */
export function ViewTracker({ postId }: { postId: number }) {
  useEffect(() => {
    const key = `ip-viewed-${postId}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      // Private mode etc.: still count.
    }
    const body = JSON.stringify({ postId })
    if (!navigator.sendBeacon?.('/api/view', new Blob([body], { type: 'application/json' }))) {
      void fetch('/api/view', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true })
    }
  }, [postId])
  return null
}
