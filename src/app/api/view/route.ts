/**
 * Counts one read of a story. The story page calls this from the browser once per visit;
 * it is forwarded to the admin's /api/track/view (which skips bots and feeds Trending + Analytics).
 * Going through the site keeps the admin's address out of the browser.
 */
export async function POST(req: Request) {
  const cms = (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  let body: { postId?: unknown } = {}
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  const postId = Number(body.postId)
  if (!Number.isInteger(postId) || postId <= 0) return Response.json({ error: 'postId is required' }, { status: 400 })

  try {
    const res = await fetch(`${cms}/api/track/view`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': req.headers.get('user-agent') ?? '' },
      body: JSON.stringify({ postId }),
      signal: AbortSignal.timeout(4000),
    })
    return Response.json(await res.json().catch(() => ({})), { status: res.status })
  } catch {
    return Response.json({ ok: false }, { status: 502 })
  }
}
