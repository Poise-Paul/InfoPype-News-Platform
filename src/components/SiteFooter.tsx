import Link from 'next/link'
import { Suspense } from 'react'

import { getEditions, getNavigation, getSettings } from '@/lib/cms'
import { HUB } from '@/lib/editions'

import { EditionLinks } from './EditionSwitcher'
import { NewsletterForm } from './NewsletterForm'
import { SocialPills } from './Social'
import { CurrentYear } from './TimeAgo'

function Column({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  if (!links.length) return null
  return (
    <div>
      <h2 className="kicker text-orange">{title}</h2>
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
  const [nav, settings] = await Promise.all([getNavigation().catch(() => ({ main: [], more: [] })), getSettings()])
  const all = [...nav.main, ...nav.more].map((s) => ({ label: s.name, href: `/${s.slug}` }))
  const sections = [{ label: 'Hot & Trending', href: '/trending' }, ...all.slice(0, 4)]
  const more = all.slice(4)
  const mail = settings.contactEmail ? `mailto:${settings.contactEmail}` : null
  const company = mail
    ? [
        { label: 'Advertise', href: `${mail}?subject=Advertising` },
        { label: 'Send a gist', href: `${mail}?subject=I%20have%20a%20gist` },
        { label: 'Contact', href: mail },
      ]
    : []

  return (
    <footer id="newsletter" className="mt-16 overflow-hidden bg-ink text-white">
      <div className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-5">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_2fr]">
          <div>
            <p className="font-display text-[30px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[34px]">
              Get the gist
              <br />
              before everyone else.
            </p>
            <div className="mt-6 max-w-sm">
              <Suspense fallback={<NewsletterForm variant="dark" source="footer" />}>
                <FooterNewsletter edition={edition} />
              </Suspense>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            <Column title="Sections" links={sections} />
            <Column title="More" links={more} />
            <Column title="InfoPype" links={company} />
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
