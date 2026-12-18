/** Grey placeholder shown for a moment while a story or section loads. */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-24 rounded bg-cream" />
      <div className="mt-4 h-10 w-3/4 rounded bg-cream" />
      <div className="mt-3 h-10 w-1/2 rounded bg-cream" />
      <div className="mt-8 aspect-[16/9] w-full max-w-4xl rounded-xl bg-cream" />
    </div>
  )
}
