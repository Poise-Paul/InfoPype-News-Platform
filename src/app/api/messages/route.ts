/**
 * Contact page messages and Send a gist tips, forwarded to the admin's /api/public/messages,
 * which saves them in the admin Inbox. Photos arrive already shrunk by the browser.
 */
const MAX_BODY = 5_500_000 // Netlify refuses request bodies over 6 MB

const readerIP = (req: Request) =>
  req.headers.get('x-nf-client-connection-ip') ??
  req.headers.get('cf-connecting-ip') ??
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
  ''

export async function POST(req: Request) {
  const cms = (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  const text = await req.text()
  if (text.length > MAX_BODY)
    return Response.json({ ok: false, message: 'Your photos are too large. Please send smaller ones.' }, { status: 413 })
  try {
    const res = await fetch(`${cms}/api/public/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-reader-ip': readerIP(req) },
      body: text,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
    const data = await res.json().catch(() => ({}))
    return Response.json(data, { status: res.status, headers: { 'cache-control': 'private, no-store' } })
  } catch {
    return Response.json({ ok: false, message: 'Something went wrong. Please try again.' }, { status: 502 })
  }
}
