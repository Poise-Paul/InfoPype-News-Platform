import { timingSafeEqual } from 'node:crypto'

import { PREVIEW_COOKIE, previewStyle } from '@/lib/adPreview'

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/**
 * Turns ad preview mode on or off for this browser only, then goes back to the site.
 *   On:     /api/ad-preview?key=AD_PREVIEW_KEY            (GIF samples; add &style=js for the JavaScript ones)
 *   Switch: /api/ad-preview?style=js  or  ?style=gif      (once it is on)
 *   Off:    /api/ad-preview?style=off
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const style = url.searchParams.get('style') ?? 'gif'
  const next = url.searchParams.get('next') ?? '/'
  const back = new URL(/^\/(?!\/)/.test(next) ? next : '/', url)
  const headers = new Headers({ location: back.toString(), 'cache-control': 'no-store' })

  if (style === 'off') {
    headers.append('set-cookie', `${PREVIEW_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`)
    return new Response(null, { status: 303, headers })
  }
  if (style !== 'gif' && style !== 'js') return new Response('Unknown style', { status: 400 })

  // Switching style needs no key once preview is on; turning it on does.
  const alreadyOn = previewStyle(req.headers.get('cookie')) !== null
  const secret = process.env.AD_PREVIEW_KEY ?? ''
  const key = url.searchParams.get('key') ?? ''
  if (!alreadyOn && (!secret || !same(key, secret))) return new Response('Not found', { status: 404 })

  const secure = url.protocol === 'https:' ? '; Secure' : ''
  headers.append('set-cookie', `${PREVIEW_COOKIE}=${style}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax${secure}`)
  return new Response(null, { status: 303, headers })
}
