import { HUB, editionOrigin } from "@/lib/editions";
import type { Edition } from "@/lib/types";

import { ChevronDown } from "./icons";

const AFRICA = { code: HUB, name: "All of Africa", flag: "🌍", domain: null };

const SUMMARY = {
  /** Top bar (phones): small white text on the dark bar. */
  dark: "rounded px-1.5 py-0.5 text-white/80 hover:text-white",
  /** Logo row (computers): outlined button beside "Get Daily Briefing". */
  light:
    "h-9 rounded-md border border-line px-3 text-[12.5px] font-semibold text-ink hover:border-orange hover:text-orange group-open:border-orange",
};

/** "🇳🇬 Nigeria ▾" menu: jump to another country's site or the Africa hub. */
export function EditionSwitcher({
  current,
  editions,
  tone = "dark",
}: {
  current: string;
  editions: Edition[];
  tone?: "dark" | "light";
}) {
  const live = editions.filter((e) => e.active);
  const options = [AFRICA, ...live];
  const here = options.find((e) => e.code === current) ?? AFRICA;
  if (live.length === 0) return null;
  return (
    <details className="group relative">
      <summary
        aria-label={`Edition: ${here.name}. Change country`}
        className={`flex cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden ${SUMMARY[tone]}`}
      >
        <span aria-hidden>{here.flag}</span>
        <span>{here.code === HUB ? "Africa" : here.name}</span>
        <ChevronDown
          size={12}
          className="transition-transform group-open:rotate-180"
        />
      </summary>
      <ul className="absolute right-0 z-50 mt-2 w-max min-w-full rounded-lg border border-line bg-white p-1.5 text-right text-[13px] text-ink shadow-xl">
        {options.map((e) => (
          <li key={e.code}>
            <a
              href={editionOrigin(e.code, e.domain)}
              aria-current={e.code === current ? "true" : undefined}
              className="flex items-center justify-end gap-2.5 rounded-md px-2.5 py-2 whitespace-nowrap hover:bg-sand aria-[current]:font-semibold aria-[current]:text-orange"
            >
              <span aria-hidden>{e.flag}</span>
              {e.name}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Row of country links (footer and the Africa hub). */
export function EditionLinks({
  current,
  editions,
  className = "",
}: {
  current: string;
  editions: Edition[];
  className?: string;
}) {
  const live = editions.filter((e) => e.active);
  if (live.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {[AFRICA, ...live].map((e) => (
        <li key={e.code}>
          <a
            href={editionOrigin(e.code, e.domain)}
            aria-current={e.code === current ? "true" : undefined}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-current/20 px-3.5 text-[12.5px] font-semibold hover:border-orange hover:text-orange aria-[current]:border-orange aria-[current]:bg-orange aria-[current]:text-white"
          >
            <span aria-hidden>{e.flag}</span>
            {e.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
