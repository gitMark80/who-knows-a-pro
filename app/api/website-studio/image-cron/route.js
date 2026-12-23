import { timingSafeEqual } from "node:crypto";
import { dailyHero } from "@/lib/website-studio/server.mjs";
export const maxDuration = 180;
export const dynamic = "force-dynamic";
export async function GET(req) {
  const secret=process.env.CRON_SECRET||"",expected=Buffer.from("Bearer "+secret),actual=Buffer.from(req.headers.get("authorization")||"");
  const headers={"Cache-Control":"no-store"};
  if(secret.length<32||expected.length!==actual.length||!timingSafeEqual(expected,actual))return new Response(null,{status:401,headers});
  return Response.json(await dailyHero(),{headers});
}
