import Link from "next/link";
import { Suspense } from "react";

import {
  getBreaking,
  getEditions,
  getNavigation,
  getSettings,
} from "@/lib/cms";
import { storyHref } from "@/lib/links";

import { HeaderTextAd } from "./HeaderTextAd";
import { EditionSwitcher } from "./EditionSwitcher";
import { FxRates } from "./FxRates";
import { LocalClock } from "./LocalClock";
import { Menu, Search } from "./icons";
import { NavBar } from "./NavBar";
import { SocialIcons } from "./Social";
import { TodayDate } from "./TodayDate";
import { Wordmark } from "./Wordmark";

/** Dark breaking bar, logo + search + rates + Livescore button, then the section menu (Figma header). */
async function Ticker({
  edition,
  fallback,
}: {
  edition: Promise<string>;
  fallback: string | null;
}) {
  const ticker = (await getBreaking(await edition).catch(() => [])).slice(0, 8);
  if (!ticker.length) return <span className="text-white/60">{fallback}</span>;
  return (
    <ul className="ticker-track flex w-max">
      {[...ticker, ...ticker].map((s, i) => (
        <li
          key={`${s.id}-${i}`}
          aria-hidden={i >= ticker.length}
          className="pr-12 whitespace-nowrap"
        >
          <Link
            href={storyHref(s)}
            tabIndex={i >= ticker.length ? -1 : undefined}
            className="hover:text-orange"
          >
            {s.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function CountryMenu({
  edition,
  tone,
}: {
  edition: Promise<string>;
  tone?: "dark" | "light";
}) {
  const [current, editions] = await Promise.all([
    edition,
    getEditions().catch(() => []),
  ]);
  return <EditionSwitcher current={current} editions={editions} tone={tone} />;
}

/**
 * The header frame is the same on every page, so it shows instantly when readers move around;
 * only the country-specific bits (breaking ticker, country menu) stream in.
 */
export async function SiteHeader({ edition }: { edition: Promise<string> }) {
  const [nav, settings] = await Promise.all([
    getNavigation().catch(() => ({ main: [], more: [] })),
    getSettings(),
  ]);

  return (
    <header>
      {/* Breaking bar */}
      <div className="bg-ink text-white">
        <div className="mx-auto flex h-9 max-w-[1240px] items-center gap-3 px-4 sm:px-5">
          <span className="shrink-0 rounded-[3px] bg-breaking px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] uppercase">
            {settings.breakingTickerText || "Breaking"}
          </span>
          <div className="relative min-w-0 flex-1 overflow-hidden text-[12.5px] font-medium">
            <Suspense
              fallback={
                <span className="text-white/60">{settings.tagline}</span>
              }
            >
              <Ticker edition={edition} fallback={settings.tagline} />
            </Suspense>
          </div>
          <div className="shrink-0 text-[11px] md:hidden">
            <Suspense>
              <CountryMenu edition={edition} />
            </Suspense>
          </div>
          <div className="hidden shrink-0 items-center gap-3 text-[11px] text-white/60 md:flex">
            <TodayDate />
            <SocialIcons social={settings.social} />
          </div>
        </div>
      </div>

      {/* Logo row */}
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-4 sm:px-5 md:h-[72px]">
          <Link
            href="/"
            aria-label={`${settings.siteName} home`}
            className="shrink-0"
          >
            <span className="md:hidden">
              <Wordmark size={22} />
            </span>
            <span className="hidden md:inline">
              <Wordmark size={27} />
            </span>
          </Link>
          <form
            action="/search"
            role="search"
            className="hidden max-w-[440px] flex-1 md:block"
          >
            <label className="flex h-10 items-center gap-2.5 rounded-md bg-sand px-3.5 text-[13px] focus-within:ring-2 focus-within:ring-orange/40">
              <Search size={15} className="text-muted" />
              <span className="sr-only">Search</span>
              <input
                name="q"
                type="search"
                placeholder="Search news, gists, people…"
                className="w-full bg-transparent outline-none placeholder:text-muted"
              />
            </label>
          </form>
          <div className="ml-auto flex items-center gap-2">
            {/* Naira / dollar / pound today, on wide screens */}
            <Suspense fallback={null}>
              <FxRates className="hidden lg:flex" />
            </Suspense>
            {/* The reader's own time, between the search box and the country picker */}
            <LocalClock className="mr-2 hidden lg:flex" />
            {/* Country picker: here on computers, in the top bar on phones */}
            <div className="hidden md:block">
              <Suspense>
                <CountryMenu edition={edition} tone="light" />
              </Suspense>
            </div>
            {/* Today's football (the Daily Briefing sign-up is further down the homepage and in the footer) */}
            <Link
              href="/sports/livescore"
              className="hidden h-9 items-center gap-2 rounded-md bg-orange px-4 text-[12.5px] font-semibold text-white hover:bg-orange-dark md:inline-flex"
            >
              <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-white" />
              Livescore
            </Link>
            <Link
              href="/search"
              aria-label="Search"
              className="grid size-10 place-items-center rounded-full hover:bg-sand md:hidden"
            >
              <Search size={20} />
            </Link>
            <Link
              href="/sections"
              aria-label="All sections"
              className="grid size-10 place-items-center rounded-full hover:bg-sand md:hidden"
            >
              <Menu size={22} />
            </Link>
          </div>
        </div>
      </div>

      <NavBar main={nav.main} more={nav.more} />
      {/* Text ads under the menu on every page, a different brand each turn */}
      <Suspense fallback={null}>
        <HeaderTextAd />
      </Suspense>
    </header>
  );
}
