import { timingSafeEqual } from "node:crypto";
import { central } from "@/lib/outreach/schedule.mjs";
import { releaseId } from "@/lib/outreach/server.mjs";
import { work } from "@/lib/outreach/delivery.mjs";
export const maxDuration = 120;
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
    { accepted: central().dispatch && releaseId() ? await work() : 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
