import { connection, NextResponse, type NextRequest } from 'next/server'

import { DEMO_SCORES, getLiveScores } from '@/lib/liveScores'

/**
 * Scores for the homepage Live scores box (the /sports/livescore page polls ./board instead). The answer
 * comes from the admin's saved copy, so polling never adds Highlightly requests.
 */
export async function GET(req: NextRequest) {
  // Answered per request (the scores themselves are cached in lib/liveScores): without this, the
  // production build treats the route as a static page and fails once scores are switched on.
  await connection()
  // Local design check only: ?demo=1 shows made-up scores. Never on the live site.
  if (process.env.NODE_ENV === 'development' && req.nextUrl.searchParams.get('demo') === '1') {
    return NextResponse.json(DEMO_SCORES, { headers: { 'cache-control': 'no-store' } })
  }
  const scores = await getLiveScores().catch(() => null)
  return NextResponse.json(scores ?? { matches: [], anyLive: false }, {
    headers: { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' },
  })
}
