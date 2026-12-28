import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Daily FX rates",
  description:
    "Daily exchange rates for the naira, dollar, pound, euro, yuan and yen.",
};

const DAY = 86_400_000;
const MAX_DAYS = 31;
const FIRST = "2024-03-02"; // the earliest day the free rate source has
const COLUMNS = [
  { key: "ngn", label: "Naira (₦)" },
  { key: "usd", label: "Dollar ($)" },
  { key: "gbp", label: "Pound (£)" },
  { key: "eur", label: "Euro (€)" },
  { key: "cny", label: "Yuan (CN¥)" },
  { key: "jpy", label: "Yen (JP¥)" },
];

type Search = Promise<Record<string, string | string[] | undefined>>;
type Rates = Record<string, number> | null;

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const isDay = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v));
const pretty = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const num = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

/** What one US dollar was worth in each currency on a day. */
async function ratesOn(date: string): Promise<Rates> {
  const urls = [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.min.json`,
    `https://${date}.currency-api.pages.dev/v1/currencies/usd.min.json`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (res.ok) return { ...(await res.json()).usd, usd: 1 };
    } catch {}
  }
  return null;
}

async function Table({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const today = iso(Date.now() + 3_600_000); // Lagos is UTC+1

  let to = isDay(q.to) ? q.to : today;
  if (to > today) to = today;
  if (to < FIRST) to = FIRST;
  let from = isDay(q.from) ? q.from : `${to.slice(0, 7)}-01`;
  if (from > to) from = to;
  if (from < FIRST) from = FIRST;
  const earliest = iso(Date.parse(to) - (MAX_DAYS - 1) * DAY);
  if (from < earliest) from = earliest;

  const count = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
  const days = Array.from({ length: count }, (_, i) =>
    iso(Date.parse(to) - i * DAY),
  );
  const all = await Promise.all(
    days.map(async (date) => ({ date, rates: await ratesOn(date) })),
  );
  const rows = all.filter((r) => r.rates || r.date !== today);

  return (
    <>
      <form
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3 text-sm font-semibold"
      >
        {[
          { name: "from", label: "From", value: from },
          { name: "to", label: "To", value: to },
        ].map((f) => (
          <label key={f.name} className="grid gap-1">
            {f.label}
            <input
              type="date"
              name={f.name}
              key={f.value}
              defaultValue={f.value}
              min={FIRST}
              max={today}
              className="h-10 rounded-md border border-line bg-white px-3"
            />
          </label>
        ))}
        <button
          type="submit"
          className="h-10 rounded-md bg-orange px-5 text-white hover:bg-orange-dark"
        >
          Show rates
        </button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full min-w-[640px] text-right text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line">
              <th className="px-4 py-3 text-left">Date</th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="px-4 py-3">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ date, rates }) => (
              <tr key={date} className="border-b border-line last:border-0">
                <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">
                  {pretty.format(new Date(date))}
                </th>
                {COLUMNS.map((c) => (
                  <td key={c.key} className="px-4 py-2.5">
                    {rates?.[c.key] ? num.format(rates[c.key]) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function DailyFxPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-5">
      <p className="text-xs text-muted">
        <Link href="/" className="hover:text-orange">
          Home
        </Link>{" "}
        / Daily FX rates
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[-0.03em]">
        Daily FX rates
      </h1>
      <p className="mt-2 text-sm text-body">
        Each row shows what equals one US dollar. Pick up to {MAX_DAYS} days at
        a time.
      </p>
      <Suspense
        fallback={<p className="mt-6 text-sm text-muted">Loading rates…</p>}
      >
        <Table searchParams={searchParams} />
      </Suspense>
      <p className="mt-4 text-xs text-muted">
        Indicative mid-market rates from the open currency-api project. They are
        not official CBN or parallel market rates. A dash means no rate is
        available for that day.
      </p>
    </div>
  );
}
