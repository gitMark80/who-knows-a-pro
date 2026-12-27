import { timingSafeEqual } from "node:crypto";
import { central } from "@/lib/outreach/schedule.mjs";
import { releaseId, log } from "@/lib/outreach/server.mjs";
import { sqlBatch } from "@/db/runtime";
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
  const clock = central();
  const release = releaseId();
  if (clock.dispatch && !release && process.env.CRM_ENABLED === "true" &&
      process.env.VERCEL_ENV === "production") {
    await sqlBatch([log("scheduler","Delivery gate blocked","","Live release selector is missing","","","fl-gate-"+clock.date+"-selector")]);
  }
  const accepted = clock.dispatch && release ? await work() : 0;
  // Aggregate operational evidence only; never log recipients or credentials.
  if (clock.dispatch) console.info("outreach dispatch", JSON.stringify({
    date:clock.date,slot:clock.slot,accepted,releaseConfigured:!!release
  }));
  return Response.json({accepted}, {headers:{"Cache-Control":"no-store"}});
}
