import { connection, NextResponse, type NextRequest } from 'next/server'

import { DEMO_BOARD, getScoreBoard } from '@/lib/liveScores'

/**
 * Every match today, by competition, for the /sports/livescore page. Its own address on purpose:
 * Netlify's cache ignores most of the query string, so a "?view=all" on the homepage route got the
 * homepage's answer back and the page crashed.
 */
export async function GET(req: NextRequest) {
  await connection()
  // Local design check only: ?demo=1 shows made-up scores. Never on the live site.
  if (process.env.NODE_ENV === 'development' && req.nextUrl.searchParams.get('demo') === '1') {
    return NextResponse.json(DEMO_BOARD, { headers: { 'cache-control': 'no-store' } })
  }
  const board = await getScoreBoard().catch(() => null)
  return NextResponse.json(board ?? { competitions: [], anyLive: false, off: board === null }, {
    headers: { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' },
  })
}
