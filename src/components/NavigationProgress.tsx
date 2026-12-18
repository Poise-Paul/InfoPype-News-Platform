'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'

/**
 * Thin orange bar across the top of the screen from the moment a reader taps a link until the
 * next page appears, so a tap never feels ignored (even before the page's loader arrives).
 */
function Bar() {
  const pathname = usePathname()
  const search = useSearchParams()
  const here = `${pathname}?${search}`
  // The address the reader was on when they tapped a link. The bar shows until the address changes.
  const [from, setFrom] = useState<string | null>(null)
  const giveUp = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a')
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return
      const to = new URL(a.href, location.href)
      if (to.origin !== location.origin) return
      if (to.pathname === location.pathname && to.search === location.search) return // same page or #anchor
      setFrom(`${location.pathname}?${new URLSearchParams(location.search)}`)
      // Never leave the bar stuck if a page fails to load.
      clearTimeout(giveUp.current)
      giveUp.current = setTimeout(() => setFrom(null), 15_000)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      clearTimeout(giveUp.current)
    }
  }, [])

  if (from === null || from !== here) return null
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div className="h-full animate-[nav-progress_8s_cubic-bezier(0.1,0.6,0.3,1)_forwards] bg-orange shadow-[0_0_8px_rgba(242,106,27,0.6)]" />
    </div>
  )
}

export function NavigationProgress() {
  return (
    <Suspense>
      <Bar />
    </Suspense>
  )
}
