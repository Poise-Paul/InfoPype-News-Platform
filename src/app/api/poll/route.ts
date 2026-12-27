const CMS = process.env.CMS_URL; // use the same variable as src/lib/cms.ts

export async function GET(req: Request) {
  const res = await fetch(`${CMS}/api/polls/public${new URL(req.url).search}`, {
    cache: "no-store",
  });
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: Request) {
  const res = await fetch(`${CMS}/api/polls/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await req.text(),
  });
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
