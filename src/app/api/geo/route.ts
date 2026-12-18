/**
 * Which country the reader is in, as a two-letter code ("gh"), or null when unknown.
 * Used only by the "read your local edition?" popup. Nothing is stored.
 *
 * The country comes from the hosting platform's headers (Netlify sends it on the live site;
 * Cloudflare and Vercel are read too in case hosting changes). On your own computer there is
 * no such header, so for testing ?test=gh pretends to be in Ghana (ignored on the live site).
 */
function countryFrom(headers: Headers): string | null {
  const nf = headers.get('x-nf-geo')
  if (nf) {
    for (const raw of [nf, Buffer.from(nf, 'base64').toString('utf8')]) {
      try {
        const code = (JSON.parse(raw) as { country?: { code?: string } }).country?.code
        if (code) return code
      } catch {
        // not this encoding; try the next one
      }
    }
  }
  return headers.get('x-country') ?? headers.get('cf-ipcountry') ?? headers.get('x-vercel-ip-country')
}

export async function GET(req: Request) {
  let code = countryFrom(req.headers)
  if (process.env.NODE_ENV !== 'production') code = new URL(req.url).searchParams.get('test') ?? code
  const country = code && /^[a-z]{2}$/i.test(code) ? code.toLowerCase() : null
  return Response.json({ country }, { headers: { 'cache-control': 'private, no-store' } })
}
