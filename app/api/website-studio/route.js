import { currentAdminEmail } from "@/db/auth";
import { sameOrigin } from "@/lib/security";
import { readStudio, generate, issue, revoke, setAutomatic, redesign, generateHero, setAutomaticImages } from "@/lib/website-studio/server.mjs";
export const maxDuration = 180;
const headers = { "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow" };
export async function POST(req) {
  if (!sameOrigin(req) || !req.headers.get("content-type")?.startsWith("application/json") || !(await currentAdminEmail()))
    return new Response(null,{status:403,headers});
  const actor = await currentAdminEmail();
  try {
    const raw = await req.text();
    if (raw.length > 8000) return new Response(null,{status:413,headers});
    const b = JSON.parse(raw);
    const id = typeof b.id === "string" && b.id.length <= 300 ? b.id : "";
    let value;
    if (b.op === "read") value = await readStudio(b);
    else if (b.op === "generate" && id) value = await generate(actor,id);
    else if (b.op === "batch") value = await generate(actor,null,b.q);
    else if (b.op === "redesign" && id && typeof b.family === "string") value = await redesign(actor,id,b.family,b.next,b.revision,b.confirm);
    else if (b.op === "hero" && id && b.confirm === true) value = await generateHero(actor,id,b.revision,true);
    else if (b.op === "automaticImages" && typeof b.enabled === "boolean") value = await setAutomaticImages(b.enabled);
    else if (b.op === "share" && id && b.confirm === true) value = await issue(actor,id);
    else if (b.op === "revoke" && id) value = await revoke(actor,id);
    else if (b.op === "automatic" && typeof b.enabled === "boolean") value = await setAutomatic(b.enabled);
    else throw new RangeError("Invalid action.");
    return Response.json(value,{headers});
  } catch(e) {
    return Response.json({error:e instanceof RangeError ? e.message : "Website Studio request failed. Check the CRM configuration and database."},{status:400,headers});
  }
}
