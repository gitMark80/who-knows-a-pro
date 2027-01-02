import { guideEvents, guideLinks, guidePath } from '@/lib/estimate-guide';
import { NextResponse } from 'next/server';
import { activeRegions, visibleTrades as trades } from '@/data/catalog';
import { clientEvents, cleanPath, cleanToken, optedOut, recordEvent } from '@/lib/analytics';
import { clientIp, HOUR, isAutomatedUserAgent, overLimit, requestCountry, sameOrigin } from '@/lib/security';

import { answerDetails, results } from '@/app/business-growth/model';

const guide = new Set<string>(guideEvents);
const allowed = new Set<string>(clientEvents);
const growthResults = new Set<string>(results);

/** Page-level funnel beacons. Server-confirmed conversions are recorded by their own routes. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false }, { status: 403 });
  if (isAutomatedUserAgent(request.headers.get('user-agent')) || optedOut(request)) return new Response(null, { status: 204 });
  const body = await request.text();
  if (body.length > 1_024) return NextResponse.json({ ok: false }, { status: 413 });
  let input: Record<string, unknown>;
  try { input = JSON.parse(body) as Record<string, unknown>; } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const event = String(input.event || '');
  if (!allowed.has(event)) return NextResponse.json({ ok: false }, { status: 400 });
  if (await overLimit({ bucket: 'events-ip-hour', id: clientIp(request), limit: 120, windowMs: HOUR })) {
    return new Response(null, { status: 204 });
  }
  if (guide.has(event)) {
    if (input.path !== guidePath) return NextResponse.json({ ok: false }, { status: 400 });
    let detail = null;
    if (event === 'estimate_vendor_clicked') {
      const vendor = input.detail;
      if (vendor !== 'housecallpro' && vendor !== 'getresponse') return NextResponse.json({ ok: false }, { status: 400 });
      detail = vendor + (guideLinks()[vendor].sponsored ? '-affiliate' : '-standard');
    } else if (input.detail !== undefined) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    // Never attach a business, location, form value, or the outbound URL to these events.
    await recordEvent(event as (typeof guideEvents)[number], {
      path: guidePath, detail, country: requestCountry(request), automation: input.wd === true,
    });
    return NextResponse.json({ ok: true });
  }
  const region = activeRegions.some((item) => item.slug === input.region) ? String(input.region) : null;
  const trade = trades.some((item) => item.slug === input.trade) ? String(input.trade) : null;
  const plan = input.plan === 'enhanced' || input.plan === 'featured' ? input.plan : null;
  const growth = event.startsWith('business_growth_');
  if (growth && input.path !== '/business-growth') return NextResponse.json({ ok: false }, { status: 400 });
  const detail = typeof input.detail === 'string' ? input.detail : '';
  if (event === 'business_growth_answer' && !answerDetails.has(detail)) return NextResponse.json({ ok: false }, { status: 400 });
  if ((event === 'business_growth_result' || event === 'business_growth_cta') && !growthResults.has(detail)) return NextResponse.json({ ok: false }, { status: 400 });
  await recordEvent(event as (typeof clientEvents)[number], {
    path: cleanPath(input.path),
    region,
    trade,
    plan,
    businessSlug: growth ? null : cleanToken(input.business, 220),
    // site_visit only: whether this browser has visited before ('new' or 'returning').
    detail: growth ? (event === 'business_growth_started' ? null : detail) : event === 'site_visit' && (input.visit === 'new' || input.visit === 'returning') ? input.visit : null,
    country: requestCountry(request),
    automation: input.wd === true,
  });
  return NextResponse.json({ ok: true });
}
