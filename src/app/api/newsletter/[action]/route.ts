/** Confirm or unsubscribe from the links in our emails, forwarded to the admin. */
export async function POST(req: Request, ctx: RouteContext<'/api/newsletter/[action]'>) {
  const { action } = await ctx.params
  if (action !== 'confirm' && action !== 'unsubscribe') return Response.json({ ok: false }, { status: 404 })
  const cms = (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  const { token } = (await req.json().catch(() => ({}))) as { token?: unknown }
  try {
    const res = await fetch(`${cms}/api/newsletter/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: String(token ?? '') }),
      signal: AbortSignal.timeout(10_000),
    })
    return Response.json(await res.json().catch(() => ({ ok: false })), { status: res.status })
  } catch {
    return Response.json({ ok: false }, { status: 502 })
  }
}
