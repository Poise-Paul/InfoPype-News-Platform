import Link from "next/link";

import { formatCount } from "@/lib/format";
import { storyHref } from "@/lib/links";
import { isUnconfirmed, sectionColor } from "@/lib/sectionColors";
import type { Media, SectionRef, Story, StoryCard } from "@/lib/types";

import { ArrowRight, Flame, Play, Warning } from "./icons";
import { StoryVideo } from "./StoryVideo";
import { TimeAgo } from "./TimeAgo";

// ---------- Building blocks ----------

export function Img({
  media,
  size,
  className = "",
}: {
  media: Media | null;
  size: "thumbnail" | "card" | "hero";
  className?: string;
}) {
  const src = media?.sizes[size] || media?.sizes.card || media?.url;
  if (!src)
    return (
      <div
        className={`${className} bg-gradient-to-br from-orange-soft to-sand`}
        aria-hidden
      />
    );
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={media?.alt ?? ""}
      className={`${className} object-cover`}
      loading="lazy"
    />
  );
}

/** ▶ in the corner of a card's photo when the story has a main video. The photo's box must be `relative`. */
export function VideoMark({
  story,
  className = "bottom-2.5 left-2.5",
}: {
  story: StoryCard;
  className?: string;
}) {
  if (!story.hasVideo) return null;
  return (
    <span
      className={`absolute grid size-8 place-items-center rounded-full bg-black/70 text-white ${className}`}
    >
      <Play size={13} className="translate-x-px" />
      <span className="sr-only">Video</span>
    </span>
  );
}

