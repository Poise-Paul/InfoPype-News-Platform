import type { SiteSettings } from "@/lib/types";

import { ArrowUpRight } from "./icons";

export const SOCIALS = [
  { key: "linkedin", label: "LinkedIn", short: "in" },
  { key: "facebook", label: "Facebook", short: "f" },
  { key: "instagram", label: "Instagram", short: "IG" },
  { key: "x", label: "X", short: "X" },
  { key: "threads", label: "Threads", short: "@" },
  { key: "bluesky", label: "Bluesky", short: "BS" },
  { key: "tiktok", label: "TikTok", short: "TT" },
  { key: "whatsappChannel", label: "WhatsApp Channel", short: "WA" },
  { key: "telegram", label: "Telegram Channel", short: "TG" },
  { key: "lekeelekee", label: "LekeeLekee", short: "LL" },
] as const;

const present = (social: SiteSettings["social"]) =>
  SOCIALS.filter((s) => social[s.key]);

/** Small round icons in the top bar (only the accounts filled in under Site Settings). */
export function SocialIcons({ social }: { social: SiteSettings["social"] }) {
  return (
    <ul className="flex items-center gap-1.5">
      {present(social).map((s) => (
        <li key={s.key}>
          <a
            href={social[s.key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            className="grid size-[22px] place-items-center rounded-full bg-white/10 text-[9px] font-bold text-white hover:bg-orange"
          >
            {s.short}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Outlined pills with ↗ in the footer. */
export function SocialPills({ social }: { social: SiteSettings["social"] }) {
  const list = present(social);
  if (!list.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {list.map((s) => (
        <li key={s.key}>
          <a
            href={social[s.key]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-orange hover:text-orange"
          >
            {s.label} <ArrowUpRight size={11} className="text-orange" />
          </a>
        </li>
      ))}
    </ul>
  );
}
