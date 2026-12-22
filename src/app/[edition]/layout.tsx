import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { AdPreviewBar } from '@/components/AdPreviewBar'
import { LocalEditionPrompt } from '@/components/LocalEditionPrompt'
import { MobileTabBar } from '@/components/MobileTabBar'
import { NavigationProgress } from '@/components/NavigationProgress'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getEditions, getLiveEditions } from '@/lib/cms'
import { HUB, editionOrigin, ogLocale } from '@/lib/editions'

/** After the name in the browser tab, Google and link previews (pages with their own title replace it). */
const TAGLINE = 'Africa’s Focused Online News & Information Platform. Visit us today.'
const DESCRIPTION =
  'InfoPype | Africa’s growing news platform. Get the latest news updates in the Globe, Politics, Business & Economy, Investment, Technology, Entertainment, Health & Wellness, Education, Sports, Career & Jobs, etc.'

/** Build every live country edition (and the Africa hub) ahead of time. */
export async function generateStaticParams() {
  const live = await getLiveEditions().catch(() => [])
  return [{ edition: HUB }, ...live.map((e) => ({ edition: e.code }))]
}

export async function generateMetadata({ params }: LayoutProps<'/[edition]'>): Promise<Metadata> {
  const { edition } = await params
  const editions = await getEditions().catch(() => [])
  const here = editions.find((e) => e.code === edition)
  const live = editions.filter((e) => e.active)
  return {
    metadataBase: new URL(editionOrigin(edition, here?.domain)),
    title: { default: `InfoPype${here ? ` ${here.name}` : ''} | ${TAGLINE}`, template: '%s | InfoPype' },
    // The site's description in Google and link previews (pages with their own replace it).
    description: DESCRIPTION,
    openGraph: { siteName: 'InfoPype', type: 'website', description: DESCRIPTION, locale: ogLocale(edition, here?.language) },
    twitter: { card: 'summary_large_image' },
    // Tell Google which domain is for which country (pages that set their own alternates replace this).
    alternates: {
      canonical: '/',
      languages: {
        ...Object.fromEntries(live.map((e) => [`${e.language}-${e.code.toUpperCase()}`, editionOrigin(e.code, e.domain)])),
        'x-default': editionOrigin(HUB),
      },
    },
  }
}

/** Sends visitors on a switched-off or unknown country's domain to infopype.com. */
async function EditionGuard({ edition }: { edition: Promise<string> }) {
  const code = await edition
  if (code === HUB) return null
  const editions = await getEditions().catch(() => null)
  // Only redirect when the list loaded: never bounce readers because the admin was unreachable.
  if (editions && !editions.some((e) => e.code === code && e.active)) redirect(editionOrigin(HUB))
  return null
}

/** Offers readers their own country's site when they are on another one (see LocalEditionPrompt). */
async function LocalPrompt({ edition }: { edition: Promise<string> }) {
  const [current, live] = await Promise.all([edition, getLiveEditions().catch(() => [])])
  if (!live.length) return null
  return (
    <LocalEditionPrompt
      current={current}
      editions={live.map((e) => ({ code: e.code, name: e.name, flag: e.flag, href: editionOrigin(e.code, e.domain) }))}
    />
  )
}

/**
 * Wraps every page of a country edition (or the Africa hub). A country that is switched off
 * in the admin, or that does not exist, sends visitors to infopype.com.
 */
export default function EditionLayout({ children, params }: LayoutProps<'/[edition]'>) {
  // Pass the edition down unresolved: the parts that need it wait inside their own <Suspense>,
  // so the page frame stays shared and moving between pages is instant.
  const edition = params.then((p) => p.edition)
  return (
    <>
      <NavigationProgress />
      <Suspense>
        <EditionGuard edition={edition} />
      </Suspense>
      <SiteHeader edition={edition} />
      <main className="flex-1">{children}</main>
      <SiteFooter edition={edition} />
      <MobileTabBar />
      {/* Reads the current path, so it waits in its own Suspense like the other per-page parts. */}
      <Suspense>
        <AdPreviewBar />
      </Suspense>
      <Suspense>
        <LocalPrompt edition={edition} />
      </Suspense>
    </>
  )
}
