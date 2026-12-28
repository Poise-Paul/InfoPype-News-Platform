import { HUB } from "@/lib/editions";
import { formatCount } from "@/lib/format";

const CMS_URL = (process.env.CMS_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const monthName = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** The last 12 months as "2026-12", newest first (Lagos time). */
function months() {
  const now = new Date(Date.now() + 3_600_000);
  return Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
      .toISOString()
      .slice(0, 7),
  );
}

async function load(section: number, month: string, edition: string) {
  const q = new URLSearchParams({ section: String(section), month });
  if (edition !== HUB) q.set("edition", edition);
  try {
    const res = await fetch(`${CMS_URL}/api/public/section-report?${q}`, {
      next: { revalidate: 300 },
    });
    return res.ok
      ? ((await res.json()) as { views: number; stories: number })
      : null;
  } catch {
    return null;
  }
}

export async function SectionReport({
  section,
  edition,
  month,
  sort,
}: {
  section: number;
  edition: string;
  month?: string | string[];
  sort: string;
}) {
  const list = months();
  const picked =
    typeof month === "string" && list.includes(month) ? month : list[0];
  const data = await load(section, picked, edition);
  const title = monthName.format(new Date(`${picked}-01T00:00:00Z`));

  const figures = [
    { label: "Page visits", value: data ? formatCount(data.views) : "—" },
    { label: "Stories", value: data ? formatCount(data.stories) : "—" },
    { label: "Updates", value: "24/7" },
  ];

  return (
    <div className="flex flex-col items-start gap-4 md:items-end">
      <form
        method="get"
        className="flex gap-2 text-[12px] font-semibold text-ink"
      >
        {sort !== "latest" && <input type="hidden" name="sort" value={sort} />}
        <select
          name="month"
          key={picked}
          defaultValue={picked}
          aria-label="Select month"
          className="h-9 rounded-full bg-white px-3"
        >
          {list.map((m) => (
            <option key={m} value={m}>
              {monthName.format(new Date(`${m}-01T00:00:00Z`))}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-9 rounded-full bg-ink px-4 text-white"
        >
          View
        </button>
      </form>
      <p className="text-[13px] font-bold">{title} page report</p>
      <dl className="flex gap-8">
        {figures.map((f) => (
          <div key={f.label}>
            <dt className="sr-only">{f.label}</dt>
            <dd className="font-display text-[26px] leading-none font-extrabold tracking-[-0.03em]">
              {f.value}
            </dd>
            <dd className="mt-1 text-[11px] opacity-70">{f.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
