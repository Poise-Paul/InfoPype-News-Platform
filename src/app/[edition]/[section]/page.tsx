import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SectionReport } from "@/components/SectionReport";
import { ArrowRight } from "@/components/icons";
import { SectionSkeleton } from "@/components/Skeletons";
import { StoryGrid } from "@/components/StoryGrid";
import { getSection, getSectionStories, toCard } from "@/lib/cms";
import { sectionColor } from "@/lib/sectionColors";
import { HUB } from "@/lib/editions";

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
  const TABS = {
    latest: "Latest",
    popular: "Most read",
    viewed: "Most viewed",
    commented: "Most commented",
    shared: "Most shared",
  };
  const sort = (
    Object.hasOwn(TABS, String(sp.sort)) ? String(sp.sort) : "latest"
  ) as keyof typeof TABS;
  let list;
  if (sort === "latest" || sort === "popular") {
    list = await getSectionStories(edition, section.id, page, PER_PAGE, sort);
  } else {
    const q = new URLSearchParams({
      sort,
      section: String(section.id),
      page: String(page),
      limit: String(PER_PAGE),
    });
    if (edition !== HUB) q.set("edition", edition);
    const res = await fetch(
      `${process.env.CMS_URL ?? "http://localhost:3000"}/api/public/ranked?${q}`,
      { next: { revalidate: 300 } },
    );
    const d = await res.json();
    list = { ...d, docs: d.docs.map(toCard) };
  }
  const color = sectionColor(section.slug);
  const href = (n: number, s = sort) => {
    const q = new URLSearchParams();
    if (s !== "latest") q.set("sort", s);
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
            <SectionReport
              section={section.id}
              edition={edition}
              month={sp.month}
              sort={sort}
            />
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
              <Link
                href="/send-a-gist"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-white hover:bg-ink-2"
              >
                Send us a gist <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(TABS).map(([key, name]) => (
          <Link
            key={key}
            href={href(1, key as keyof typeof TABS)}
            className={tab(sort === key)}
          >
            {name}
          </Link>
        ))}
      </div>

      <StoryGrid
        edition={edition}
        list={list}
        badge={
          page === 1
            ? sort === "latest"
              ? "Top gist today"
              : TABS[sort]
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
