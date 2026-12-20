import { previewStyle } from "@/lib/adPreview";

/** Counts one view of an advert's material (once per material per page view, when it is actually on screen). */
export async function POST(
  req: Request,
  ctx: RouteContext<"/api/ad-seen/[id]">,
) {
  const { id } = await ctx.params;
  if (!/^\d{1,9}$/.test(id)) return new Response(null, { status: 400 });
  if (previewStyle(req.headers.get("cookie")))
    return new Response(null, { status: 204 }); // samples: nothing counted
  const cms = (process.env.CMS_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const m = new URL(req.url).searchParams.get("m");
  const material = m && /^[\w-]{1,64}$/.test(m) ? `?m=${m}` : "";
  await fetch(`${cms}/api/ads/seen/${id}${material}`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {});
  return new Response(null, { status: 204 });
}