/** Small "Featured" tag for stories marked Featured in the admin. */
export function FeaturedTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-[18px] items-center rounded-full bg-ink px-2 text-[9.5px] font-bold tracking-[0.08em] text-white uppercase ${className}`}
    >
      Featured
    </span>
  );
}

/** Orange uppercase label (homepage style). Un-Confirmed stories get the ⚠ UNVERIFIED tag. */
export function Kicker({
  story,
  className = "",
}: {
  story: StoryCard;
  className?: string;
}) {
  if (isUnconfirmed(story.category?.slug)) {
    return (
      <span
        className={`kicker inline-flex items-center gap-1 text-orange ${className}`}
      >
        <Warning size={10} /> Unverified
      </span>
    );
  }
  if (!story.category)
    return story.featured ? <FeaturedTag className={className} /> : null;
  if (story.featured)
    return (
      <span className={`flex items-center gap-2 ${className}`}>
        <span className="kicker text-orange">{story.category.name}</span>
        <FeaturedTag />
      </span>
    );
  return (
    <span className={`kicker block text-orange ${className}`}>
      {story.category.name}
    </span>
  );
}

/** Coloured section pill (story and section pages). */
export function Pill({
  section,
  extra,
  className = "",
}: {
  section: SectionRef | null;
  extra?: string;
  className?: string;
}) {
  if (!section) return null;
  const c = sectionColor(section.slug);
  return (
    <span
      className={`inline-block rounded-full px-2 py-[3px] text-[9.5px] leading-none font-bold tracking-[0.08em] uppercase ${className}`}
      style={{ background: c.bg, color: c.fg }}
    >
      {section.name}
      {extra ? ` · ${extra}` : ""}
    </span>
  );
}

/** "Ayo Ogunleye • 1 hour ago" */
export function Byline({
  story,
  className = "",
  light = false,
  views = false,
}: {
  story: StoryCard;
  className?: string;
  light?: boolean;
  views?: boolean;
}) {
  return (
    <p
      className={`flex flex-wrap items-center gap-x-1.5 text-[11px] ${light ? "text-white/70" : "text-muted"} ${className}`}
    >
      {story.author?.name && <span>{story.author.name}</span>}
      {story.author?.name && story.publishedAt && <span aria-hidden>•</span>}
      <TimeAgo iso={story.publishedAt} />
      {views && story.views > 0 && (
        <>
          <span aria-hidden>•</span>
          <span>{formatCount(story.views)} reads</span>
        </>
      )}
    </p>
  );
}

const hover = "hover:text-orange-dark transition-colors";

/** Serif block title with optional "See all →" (homepage). */
export function BlockTitle({
  title,
  href,
  cta = "See all",
  icon,
  dark = false,
  after,
}: {
  title: string;
  href?: string;
  cta?: string;
  icon?: React.ReactNode;
  dark?: boolean;
  /** Shown right after the title (e.g. the Sports band's "/ Livescores" link). */
  after?: React.ReactNode;
}) {
  const heading = (
    <h2
      className={`title-rule flex items-center gap-1.5 font-serif text-[19px] font-bold tracking-[-0.01em] ${dark ? "text-white" : "text-ink"}`}
    >
      {title}
      {icon}
    </h2>
  );
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      {after ? (
        <div className="flex items-start gap-3">
          {heading}
          {after}
        </div>
      ) : (
        heading
      )}
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange hover:text-orange-dark"
        >
          {cta} <ArrowRight size={11} />
        </Link>
      )}
    </div>
  );
}

/** Display title with a short orange underline ("Keep reading"). */
export function DisplayTitle({
  title,
  href,
  cta,
}: {
  title: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="title-rule font-display text-[26px] font-extrabold tracking-[-0.03em]">
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-xs font-semibold hover:text-orange"
        >
          {cta} <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

// ---------- Homepage (serif) ----------

/** Big "Top Stories" lead. With `video` (the story's main video) readers can play it right there. */
export function LeadStory({
  story,
  video = null,
}: {
  story: StoryCard;
  video?: Story["video"];
}) {
  const photo = story.featuredImage;
  return (
    <article className="group">
      {video ? (
        <StoryVideo
          youTube={video.type === "youtube" ? video.id : undefined}
          src={video.type === "file" ? video.url : undefined}
          type={video.type === "file" ? video.mimeType : undefined}
          poster={photo?.sizes.hero || photo?.sizes.card || photo?.url}
          title={story.title}
          boxed
          className="rounded-md!"
        />
      ) : (
        <Link
          href={storyHref(story)}
          className="relative block overflow-hidden rounded-md"
        >
          <Img
            media={photo}
            size="hero"
            className="aspect-[16/11] w-full transition duration-500 group-hover:scale-[1.02]"
          />
          <VideoMark story={story} />
        </Link>
      )}
      <Kicker story={story} className="mt-3" />
      <h2 className="mt-1.5 font-serif text-[27px] leading-[1.12] font-bold tracking-[-0.015em] sm:text-[31px]">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h2>
      {story.excerpt && (
        // Two lines at most, ending in … (the full text is in the story)
        <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-body">
          {story.excerpt}
        </p>
      )}
      <Byline story={story} className="mt-3" />
    </article>
  );
}

/** Text-only item: label, serif headline, byline + flame (Trending News column). */
export function ListItem({
  story,
  flame = false,
}: {
  story: StoryCard;
  flame?: boolean;
}) {
  return (
    <li className="border-b border-line py-3 first:pt-0 last:border-0">
      <Kicker story={story} />
      <h3 className="mt-1 font-serif text-[14.5px] leading-snug font-bold">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
      <div className="mt-1.5 flex items-center gap-1.5">
        <Byline story={story} />
        {flame && <Flame size={11} className="text-breaking" />}
      </div>
    </li>
  );
}

/** Numbered serif item (Most Read). */
export function RankedItem({
  story,
  rank,
}: {
  story: StoryCard;
  rank: number;
}) {
  return (
    <li className="flex gap-3 border-b border-line py-3 last:border-0">
      <span className="w-4 shrink-0 font-serif text-[22px] leading-none font-bold text-orange">
        {rank}
      </span>
      <h3 className="font-serif text-[13.5px] leading-snug font-semibold">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
    </li>
  );
}

/** Image card with excerpt (Breaking Stories row, feature blocks). */
export function SerifCard({
  story,
  excerpt = true,
  big = false,
  dark = false,
}: {
  story: StoryCard;
  excerpt?: boolean;
  big?: boolean;
  /** On a dark band (homepage Trending News): light text. */
  dark?: boolean;
}) {
  return (
    <article className="group">
      <Link
        href={storyHref(story)}
        className="relative block overflow-hidden rounded-md"
      >
        <Img
          media={story.featuredImage}
          size="card"
          className="aspect-[16/10] w-full transition duration-500 group-hover:scale-[1.03]"
        />
        <VideoMark story={story} />
      </Link>
      <Kicker story={story} className="mt-3" />
      <h3
        className={`mt-1 font-serif leading-snug font-bold ${big ? "text-[17px]" : "text-[15px]"}`}
      >
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
      {excerpt && story.excerpt && (
        <p
          className={`mt-2 line-clamp-2 text-[12.5px] leading-relaxed ${dark ? "text-white/65" : "text-body"}`}
        >
          {story.excerpt}
        </p>
      )}
      <Byline story={story} light={dark} className="mt-2" />
    </article>
  );
}

/** Thumbnail left, label + serif headline + time right. */
export function SmallRow({ story }: { story: StoryCard }) {
  return (
    <article className="group grid grid-cols-[96px_minmax(0,1fr)] gap-3">
      <Link
        href={storyHref(story)}
        className="relative block overflow-hidden rounded-md"
      >
        <Img
          media={story.featuredImage}
          size="thumbnail"
          className="aspect-[4/3] w-full"
        />
        <VideoMark story={story} />
      </Link>
      <div>
        <Kicker story={story} />
        <h3 className="mt-0.5 font-serif text-[13.5px] leading-snug font-bold">
          <Link href={storyHref(story)} className={hover}>
            {story.title}
          </Link>
        </h3>
        <p className="mt-1 text-[11px] text-muted">
          <TimeAgo iso={story.publishedAt} />
        </p>
      </div>
    </article>
  );
}

/** Un-Confirmed list item: ⚠ UNVERIFIED, headline, time + reads. */
/** Kicker + serif headline + time and reads (the list beside the homepage sections). */
export function CompactItem({ story }: { story: StoryCard }) {
  return (
    <li className="border-b border-line py-3 last:border-0">
      <Kicker story={story} />
      <h3 className="mt-1 font-serif text-[14px] leading-snug font-bold">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
        <TimeAgo iso={story.publishedAt} />
        {story.views > 0 && (
          <>
            <span aria-hidden>•</span> {formatCount(story.views)} reads
          </>
        )}
      </p>
    </li>
  );
}

export function UnverifiedItem({ story }: { story: StoryCard }) {
  return (
    <li className="border-b border-line py-3 last:border-0">
      <span className="kicker inline-flex items-center gap-1 text-orange">
        <Warning size={10} /> Unverified
      </span>
      <h3 className="mt-1 font-serif text-[14px] leading-snug font-bold">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
        <TimeAgo iso={story.publishedAt} />
        {story.views > 0 && (
          <>
            <span aria-hidden>•</span> {formatCount(story.views)} reads
          </>
        )}
      </p>
    </li>
  );
}

// ---------- Story & section pages (display font, coloured pills) ----------

/** White "Trending now" card with numbered stories and reader counts. */
export function TrendingCard({
  stories,
  title = "Trending now",
}: {
  stories: StoryCard[];
  title?: string;
}) {
  if (!stories.length) return null;
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="title-rule flex items-center gap-1.5 font-display text-[17px] font-extrabold tracking-[-0.02em]">
        {title} <Flame className="text-breaking" />
      </h2>
      <ol className="mt-3">
        {stories.map((s, i) => (
          <li
            key={s.id}
            className="flex gap-4 border-b border-line py-3.5 last:border-0"
          >
            <span className="w-4 shrink-0 font-display text-[22px] leading-none font-extrabold text-orange">
              {i + 1}
            </span>
            <div className="min-w-0">
              <Pill section={s.category} />
              <h3 className="mt-1.5 font-display text-[13.5px] leading-snug font-bold tracking-[-0.01em]">
                <Link href={storyHref(s)} className={hover}>
                  {s.title}
                </Link>
              </h3>
              {s.views > 0 && (
                <p className="mt-1 flex items-center gap-1 text-[10.5px] text-muted">
                  <Flame size={10} className="text-breaking" />{" "}
                  {formatCount(s.views)} reading
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Image card with pill and display headline (section page grid). */
export function GridCard({ story }: { story: StoryCard }) {
  return (
    <article className="group">
      <Link
        href={storyHref(story)}
        className="relative block overflow-hidden rounded-xl"
      >
        <Img
          media={story.featuredImage}
          size="card"
          className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.03]"
        />
        <VideoMark story={story} />
      </Link>
      <Pill section={story.category} className="mt-3" />
      <h3 className="mt-2 font-display text-[16px] leading-[1.2] font-bold tracking-[-0.015em]">
        <Link href={storyHref(story)} className={hover}>
          {story.title}
        </Link>
      </h3>
      <Byline story={story} className="mt-2" />
    </article>
  );
}

/** Photo card with the headline over a dark fade ("Keep reading", section lead). */
export function OverlayCard({
  story,
  badge,
  lead = false,
}: {
  story: StoryCard;
  badge?: string;
  lead?: boolean;
}) {
  return (
    <article
      className={`group relative overflow-hidden rounded-xl bg-ink ${lead ? "aspect-[16/10] sm:aspect-[16/9]" : "aspect-[4/3]"}`}
    >
      <Img
        media={story.featuredImage}
        size={lead ? "hero" : "card"}
        className="absolute inset-0 size-full transition duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
      <VideoMark story={story} className="top-4 right-4" />
      {badge && (
        <span className="absolute top-4 left-4 rounded-full bg-ink/85 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.08em] text-lime uppercase">
          {badge}
        </span>
      )}
      <div
        className={`absolute inset-x-0 bottom-0 ${lead ? "p-5 sm:p-7" : "p-4"}`}
      >
        <Pill section={story.category} />
        <h3
          className={`mt-2 font-display font-extrabold tracking-[-0.025em] text-white ${
            lead
              ? "text-[24px] leading-[1.08] sm:text-[34px]"
              : "text-[17px] leading-[1.15]"
          }`}
        >
          <Link
            href={storyHref(story)}
            className="after:absolute after:inset-0"
          >
            {story.title}
          </Link>
        </h3>
        <Byline story={story} light views={lead} className="mt-2" />
      </div>
    </article>
  );
}
