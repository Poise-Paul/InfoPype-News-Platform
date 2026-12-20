"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { sectionColor } from "@/lib/sectionColors";
import type { SectionRef } from "@/lib/types";

import { ChevronDown, Flame } from "./icons";

type Props = { main: SectionRef[]; more: SectionRef[] };

/**
 * Section menu: Hot & Trending, the main sections, then "More Categories" for the rest.
 * The current address is only known at request time, so the menu first renders without a
 * highlighted item and the highlight streams in.
 */
export function NavBar(props: Props) {
  return (
    <Suspense fallback={<Menu {...props} current="" />}>
      <ActiveMenu {...props} />
    </Suspense>
  );
}

function ActiveMenu(props: Props) {
  const pathname = usePathname();
  return <Menu {...props} current={pathname.split("/")[1] ?? ""} />;
}

function Menu({ main, more, current }: Props & { current: string }) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) =>
      !moreRef.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item = (active: boolean) =>
    `relative flex h-11 items-center gap-1.5 whitespace-nowrap text-[12.5px] font-semibold transition-colors hover:text-orange ${
      active
        ? "text-orange after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-orange"
        : "text-ink"
    }`;
  const moreActive = more.some((s) => s.slug === current);
  // Spread the items edge to edge (as in the Figma) only once there are enough of them.
  const spread = main.length + (more.length ? 1 : 0) >= 6;

  return (
    <nav
      aria-label="Sections"
      className="sticky top-0 z-30 border-b border-line bg-white"
    >
      <ul
        className={`no-scrollbar mx-auto flex max-w-[1240px] items-center gap-6 overflow-x-auto px-4 sm:px-5 lg:overflow-visible ${spread ? "lg:justify-between lg:gap-2" : "lg:gap-9"}`}
      >
        <li>
          <Link href="/trending" className={item(current === "trending")}>
            <Flame className="text-breaking" />
            Hot &amp; Trending
          </Link>
        </li>
        {main.map((s) => (
          <li key={s.id}>
            <Link href={`/${s.slug}`} className={item(current === s.slug)}>
              {s.name}
            </Link>
          </li>
        ))}
        {/* On phones "More" sections join the scrolling row; on desktop they sit in a dropdown. */}
        {more.map((s) => (
          <li key={s.id} className="lg:hidden">
            <Link href={`/${s.slug}`} className={item(current === s.slug)}>
              {s.name}
            </Link>
          </li>
        ))}
        {more.length > 0 && (
          <li ref={moreRef} className="relative hidden lg:block">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className={item(moreActive || open)}
            >
              More Categories <ChevronDown size={13} />
            </button>
            {open && (
              <ul className="absolute top-full right-0 z-40 mt-1 w-max min-w-full rounded-lg border border-line bg-white p-1.5 text-right shadow-lg">
                {more.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/${s.slug}`}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-end gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium hover:bg-orange-soft hover:text-orange ${
                        current === s.slug ? "bg-orange-soft text-orange" : ""
                      }`}
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ background: sectionColor(s.slug).bg }}
                      />
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )}
      </ul>
    </nav>
  );
}
