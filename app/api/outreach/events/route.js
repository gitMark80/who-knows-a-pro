import { webhook } from "@/lib/outreach/delivery.mjs";
export async function POST(req) {
  return new Response(null, {
    status: await webhook(await req.text(), req.headers),
  });
}
