import { businessResults, emptyResults } from '@/db/business-results';
import { BusinessResultsPanel } from '@/components/site/business-results';
import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ArrowLeft, BadgeCheck } from 'lucide-react';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { regions, trades, visibleTrades } from '@/data/catalog';
import { isExcludedWebsite } from '@/data/excluded-businesses';
import { inboxForOwner } from '@/lib/quote-notices';
import { currentBusiness } from '@/db/auth';
import { getBusinessProfile, type Business } from '@/db/runtime';
import { getBusinessPerformance, getLatestSubscriptionForBusiness } from '@/db/revenue';
import { DashboardForm } from './dashboard-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Business dashboard', alternates: { canonical: '/dashboard' }, robots: { index: false, follow: false } };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ plan?: string; region?: string; trade?: string; checkout?: string }> }) {
  const query = await searchParams;
  let business = null;
  try { business = await currentBusiness(); } catch {}
  if (!business) redirect('/claim');
  const profileResult = await getBusinessProfile(business.main_slug || business.slug, { includeExcluded: true });
  const profile = profileResult?.profile || business;
  const placements: Business[] = profileResult?.profile.placements || [business];
  const visibleTradeSlugs = new Set<string>(visibleTrades.map((trade) => trade.slug));
  const pageOptions = [...new Map<string, { region: string; trade: string; label: string }>(placements.filter((placement) => visibleTradeSlugs.has(placement.trade)).map((placement) => {
    const region = regions.find((item) => item.slug === placement.region);
    const trade = trades.find((item) => item.slug === placement.trade);
    return [`${placement.region}|${placement.trade}`, {
      region: placement.region,
      trade: placement.trade,
      label: `${trade?.name || placement.trade} in ${region?.name || placement.location}`,
    }];
  })).values()];
  const [stats, results, subscription, quotes] = await Promise.all([
    getBusinessPerformance(profile.main_slug || profile.slug, placements),
    businessResults(profile.main_slug || profile.slug),
    getLatestSubscriptionForBusiness(profile.main_slug || profile.slug).catch(() => null),
    inboxForOwner(business),
  ]);
  const result = results.get(profile.main_slug || profile.slug) || emptyResults();
  const requestedPlan = query.plan === 'featured' || query.plan === 'enhanced' ? query.plan : undefined;
  const requestedPage = pageOptions.find((option) => option.region === query.region && option.trade === query.trade);

  return <><Header/><main className="bg-[#f5f7fa]"><div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
    {!business.is_test && !isExcludedWebsite(profile.website) ? <a href={`/business/${profile.main_slug || profile.slug}`} className="flex items-center gap-1 text-sm font-bold text-slate-600"><ArrowLeft className="size-4"/>View public profile</a> : <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-semibold">This business is excluded from public directory listings. Its owner and billing records remain available here.</p>}
    <div className="my-7 flex items-start gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#142c4c] text-white"><BadgeCheck/></span><div><p className="eyebrow">Business dashboard</p><h1 className="mt-1 text-3xl font-black tracking-tight">{profile.name}</h1></div></div>
    <BusinessResultsPanel results={result}/>
    {quotes.length > 0 && <section className="my-6 rounded-3xl border bg-white p-6">
      <h2 className="text-xl font-black">Quote requests</h2>
      <p className="my-3 text-sm text-slate-600">Most recent 50 requests. Use these details only to respond to the job and respect the customer’s contact preference.</p>
      {quotes.map((quote) => <details key={quote.id} className="border-t py-3">
        <summary className="cursor-pointer font-bold">{trades.find(t => t.slug === quote.trade)?.name} · {regions.find(r => r.slug === quote.region)?.name} · {new Date(quote.created_at).toLocaleDateString('en-US')}</summary>
        <p className="my-3 whitespace-pre-wrap break-words">{quote.job_description}</p>
        <p>{quote.name} · ZIP {quote.zip} · Prefers {quote.preferred_contact_method}</p>
        <p className="break-words">{quote.phone} · {quote.email}</p>
      </details>)}
    </section>}
    <p className="my-5 text-sm leading-6 text-slate-600">Waiting for a customer to reply? <Link href="/estimate-follow-up" className="font-bold text-[#142c4c] underline underline-offset-4">Get free estimate follow-up templates</Link></p>
    <DashboardForm
      business={profile}
      pageOptions={pageOptions}
      stats={stats}
      requestedPlan={requestedPlan}
      requestedPage={requestedPage ? `${requestedPage.region}|${requestedPage.trade}` : undefined}
      checkoutState={query.checkout}
      subscription={subscription ? {
        plan: subscription.plan,
        status: subscription.status,
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
        currentPeriodEnd: subscription.current_period_end,
        featuredLabel: subscription.featured_region && subscription.featured_trade
          ? `${trades.find((item) => item.slug === subscription.featured_trade)?.name || subscription.featured_trade} in ${regions.find((item) => item.slug === subscription.featured_region)?.name || subscription.featured_region}`
          : null,
      } : null}
    />
  </div></main><Footer/></>;
}
