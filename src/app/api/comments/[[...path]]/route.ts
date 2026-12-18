import { cookies } from 'next/headers'

/**
 * Reader comments, forwarded to the admin's /api/public/comments/*.
 * The reader's sign-in token lives in an httpOnly cookie on this site, so page scripts never
 * see it; it is passed to the admin as "Authorization: Bearer". Going through the site also
 * keeps the admin's address out of the browser.
 *
 *   GET    /api/comments?story=<slug>&sort=new|top&page=1&limit=20   list
 *   GET    /api/comments/me                                          who is signed in
 *   POST   /api/comments                 { story, body, parent? }    post a comment
 *   POST   /api/comments/login/start     { name, email }             email a code
 *   POST   /api/comments/login/verify    { name, email, code }       sign in (sets the cookie)
 *   POST   /api/comments/<id>/like                                   like / unlike
 *   POST   /api/comments/<id>/report                                 report
 *   DELETE /api/comments/session                                     sign out
 */

const COOKIE = 'ip_reader'
const MAX_AGE = 180 * 24 * 60 * 60
const CMS = () => (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')

type Ctx = { params: Promise<{ path?: string[] }> }

const ROUTES: { method: string; re: RegExp }[] = [
  { method: 'GET', re: /^$/ },
  { method: 'GET', re: /^me$/ },
  { method: 'POST', re: /^$/ },
  { method: 'POST', re: /^login\/(start|verify)$/ },
  { method: 'POST', re: /^\d{1,12}\/(like|report)$/ },
]

function readerIP(req: Request) {
  return (
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    ''
  )
}

async function forward(req: Request, ctx: Ctx) {
  const path = ((await ctx.params).path ?? []).join('/')
  if (!ROUTES.some((r) => r.method === req.method && r.re.test(path))) {
    return Response.json({ ok: false, message: 'Not found' }, { status: 404 })
  }

  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  const headers: Record<string, string> = { accept: 'application/json' }
  if (token) headers.authorization = `Bearer ${token}`
  const ip = readerIP(req)
  if (ip) headers['x-reader-ip'] = ip

  let body: string | undefined
  if (req.method === 'POST') {
    const text = await req.text()
    if (text.length > 8000) return Response.json({ ok: false, message: 'That’s too long.' }, { status: 413 })
    body = text || '{}'
    headers['content-type'] = 'application/json'
  }

  const query = req.method === 'GET' ? new URL(req.url).search : ''
  let res: Response
  try {
    res = await fetch(`${CMS()}/api/public/comments${path ? `/${path}` : ''}${query}`, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    return Response.json({ ok: false, message: 'Comments are unavailable right now. Please try again.' }, { status: 502 })
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>

  // Signed in: keep the token in the cookie, never in the page.
  if (path === 'login/verify' && res.ok && typeof data.token === 'string') {
    jar.set(COOKIE, data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: MAX_AGE,
    })
    delete data.token
  }
  // The admin no longer accepts the token (expired, or the reader was banned): forget it.
  if (token && (res.status === 401 || (req.method === 'GET' && res.ok && (data.me === null || data.reader === null)))) {
    jar.delete(COOKIE)
  }

  return Response.json(data, { status: res.status, headers: { 'cache-control': 'private, no-store' } })
}

export const GET = forward
export const POST = forward

export async function DELETE(_req: Request, ctx: Ctx) {
  const path = ((await ctx.params).path ?? []).join('/')
  if (path !== 'session') return Response.json({ ok: false, message: 'Not found' }, { status: 404 })
  ;(await cookies()).delete(COOKIE)
  return Response.json({ ok: true })
}
