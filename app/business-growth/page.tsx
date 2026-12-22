import type { Metadata } from 'next';
import { Header } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { activeRegions, visibleTrades } from '@/data/catalog';
import { currentBusiness } from '@/db/auth';
import { getBusiness } from '@/db/runtime';
import { pageHasUnavailableFeaturedSlot } from '@/db/revenue';
import { GrowthQuiz } from './quiz';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Find the right listing for your business',
  description: 'Answer three questions to find a local business listing plan that fits your goals and budget.',
  alternates: { canonical: '/business-growth' },
};
export default async function GrowthPage({ searchParams }: { searchParams: Promise<{ business?: string; region?: string; trade?: string }> }) {
  const query = await searchParams;
  let signedIn = false;
  let listingId: string | undefined;
  let region = activeRegions.find(item => item.slug === query.region)?.slug;
  let trade = visibleTrades.find(item => item.slug === query.trade)?.slug;
  try {
    const owner = await currentBusiness();
    signedIn = Boolean(owner);
    if (!owner && typeof query.business === 'string' && query.business.length <= 200) {
      const business = await getBusiness(query.business);
      if (business && !business.is_test && business.approved) {
        listingId = business.id;
        region = activeRegions.find(item => item.slug === business.region)?.slug;
        trade = visibleTrades.find(item => item.slug === business.trade)?.slug;
      }
    }
  } catch { /* General quiz remains available. */ }
  let featuredUnavailable = false;
  if (region && trade) {
    try { featuredUnavailable = await pageHasUnavailableFeaturedSlot(region, trade); } catch { /* Checkout checks again. */ }
  }
  return <><Header/><main className="min-h-[70vh] bg-[#f5f7fa] px-5 py-12 sm:py-20">
    <GrowthQuiz signedIn={signedIn} business={listingId} region={region} trade={trade} featuredUnavailable={featuredUnavailable}/>
  </main><Footer/></>;
}
