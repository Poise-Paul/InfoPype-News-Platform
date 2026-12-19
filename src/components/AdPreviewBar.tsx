'use client'

import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'

const read = () => document.cookie.match(/(?:^|;\s*)ip_ad_preview=(gif|js)/)?.[1] ?? null
const subscribe = () => () => {}

/** A small floating bar, only while ad preview mode is on in this browser (see /api/ad-preview). */
export function AdPreviewBar() {
  const style = useSyncExternalStore(subscribe, read, () => null)
  const path = usePathname()
  if (!style) return null
  const go = (s: string) => `/api/ad-preview?style=${s}&next=${encodeURIComponent(path)}`
  const pill = (on: boolean) =>
    `rounded-full px-3 py-1.5 font-semibold ${on ? 'bg-white text-ink' : 'text-white/80 hover:text-white'}`
  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-ink py-1.5 pr-1.5 pl-4 text-[12.5px] text-white shadow-lg md:bottom-5"
    >
      <span className="hidden whitespace-nowrap sm:inline">
        <b className="text-orange">Ad preview</b> · sample ads, only you see them
      </span>
      <b className="text-orange sm:hidden">Ad preview</b>
      <span className="flex rounded-full bg-white/10 p-0.5">
        {/* Plain links on purpose: the page has to reload to fetch the other ads. */}
        <a href={go('gif')} className={pill(style === 'gif')}>
          GIF
        </a>
        <a href={go('js')} className={pill(style === 'js')}>
          JavaScript
        </a>
      </span>
      <a href={go('off')} className="rounded-full px-3 py-1.5 font-semibold text-white/80 hover:bg-white/10 hover:text-white">
        Turn off
      </a>
    </div>
  )
}
