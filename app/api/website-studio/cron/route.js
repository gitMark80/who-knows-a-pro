import { timingSafeEqual } from "node:crypto";
import { daily } from "@/lib/website-studio/server.mjs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";
export async function GET(req) {
  const secret = process.env.CRON_SECRET || "";
  const expected=Buffer.from("Bearer "+secret), actual=Buffer.from(req.headers.get("authorization") || "");
  const headers={"Cache-Control":"no-store"};
  if (secret.length<32 || expected.length!==actual.length || !timingSafeEqual(expected,actual))
    return new Response(null,{status:401,headers});
  return Response.json(await daily(),{headers});
}
