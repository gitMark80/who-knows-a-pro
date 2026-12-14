import { timingSafeEqual } from "node:crypto";
import { work } from "@/lib/outreach/delivery.mjs";
export const maxDuration = 60;
export async function GET(req) {
  const key = process.env.CRON_SECRET || "";
  const expected = Buffer.from("Bearer " + key);
  const actual = Buffer.from(req.headers.get("authorization") || "");
  if (
    key.length < 32 ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    return new Response(null, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  return Response.json(
    { accepted: await work() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
