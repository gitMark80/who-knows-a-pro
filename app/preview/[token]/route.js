import { sharedDraft } from "@/lib/website-studio/server.mjs";
import { privateHeaders, renderPreview, unavailable, tokenPattern } from "@/lib/website-studio/core.mjs";
export const dynamic = "force-dynamic";
export async function GET(_req,{params}) {
  try {
    const { token } = await params;
    if (!tokenPattern.test(token)) return unavailable();
    const snapshot = await sharedDraft(token,true);
    return snapshot ? new Response(renderPreview(snapshot,snapshot.heroImage),{headers:privateHeaders}) : unavailable();
  } catch { return unavailable(); }
}
// A mail scanner's HEAD request should not count as a visit or reveal existence.
export function HEAD() { return new Response(null,{status:404,headers:privateHeaders}); }
