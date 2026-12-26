import { currentAdminEmail } from "@/db/auth";
import { adminDraft } from "@/lib/website-studio/server.mjs";
import { privateHeaders, renderPreview, unavailable } from "@/lib/website-studio/core.mjs";
export const dynamic = "force-dynamic";
export async function GET(_req,{params}) {
  if (!(await currentAdminEmail())) return unavailable();
  try {
    const { id } = await params;
    if (id.length > 300) return unavailable();
    const snapshot = await adminDraft(id,true);
    return snapshot ? new Response(renderPreview(snapshot,snapshot.heroImage),{headers:privateHeaders}) : unavailable();
  } catch { return unavailable(); }
}
