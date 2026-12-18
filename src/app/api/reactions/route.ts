import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'

/**
 * Story reactions (🔥 😂 😮 😡 🙏), forwarded to the admin's /api/public/reactions.
 * Each browser gets a random device id in an httpOnly cookie, so a reader has one reaction
 * per story and can change or remove it, without signing in.
 *
 *   GET  /api/reactions?story=<slug>          counts + this browser's reaction
 *   POST /api/reactions { story, reaction }   set / change; the same reaction again (or null) removes it
 */

const COOKIE = 'ip_device'
const MAX_AGE = 2 * 365 * 24 * 60 * 60
const CMS = () => (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')

async function deviceId(create: boolean) {
  const jar = await cookies()
  let id = jar.get(COOKIE)?.value
  if (id && !/^[A-Za-z0-9_-]{16,64}$/.test(id)) id = undefined
  if (!id && create) {
    id = randomBytes(18).toString('base64url')
    jar.set(COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE })
  }
  return id
}

const readerIP = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip') ??
  req.headers.get('cf-connecting-ip') ??
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
  ''

async function relay(url: string, init: RequestInit) {
  try {
    const res = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    return Response.json(await res.json().catch(() => ({})), { status: res.status, headers: { 'cache-control': 'private, no-store' } })
  } catch {
    return Response.json({ ok: false, message: 'Reactions are unavailable right now.' }, { status: 502 })
  }
}

export async function GET(req: Request) {
  const story = new URL(req.url).searchParams.get('story') ?? ''
  const device = await deviceId(false)
  return relay(`${CMS()}/api/public/reactions?story=${encodeURIComponent(story)}`, {
    headers: device ? { 'x-device-id': device } : {},
  })
}

export async function POST(req: Request) {
  const text = await req.text()
  if (text.length > 1000) return Response.json({ ok: false, message: 'Bad request' }, { status: 400 })
  const device = (await deviceId(true))!
  const ip = readerIP(req)
  return relay(`${CMS()}/api/public/reactions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-device-id': device,
      'user-agent': req.headers.get('user-agent') ?? '',
      ...(ip ? { 'x-reader-ip': ip } : {}),
    },
    body: text || '{}',
  })
}
