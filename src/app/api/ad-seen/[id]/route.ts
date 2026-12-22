import { previewStyle } from "@/lib/adPreview";

/**
 * With `e`, counts an advert on screen for a full second ("viewable") or how far a video was
 * watched ("play", "q25"… "end", "skip"). Otherwise
 * counts one view of an advert's material (once per material per page view, when it is actually on screen).
 */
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
  // The ad space, kind of screen and operating system, for the Ad Manager's reports.
  const p = sp.get("p");
  if (p && /^[a-z0-9-]{1,40}$/.test(p)) q.set("p", p);
  const d = sp.get("d");
  if (d === "phone" || d === "computer") q.set("d", d);
  const o = sp.get("o");
  if (o && /^[a-z]{1,12}$/.test(o)) q.set("o", o);
  const e = sp.get("e");
  if (e && !/^(viewable|play|q25|q50|q75|end|skip)$/.test(e))
    return new Response(null, { status: 400 });
  if (e) q.set("e", e);
  await fetch(
    `${cms}/api/ads/${e ? "watched" : "seen"}/${id}${q.size ? `?${q}` : ""}`,
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  ).catch(() => {});
  return new Response(null, { status: 204 });
}
