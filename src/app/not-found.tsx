import Link from 'next/link'

/** Last-resort 404 for addresses outside any edition (most 404s use app/[edition]/not-found.tsx). */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl flex-1 px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-extrabold">Page not found</h1>
      <p className="mt-3 text-body">That page doesn’t exist or has moved.</p>
      <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-md bg-orange px-5 text-sm font-semibold text-white">
        Go to the homepage
      </Link>
    </main>
  )
}
