/**
 * Picks a live ad for a placement (forwarded to the admin's /api/ads/placement/:placement,
 * which counts the impression). Never cached: each page view gets its own pick.
 */
export async function GET(_req: Request, ctx: RouteContext<'/api/ad/[placement]'>) {
  const { placement } = await ctx.params
  if (!/^[a-z0-9-]{1,40}$/.test(placement)) return Response.json({ ad: null }, { status: 400 })
  const cms = (process.env.CMS_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  try {
    const res = await fetch(`${cms}/api/ads/placement/${placement}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    const data = await res.json()
    return Response.json(data, { headers: { 'cache-control': 'no-store' } })
  } catch {
    return Response.json({ ad: null }, { headers: { 'cache-control': 'no-store' } })
  }
}
