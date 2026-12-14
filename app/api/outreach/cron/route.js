import { work } from "@/lib/outreach/delivery.mjs";
export const maxDuration = 60;
export async function GET(req) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  return Response.json(
    { accepted: await work() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
