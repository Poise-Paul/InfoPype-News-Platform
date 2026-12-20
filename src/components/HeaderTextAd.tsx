"use client";

import { usePathname } from "next/navigation";
import { AdSlot } from "./AdSlot";

/**
 * The text ad under the menu, on every page. The header sits outside the pages, so it reads the
 * page's category from the address (/sports, /sports/some-story) to let adverts kept to some
 * categories show there and on the homepage. Other pages (search, tags...) match no category.
 * Keyed by category so moving to another one starts the space afresh.
 */
export function HeaderTextAd() {
  const parts = (usePathname() ?? "").split("/").filter(Boolean);
  // "home" on the homepage, where category adverts show too.
  const section = parts[0] ?? "home";
  return <AdSlot key={section} placement="home-text-strip" section={section} />;
}
