import "server-only";

import { cacheLife, cacheTag } from "next/cache";

/**
 * Today's exchange rates for the header: what US$1 is worth in naira and pounds.
 * From the free, open currency-api (github.com/fawazahmed0/exchange-api: no key, updated daily),
 * with its mirror as a fallback. Kept for a few hours. Null when neither answers.
 */
export type Fx = { ngn: number; gbp: number; date: string };

const SOURCES = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
  "https://latest.currency-api.pages.dev/v1/currencies/usd.json",
];

export async function getFx(): Promise<Fx | null> {
  "use cache";
  cacheTag("fx");
  cacheLife({ stale: 3600, revalidate: 3 * 3600, expire: 2 * 86400 });
  for (const url of SOURCES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const d = (await res.json()) as {
        date?: string;
        usd?: Record<string, number>;
      };
      const ngn = Number(d.usd?.ngn);
      const gbp = Number(d.usd?.gbp);
      if (ngn > 0 && gbp > 0) return { ngn, gbp, date: d.date ?? "" };
    } catch {
      // try the next source
    }
  }
  return null;
}
