const CMS_URL = (process.env.CMS_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

export async function POST(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") ?? "";
  const res = await fetch(
    `${CMS_URL}/api/public/share?slug=${encodeURIComponent(slug)}`,
    {
      method: "POST",
    },
  );
  return new Response(null, { status: res.ok ? 204 : 502 });
}
