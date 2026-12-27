import { currentAdminEmail } from '@/db/auth';
import { getClaimReport } from '@/db/claimed-businesses';
export const dynamic = 'force-dynamic';
const headers={'Cache-Control':'private, no-store'};
export async function GET() {
  try {
    if (!await currentAdminEmail()) return Response.json({error:'Sign in as an administrator.'},{status:403,headers});
    const {total,today,last30,unknownDate,generatedAt}=await getClaimReport();
    return Response.json({total,today,last30,unknownDate,generatedAt},{headers});
  } catch {
    return Response.json({error:'Claim totals are temporarily unavailable.'},{status:503,headers});
  }
}
