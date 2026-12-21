import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ArrowRight } from "@/components/icons";
import { SectionSkeleton } from "@/components/Skeletons";
import { StoryGrid } from "@/components/StoryGrid";
import { getSection, getSectionStories, getSettings } from "@/lib/cms";
import { formatCount } from "@/lib/format";
import { sectionColor } from "@/lib/sectionColors";

export async function generateMetadata(
  props: PageProps<"/[edition]/[section]">,
): Promise<Metadata> {
  const { section } = await props.params;
  const s = await getSection(section).catch(() => null);
  return s
    ? {
        title: s.name,
        description:
          s.description ?? `The latest ${s.name} stories on InfoPype.`,
        alternates: { canonical: `/${s.slug}` },
      }
    : { title: "Section not found" };
}

const PER_PAGE = 13; // 1 lead + 4 rows of 3

async function SectionPageContent(props: PageProps<"/[edition]/[section]">) {
  const [{ edition, section: slug }, sp] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  const section = await getSection(slug).catch(() => null);
  if (!section) notFound();

  const page = Math.max(1, Number.parseInt(String(sp.page ?? "1"), 10) || 1);
  const sort = sp.sort === "popular" ? "popular" : "latest";
  const [list, settings] = await Promise.all([
    getSectionStories(edition, section.id, page, PER_PAGE, sort),
    getSettings(),
  ]);
  const color = sectionColor(section.slug);
  const href = (n: number, s = sort) => {
    const q = new URLSearchParams();
    if (s === "popular") q.set("sort", "popular");
    if (n > 1) q.set("page", String(n));
    const qs = q.toString();
    return `/${section.slug}${qs ? `?${qs}` : ""}`;
  };
  const tab = (active: boolean) =>
    `inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold ${
      active
        ? "bg-ink text-white"
        : "border border-line bg-white hover:border-orange hover:text-orange"
    }`;

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-5">
      {/* Coloured section header */}
      <header
        className="relative mt-6 overflow-hidden rounded-[22px] px-6 py-9 sm:px-10 sm:py-12"
        style={{ background: color.bg, color: color.fg }}
      >
        <span
          aria-hidden
          className="absolute -top-16 left-[58%] hidden size-52 rounded-full border-[28px] border-current opacity-[0.07] md:block"
        />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <nav aria-label="Breadcrumb" className="text-[11px] opacity-70">
              <Link href="/" className="hover:underline">
                Home
              </Link>{" "}
              /{" "}
              <Link href="/sections" className="hover:underline">
                Sections
              </Link>
            </nav>
            <h1 className="mt-4 font-display text-[48px] leading-[0.9] font-extrabold tracking-[-0.05em] sm:text-[76px]">
              {section.name}
            </h1>
            {section.description && (
              <p className="mt-5 max-w-md text-[14px] leading-relaxed opacity-85">
                {section.description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-start gap-5 md:items-end">
            <dl className="flex gap-8">
              <div>
                <dt className="sr-only">Stories</dt>
                <dd className="font-display text-[26px] leading-none font-extrabold tracking-[-0.03em]">
                  {formatCount(list.totalDocs)}
                </dd>
                <dd className="mt-1 text-[11px] opacity-70">Stories</dd>
              </div>
              <div>
                <dt className="sr-only">Updates</dt>
                <dd className="font-display text-[26px] leading-none font-extrabold tracking-[-0.03em]">
                  24/7
                </dd>
                <dd className="mt-1 text-[11px] opacity-70">Updates</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              {section.slug === "sports" && (
                <Link
                  href="/sports/livescore"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-ink hover:bg-ink hover:text-white"
                >
                  <span
                    aria-hidden
                    className="size-2 animate-pulse rounded-full bg-breaking"
                  />
                  Livescores
                </Link>
              )}
              {settings.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}?subject=${encodeURIComponent(`Gist for ${section.name}`)}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-white hover:bg-ink-2"
                >
                  Send us a gist <ArrowRight size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={href(1, "latest")} className={tab(sort === "latest")}>
          Latest
        </Link>
        <Link href={href(1, "popular")} className={tab(sort === "popular")}>
          Most read
        </Link>
      </div>

      <StoryGrid
        edition={edition}
        list={list}
        badge={
          page === 1
            ? sort === "popular"
              ? "Most read"
              : "Top gist today"
            : undefined
        }
        moreHref={(n) => href(n)}
        emptyText={`No stories in ${section.name} yet.`}
        section={section.slug}
      />
    </div>
  );
}

/** The address-specific part streams in behind a placeholder, so the page frame shows instantly. */
export default function SectionPage(props: PageProps<"/[edition]/[section]">) {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <SectionPageContent {...props} />
    </Suspense>
  );
}
