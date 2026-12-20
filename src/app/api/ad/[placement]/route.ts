import { previewStyle, sampleAds } from "@/lib/adPreview";

const NONE = { ads: [], rotateSeconds: 8, premiumSeconds: 15 };

/**
 * Every live ad for a placement, with the rotation timings set in the admin (Settings → Ads).
 * Forwarded from the admin's /api/ads/rotation/:placement. Nothing is counted here: the browser reports
 * each ad once it is actually on screen (see /api/ad-seen/[id]).
 */
export async function GET(
  req: Request,
  ctx: RouteContext<"/api/ad/[placement]">,
) {
  const { placement } = await ctx.params;
  if (!/^[a-z0-9-]{1,40}$/.test(placement))
    return Response.json(NONE, { status: 400 });
  // Ad preview mode (see /api/ad-preview): sample ads for this browser only, nothing counted.
  const preview = previewStyle(req.headers.get("cookie"));
  if (preview) {
    return Response.json(
      { ...NONE, ads: sampleAds(placement, preview) },
      { headers: { "cache-control": "no-store" } },
    );
  }
  const cms = (process.env.CMS_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  try {
    // The page's category, so adverts kept to some categories can show there.
    const section = new URL(req.url).searchParams.get("section");
    const q =
      section && /^[a-z0-9-]{1,80}$/.test(section) ? `?section=${section}` : "";
    const res = await fetch(`${cms}/api/ads/rotation/${placement}${q}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return Response.json(await res.json(), {
      headers: { "cache-control": "no-store" },
    });
  } catch {
    return Response.json(NONE, { headers: { "cache-control": "no-store" } });
  }
}
