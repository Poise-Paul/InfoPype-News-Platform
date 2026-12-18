import { NextResponse, type NextRequest } from 'next/server'

import { editionFromHost } from '@/lib/editions'

/**
 * Puts the country edition in front of every page path, based on the domain:
 * infopype.ng/news-and-politics → /ng/news-and-politics · infopype.com/ → /africa.
 * Readers never see the prefix: it is a rewrite, not a redirect.
 */
export function proxy(request: NextRequest) {
  const edition = editionFromHost(request.headers.get('x-forwarded-host') ?? request.headers.get('host'))
  const url = request.nextUrl.clone()
  url.pathname = `/${edition}${url.pathname === '/' ? '' : url.pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  // Pages only: not the API routes, Next's own files or anything with a file extension.
  matcher: ['/((?!api/|_next/|favicon\\.ico|.*\\.[a-z0-9]+$).*)'],
}
