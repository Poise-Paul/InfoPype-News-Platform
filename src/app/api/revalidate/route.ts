import { revalidatePath, revalidateTag } from 'next/cache'
import { timingSafeEqual } from 'node:crypto'

/**
 * Called by the InfoPype admin whenever content changes (see the admin's src/hooks/revalidate.ts):
 *   POST /api/revalidate   header x-revalidate-secret: <REVALIDATE_SECRET>
 *   body { "tags": ["posts", "post:my-story"], "paths": ["/"] }
 * Tagged data is expired immediately, so the very next visit shows the change (news can't wait).
 */
export async function POST(req: Request) {
  const expected = process.env.REVALIDATE_SECRET ?? ''
  const given = req.headers.get('x-revalidate-secret') ?? ''
  const ok =
    expected.length > 0 && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  if (!ok) return Response.json({ error: 'Not allowed' }, { status: 401 })

  let body: { tags?: unknown; paths?: unknown } = {}
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Send JSON: { tags: string[], paths?: string[] }' }, { status: 400 })
  }

  const tags = (Array.isArray(body.tags) ? body.tags : []).filter(
    (t): t is string => typeof t === 'string' && t.length > 0 && t.length <= 256,
  )
  const paths = (Array.isArray(body.paths) ? body.paths : []).filter(
    (p): p is string => typeof p === 'string' && p.startsWith('/'),
  )

  for (const tag of tags) revalidateTag(tag, { expire: 0 })
  for (const path of paths) revalidatePath(path)

  return Response.json({ revalidated: true, tags, paths, now: Date.now() })
}
