import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-display text-6xl font-extrabold text-orange">404</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold">We couldn’t find that page</h1>
      <p className="mt-3 text-body">The story may have been moved or unpublished.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="rounded-full bg-orange px-6 py-3 font-semibold text-white hover:bg-orange-dark">
          Back to the homepage
        </Link>
        <Link href="/search" className="rounded-full border border-line px-6 py-3 font-semibold hover:border-orange">
          Search stories
        </Link>
      </div>
    </div>
  )
}
