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
  const sp = new URL(req.url).searchParams;
  const q = new URLSearchParams();
  const m = sp.get("m");
  if (m && /^[\w-]{1,64}$/.test(m)) q.set("m", m);
  // Anonymous browser id, for unique views.
  const v = sp.get("v");
  if (v && /^[a-f0-9]{16,64}$/.test(v)) q.set("v", v);
  await fetch(`${cms}/api/ads/seen/${id}${q.size ? `?${q}` : ""}`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {});
  return new Response(null, { status: 204 });
}
