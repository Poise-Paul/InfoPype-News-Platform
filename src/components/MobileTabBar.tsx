'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense } from 'react'

import { Flame, Home, Search, Sections } from './icons'

const TABS = [
  { href: '/', label: 'Home', Icon: Home },
  { href: '/sections', label: 'Sections', Icon: Sections },
  { href: '/trending', label: 'Trending', Icon: Flame },
  { href: '/search', label: 'Search', Icon: Search },
]

/** Bottom tab bar on phones (Figma mobile frames). The active tab streams in with the address. */
export function MobileTabBar() {
  return (
    <Suspense fallback={<Tabs pathname="" />}>
      <ActiveTabs />
    </Suspense>
  )
}

function ActiveTabs() {
  return <Tabs pathname={usePathname()} />
}

function Tabs({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${active ? 'text-orange' : 'text-muted'}`}
              >
                <Icon size={20} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
