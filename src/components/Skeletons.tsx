/**
 * Content loaders: grey shapes in the layout of each page, with a light sweep across them,
 * so readers see the page taking shape instead of a blank screen while stories load.
 * Each one mirrors the real page's grid so nothing jumps when the content arrives.
 */

type Props = { className?: string }

/** One grey shape. Give it a size and shape with classes (h-4 w-1/2, size-10 rounded-full …). */
export function Bone({ className = '', dark = false }: Props & { dark?: boolean }) {
  return <div aria-hidden className={`skeleton ${dark ? 'skeleton-dark' : ''} ${className}`} />
}

/** Lines of text; the last one is shorter, like the end of a paragraph. */
export function Lines({ count = 3, className = '', size = 'h-3' }: Props & { count?: number; size?: string }) {
  return (
    <div className={`space-y-2.5 ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} className={`${size} ${i === count - 1 && count > 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
    </div>
  )
}

/** Wraps a loader so screen readers hear "Loading" once rather than nothing. */
function Loading({ children, className = '' }: Props & { children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  )
}

/** Picture card: image, section label, two-line headline, byline. */
function CardBone({ ratio = 'aspect-[16/10]' }: { ratio?: string }) {
  return (
    <div>
      <Bone className={`${ratio} w-full rounded-md`} />
      <Bone className="mt-3 h-2.5 w-20" />
      <Bone className="mt-2.5 h-4 w-full" />
      <Bone className="mt-2 h-4 w-4/5" />
      <Bone className="mt-3 h-2.5 w-28" />
    </div>
  )
}

/** Small row: thumbnail on the left, headline lines on the right. */
function RowBone({ round = false }: { round?: boolean }) {
  return (
    <div className="flex gap-3">
      <Bone className={`shrink-0 ${round ? 'size-12 rounded-full' : 'h-14 w-20 rounded-md'}`} />
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <Bone className="h-3 w-full" />
        <Bone className="h-3 w-4/5" />
        <Bone className="h-2.5 w-16" />
      </div>
    </div>
  )
}

/** White sidebar card ("Trending now", "Most read"): title then rows. */
function SideCardBone({ rows = 5, round = false }: { rows?: number; round?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <Bone className="h-4 w-32" />
      <div className="mt-4 space-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <RowBone key={i} round={round} />
        ))}
      </div>
    </div>
  )
}

/** Body of section, tag, trending and search pages (mirrors StoryGrid). */
export function GridSkeleton() {
  return (
    <Loading className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <Bone className="aspect-[16/9] w-full rounded-2xl sm:aspect-[16/7]" />
        <div className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <CardBone key={i} />
          ))}
        </div>
      </div>
      <aside className="hidden space-y-6 lg:block">
        <SideCardBone round />
        <Bone className="h-[250px] w-full rounded-xl" />
      </aside>
    </Loading>
  )
}

/** Big header block of section and tag pages. */
function HeaderBone({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`mt-6 rounded-[22px] px-6 py-9 sm:px-10 sm:py-12 ${dark ? 'bg-ink' : 'bg-sand'}`}>
      <Bone dark={dark} className="h-2.5 w-28" />
      <Bone dark={dark} className="mt-5 h-12 w-2/3 max-w-md rounded-lg sm:h-16" />
      <Bone dark={dark} className="mt-5 h-3 w-full max-w-sm" />
      <Bone dark={dark} className="mt-2.5 h-3 w-1/2 max-w-xs" />
    </div>
  )
}

/** Section page (News & Politics …): coloured header, Latest / Most read tabs, story grid. */
export function SectionSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <HeaderBone />
      <div className="mt-6 flex gap-2">
        <Bone className="h-8 w-20 rounded-full" />
        <Bone className="h-8 w-24 rounded-full" />
      </div>
      <GridSkeleton />
    </div>
  )
}

/** Tag page (#Lagos …): dark header and story grid. */
export function TagSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <HeaderBone dark />
      <GridSkeleton />
    </div>
  )
}

/** Homepage: trending list · lead story · most read, then a row of cards. */
export function HomeSkeleton() {
  return (
    <Loading className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <section className="mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)_250px] xl:grid-cols-[270px_minmax(0,1fr)_270px]">
        <div className="order-2 space-y-5 lg:order-1">
          <Bone className="h-4 w-36" />
          {Array.from({ length: 5 }, (_, i) => (
            <RowBone key={i} />
          ))}
        </div>
        <div className="order-1 lg:order-2">
          <Bone className="aspect-[16/10] w-full rounded-md" />
          <Bone className="mt-4 h-2.5 w-24" />
          <Bone className="mt-3 h-7 w-full" />
          <Bone className="mt-2.5 h-7 w-3/4" />
          <Lines count={2} className="mt-4" />
          <div className="mt-4 flex items-center gap-2.5">
            <Bone className="size-7 rounded-full" />
            <Bone className="h-2.5 w-32" />
          </div>
        </div>
        <aside className="order-3">
          <SideCardBone rows={4} />
        </aside>
      </section>
      <section className="mt-14">
        <Bone className="h-5 w-44" />
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <CardBone key={i} />
          ))}
        </div>
      </section>
    </Loading>
  )
}

/** Story page: share rail · article (headline, byline, photo, paragraphs) · sidebar. */
export function StorySkeleton() {
  return (
    <Loading className="mx-auto max-w-[1240px] px-4 sm:px-5">
      <div className="grid gap-10 pt-6 lg:grid-cols-[48px_minmax(0,1fr)_300px] lg:pt-8 xl:grid-cols-[56px_minmax(0,1fr)_340px] xl:gap-12">
        <div className="hidden lg:block">
          <div className="space-y-3 pt-28">
            {Array.from({ length: 4 }, (_, i) => (
              <Bone key={i} className="size-9 rounded-full" />
            ))}
          </div>
        </div>
        <div className="min-w-0 max-w-[720px]">
          <Bone className="h-2.5 w-48" />
          <Bone className="mt-4 h-6 w-32 rounded-full" />
          <Bone className="mt-4 h-9 w-full rounded-lg sm:h-11" />
          <Bone className="mt-2.5 h-9 w-4/5 rounded-lg sm:h-11" />
          <Lines count={2} size="h-3.5" className="mt-5" />
          <div className="mt-6 flex items-center gap-3">
            <Bone className="size-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Bone className="h-3 w-36" />
              <Bone className="h-2.5 w-48" />
            </div>
          </div>
          <Bone className="mt-6 aspect-[16/11] w-full rounded-xl" />
          <Lines count={4} size="h-3.5" className="mt-8" />
          <Lines count={3} size="h-3.5" className="mt-6" />
        </div>
        <aside className="hidden space-y-6 lg:block">
          <SideCardBone round />
          <Bone className="h-[250px] w-full rounded-xl" />
        </aside>
      </div>
    </Loading>
  )
}

/** Comments while they load: a few "avatar + lines" rows. */
export function CommentsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Loading className="mt-5 space-y-6">
      <Bone className="h-12 w-full rounded-2xl" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3">
          <Bone className="size-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2.5 pt-1">
            <Bone className="h-3 w-40" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </Loading>
  )
}
