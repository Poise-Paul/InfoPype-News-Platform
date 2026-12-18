/**
 * Country editions. One site serves every domain: infopype.ng shows the Nigeria edition,
 * infopype.co.za South Africa, and so on; infopype.com is the Africa-wide hub.
 *
 * src/proxy.ts reads the domain a visitor typed and quietly puts the edition in front of the
 * path (infopype.ng/news → /ng/news), so every page gets it as the [edition] route segment.
 * This file has no server-only code: the proxy imports it too.
 */

/** Route segment for infopype.com, the Africa-wide hub. */
export const HUB = 'africa'

/** The edition for a request's Host header. Local testing: ng.localhost:3001 → Nigeria. */
export function editionFromHost(rawHost: string | null | undefined): string {
  const host = (rawHost ?? '').toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '')
  if (host.endsWith('.localhost')) {
    const first = host.split('.')[0]
    return /^[a-z]{2}$/.test(first) ? first : HUB
  }
  // infopype.ng → ng · infopype.co.za → za · infopype.com.gh → gh · infopype.com / *.netlify.app → hub
  const last = host.split('.').pop() ?? ''
  return /^[a-z]{2}$/.test(last) ? last : HUB
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001').replace(/\/$/, '')

/**
 * Public address of an edition. The hub is NEXT_PUBLIC_SITE_URL (infopype.com). Countries use
 * the domain saved in the admin; when testing on localhost they use <code>.localhost instead.
 */
export function editionOrigin(code: string, domain?: string | null): string {
  if (code === HUB) return SITE
  const site = new URL(SITE)
  if (site.hostname === 'localhost' || site.hostname === '127.0.0.1') {
    return `${site.protocol}//${code}.localhost${site.port ? `:${site.port}` : ''}`
  }
  return domain ? `https://${domain}` : SITE
}

/** Open Graph locale for an edition ("en_NG"); the hub uses English. */
export const ogLocale = (code: string, language = 'en') =>
  code === HUB ? 'en' : `${language}_${code.toUpperCase()}`
