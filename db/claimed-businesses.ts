import { activeRegions, trades } from '@/data/catalog';
import { config, isPublicDirectoryBusiness, sqlAll } from '@/db/runtime';

type OwnedListing = {
  id: string; name: string; slug: string; main_slug: string | null;
  region: string; trade: string; location: string; tier: string;
  website: string; approved: number; is_test: number; first_verified_at: number | null;
};
type Placement = { region: string; trade: string; city: string; category: string; location: string };
export type ClaimedBusiness = {
  slug: string; name: string; tier: string; firstVerifiedAt: number | null; placements: Placement[];
};
const central = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function dayKey(n: number) {
  const p = Object.fromEntries(central.formatToParts(n).map(({type,value})=>[type,value]));
  return p.year + '-' + p.month + '-' + p.day;
}
function countBy(businesses: ClaimedBusiness[], kind: 'region' | 'trade') {
  const counts = new Map<string, {key:string;label:string;count:number}>();
  for (const business of businesses) {
    const seen = new Set<string>();
    for (const p of business.placements) {
      const key = p[kind];
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = counts.get(key) ?? {key,label:kind==='region'?p.city:p.category,count:0};
      entry.count++;
      counts.set(key,entry);
    }
  }
  return [...counts.values()].sort((a,b)=>b.count-a.count || a.label.localeCompare(b.label));
}
/** Private report. Current ownership is authoritative; request/sign-in counts are not claims. */
export async function getClaimReport(now = Date.now()) {
  if (config('VERCEL_ENV') === 'preview') throw new Error('Claim report is unavailable in preview');
  const rows = await sqlAll<OwnedListing>(`
    WITH verified AS (
      SELECT business_slug, MIN(created_at) AS first_verified_at
      FROM analytics_events WHERE event='claim_verified' AND automation=0
        AND business_slug IS NOT NULL AND created_at>0 AND created_at<=?
      GROUP BY business_slug
    )
    SELECT b.id,b.name,b.slug,b.main_slug,b.region,b.trade,b.location,b.tier,
      b.website,b.approved,b.is_test,v.first_verified_at
    FROM businesses b
    LEFT JOIN verified v ON v.business_slug=COALESCE(NULLIF(TRIM(b.main_slug),''),b.slug)
    WHERE b.approved=1 AND COALESCE(b.is_test,0)=0
      AND NULLIF(TRIM(COALESCE(b.owner_email,'')),'') IS NOT NULL
    ORDER BY b.name,b.id
  `,[now]);
  const groups = new Map<string, ClaimedBusiness>();
  const cityNames = new Map<string,string>(activeRegions.map(r=>[r.slug,r.name] as const));
  const categoryNames = new Map<string,string>(trades.map(r=>[r.slug,r.name] as const));
  for (const b of rows) {
    if (!isPublicDirectoryBusiness(b)) continue;
    const slug=b.main_slug?.trim() || b.slug;
    const item=groups.get(slug) ?? {slug,name:b.name,tier:b.tier,firstVerifiedAt:null,placements:[]};
    const rank=(tier:string)=>tier==='featured'||tier==='sponsored'?2:tier==='enhanced'?1:0;
    if (rank(b.tier)>rank(item.tier)) item.tier=b.tier;
    if (b.first_verified_at && (!item.firstVerifiedAt || b.first_verified_at<item.firstVerifiedAt))
      item.firstVerifiedAt=b.first_verified_at;
    if (!item.placements.some(p=>p.region===b.region && p.trade===b.trade))
      item.placements.push({region:b.region,trade:b.trade,city:cityNames.get(b.region) || b.region,
        category:categoryNames.get(b.trade) || b.trade,location:b.location});
    groups.set(slug,item);
  }
  const businesses=[...groups.values()].sort((a,b)=>(b.firstVerifiedAt ?? 0)-(a.firstVerifiedAt ?? 0)||a.name.localeCompare(b.name));
  const today=dayKey(now);
  const start30=new Date(Date.parse(today+'T00:00:00Z')-29*86400000).toISOString().slice(0,10);
  const dated=businesses.filter(b=>b.firstVerifiedAt!==null);
  return {
    generatedAt:now,
    total:businesses.length,
    today:dated.filter(b=>dayKey(b.firstVerifiedAt!)===today).length,
    last30:dated.filter(b=>dayKey(b.firstVerifiedAt!)>=start30 && dayKey(b.firstVerifiedAt!)<=today).length,
    unknownDate:businesses.length-dated.length,
    cities:countBy(businesses,'region'), categories:countBy(businesses,'trade'), businesses,
  };
}
