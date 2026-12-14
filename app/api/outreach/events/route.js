import { webhook } from "@/lib/outreach/delivery.mjs";
export async function POST(req) {
  if (Number(req.headers.get("content-length")) > 256000)
    return new Response(null, { status: 413 });
  try {
    return new Response(null, {
      status: await webhook(await req.text(), req.headers),
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
