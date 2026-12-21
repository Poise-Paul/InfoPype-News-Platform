import Link from 'next/link'
import { Suspense } from 'react'

import { getEditions, getNavigation, getPageLinks, getSettings } from '@/lib/cms'
import { HUB } from '@/lib/editions'

import { EditionLinks } from './EditionSwitcher'
import { NewsletterForm } from './NewsletterForm'
import { SocialPills } from './Social'
import { CurrentYear } from './TimeAgo'

type FooterLink = { label: string; href: string }

function Links({ links }: { links: FooterLink[] }) {
  return (
    <ul className="mt-3 space-y-2 text-[13px] text-white/70">
      {links.map((l) => (
        <li key={l.href + l.label}>
          {l.href.startsWith('mailto:') ? (
            <a href={l.href} className="hover:text-white">
              {l.label}
            </a>
          ) : (
            <Link href={l.href} className="hover:text-white">
              {l.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

function Column({ title, links }: { title: string; links: FooterLink[] }) {
  if (!links.length) return null
  return (
    <div>
      <h2 className="kicker text-orange">{title}</h2>
      <Links links={links} />
    </div>
  )
}

/** `links` shared between `n` columns, the first ones taking any extra (16 in 3 → 6 · 5 · 5). */
function split(links: FooterLink[], n: number) {
  const base = Math.floor(links.length / n)
  const extra = links.length % n
  let start = 0
  return Array.from({ length: n }, (_, i) => {
    const size = base + (i < extra ? 1 : 0)
    const column = links.slice(start, start + size)
    start += size
    return column
  })
}

/** All the categories under one heading: three columns, or two on phones. */
function Categories({ links }: { links: FooterLink[] }) {
  if (!links.length) return null
  return (
    <div className="col-span-2 sm:col-span-3">
      <h2 className="kicker text-orange">InfoPype Categories</h2>
      <div className="grid grid-cols-2 gap-x-8 sm:hidden">
        {split(links, 2).map((c, i) => c.length > 0 && <Links key={i} links={c} />)}
      </div>
      <div className="hidden grid-cols-3 gap-x-8 sm:grid">
        {split(links, 3).map((c, i) => c.length > 0 && <Links key={i} links={c} />)}
      </div>
    </div>
  )
}

/** Dark footer: newsletter, link columns, socials and the giant orange wordmark (Figma footer). */
/** Newsletter sign-up, tagged with the country it came from. */
async function FooterNewsletter({ edition }: { edition: Promise<string> }) {
  const code = await edition
  return <NewsletterForm variant="dark" source={code === HUB ? 'footer' : `footer-${code}`} />
}

/** "Editions" row of country links. */
async function FooterEditions({ edition }: { edition: Promise<string> }) {
  const [current, editions] = await Promise.all([edition, getEditions().catch(() => [])])
  if (!editions.some((e) => e.active)) return null
  return (
    <div>
      <h2 className="kicker text-orange">Editions</h2>
      <EditionLinks current={current} editions={editions} className="mt-3 text-white/80" />
    </div>
  )
}

/** "🇳🇬 Nigeria edition · " in the bottom line. */
async function EditionName({ edition }: { edition: Promise<string> }) {
  const [current, editions] = await Promise.all([edition, getEditions().catch(() => [])])
  const here = editions.find((e) => e.code === current && e.active)
  return here ? `${here.flag ?? ''} ${here.name} edition · ` : null
}

export async function SiteFooter({ edition }: { edition: Promise<string> }) {
  const [nav, settings, pages] = await Promise.all([
    getNavigation().catch(() => ({ main: [], more: [] })),
    getSettings(),
    getPageLinks().catch(() => []),
  ])
  const all = [...nav.main, ...nav.more].map((s) => ({ label: s.name, href: `/${s.slug}` }))
  const categories = [{ label: 'Hot & Trending', href: '/trending' }, ...all]
  const mail = settings.contactEmail ? `mailto:${settings.contactEmail}` : null
  // Published pages from the admin (Content → Pages), in the column and order chosen there.
  const pageLinks = (col: 'infopype' | 'legal') =>
    pages.filter((p) => p.footer === col).map((p) => ({ label: p.title, href: `/info/${p.slug}` }))
  const [firstPage, ...morePages] = pageLinks('infopype')
  // Figma order: About us · Advertise · Careers · Send a gist · Contact
  const company = [
    ...(firstPage ? [firstPage] : []),
    ...(mail ? [{ label: 'Advertise', href: `${mail}?subject=Advertising` }] : []),
    ...morePages,
    ...(mail
      ? [
          { label: 'Send a gist', href: `${mail}?subject=I%20have%20a%20gist` },
          { label: 'Contact', href: mail },
        ]
      : []),
  ]
  const legal = pageLinks('legal')

  return (
    <footer id="newsletter" className="mt-16 overflow-hidden bg-ink text-white">
      <div className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-5">
        <div className="grid gap-10 lg:grid-cols-[380px_minmax(0,1fr)]">
          <div>
            <p className="font-display text-[30px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[34px]">
              Get the gist
              <br />
              before everyone else.
            </p>
            <div className="mt-6 max-w-[320px]">
              <Suspense fallback={<NewsletterForm variant="dark" source="footer" />}>
                <FooterNewsletter edition={edition} />
              </Suspense>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-5">
            <Categories links={categories} />
            <Column title="InfoPype" links={company} />
            <Column title="Legal" links={legal} />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SocialPills social={settings.social} />
          <Suspense>
            <FooterEditions edition={edition} />
          </Suspense>
        </div>
      </div>

      {/* Giant wordmark, cropped at the bottom like the Figma */}
      <div aria-hidden className="mx-auto mt-10 max-w-[1240px] overflow-hidden px-4 sm:px-5">
        <p className="-mb-[0.1em] font-display text-[21vw] leading-[0.85] font-extrabold tracking-[-0.06em] text-orange select-none lg:text-[200px]">
          InfoPype
        </p>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-4 text-[11px] text-white/50 sm:px-5">
          <span>
            © <CurrentYear /> {settings.siteName} Media Ltd. All rights reserved.
          </span>
          <span>
            <Suspense>
              <EditionName edition={edition} />
            </Suspense>
            Made with <span className="text-orange">♥</span> in Lagos
          </span>
        </div>
      </div>
    </footer>
  )
}
