import { connection, NextResponse, type NextRequest } from 'next/server'

import { DEMO_BOARD, DEMO_SCORES, getLiveScores, getScoreBoard } from '@/lib/liveScores'

/**
 * Scores for the homepage Live scores box, or with ?view=all for the /sports/livescore page. Both poll
 * this; the answer comes from the admin's saved copy, so polling never adds Highlightly requests.
 */
export async function GET(req: NextRequest) {
  // Answered per request (the scores themselves are cached in lib/liveScores): without this, the
  // production build treats the route as a static page and fails once scores are switched on.
  await connection()
  const all = req.nextUrl.searchParams.get('view') === 'all'
  // Local design check only: ?scores=demo on the page shows made-up scores. Never on the live site.
  if (process.env.NODE_ENV === 'development' && req.nextUrl.searchParams.get('demo') === '1') {
    return NextResponse.json(all ? DEMO_BOARD : DEMO_SCORES, { headers: { 'cache-control': 'no-store' } })
  }
  const headers = { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' }
  if (all) {
    const board = await getScoreBoard().catch(() => null)
    return NextResponse.json(board ?? { competitions: [], anyLive: false, off: board === null }, { headers })
  }
  const scores = await getLiveScores().catch(() => null)
  return NextResponse.json(scores ?? { matches: [], anyLive: false }, { headers })
}
