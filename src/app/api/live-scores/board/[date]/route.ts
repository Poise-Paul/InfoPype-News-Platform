import { connection, NextResponse } from "next/server";

import { getScoreBoardOn } from "@/lib/liveScores";

/**
 * A past day's matches or tomorrow's fixtures, for the Livescore page's date picker: /api/live-scores/board/2026-12-20.
 * The date is in the path, not the query, because Netlify's cache ignores most of the query string.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ date: string }> },
) {
  await connection();
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    return NextResponse.json({ error: "Use a date like 2026-12-20" }, { status: 400 });
  const board = await getScoreBoardOn(date).catch(() => null);
  return NextResponse.json(
    board ?? { competitions: [], anyLive: false, off: board === null, day: date },
    {
      headers: {
        "cache-control": board?.pending === false && !board.ahead
          ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
          : "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
