/**
 * Daily briefing sign-up from the site's forms, forwarded to the admin
 * (/api/newsletter/subscribe), which stores the address and sends the confirmation email.
 */
export async function POST(req: Request) {
  const cms = (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  let body: { email?: unknown; source?: unknown; website?: unknown } = {}
  try {
    body = await req.json()
  } catch {
    return Response.json({ ok: false, message: 'Please enter a valid email address.' }, { status: 400 })
  }
  try {
    const res = await fetch(`${cms}/api/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: body.email, source: body.source, website: body.website }),
      signal: AbortSignal.timeout(10_000),
    })
    const data = await res.json().catch(() => ({}))
    return Response.json(data, { status: res.status })
  } catch {
    return Response.json({ ok: false, message: 'Something went wrong. Please try again.' }, { status: 502 })
  }
}
