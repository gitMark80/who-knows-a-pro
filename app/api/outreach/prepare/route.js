import { timingSafeEqual } from "node:crypto";
import { dailyPreparation } from "@/lib/outreach/server.mjs";

export const maxDuration = 120;
export async function GET(req) {
  const secret = process.env.CRON_SECRET || "";
  const expected = Buffer.from("Bearer " + secret);
  const supplied = Buffer.from(req.headers.get("authorization") || "");
  const headers = { "Cache-Control": "private, no-store" };
  if (secret.length < 32 || supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected))
    return new Response(null, { status: 401, headers });
  return Response.json(await dailyPreparation(), { headers });
}
