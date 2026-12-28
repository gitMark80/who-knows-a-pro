import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Check, Crown, ShieldCheck, Sparkles } from 'lucide-react';
import { PageEvent } from '@/components/site/analytics-client';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { activeRegions, visibleTrades as trades } from '@/data/catalog';
import { currentBusiness } from '@/db/auth';
import { countPageLeadsLast30Days, featuredAvailability } from '@/db/revenue';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Free, Enhanced, and Featured business listings',
  description: 'Claim a free business listing on Who Knows a Pro, or upgrade to Enhanced ($29/month) or Featured ($99/month). Cancel anytime.',
  alternates: { canonical: '/pricing' },
};

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ plan?: string; region?: string; trade?: string }> }) {
  const input = await searchParams;
  const region = activeRegions.find((item) => item.slug === input.region);
  const trade = trades.find((item) => item.slug === input.trade);
  let business = null;
  try { business = await currentBusiness(); } catch {}
  let availability: 'founding' | 'standard' | 'taken' | 'unknown' = 'unknown';
  let pageLeads: number | null = null;
  if (region && trade) {
    try { availability = await featuredAvailability(region.slug, trade.slug); } catch {}
    try { pageLeads = await countPageLeadsLast30Days(region.slug, trade.slug); } catch {}
  }

  const featuredUnavailable = availability === 'taken';
  const quizParams = new URLSearchParams();
  if (region) quizParams.set('region', region.slug);
  if (trade) quizParams.set('trade', trade.slug);
  const quizHref = '/business-growth' + (quizParams.size ? '?' + quizParams.toString() : '');

  const destination = (plan: 'enhanced' | 'featured') => {
    const params = new URLSearchParams({ plan });
    if (region) params.set('region', region.slug);
    if (trade) params.set('trade', trade.slug);
    return `${business ? '/dashboard' : '/claim'}?${params}`;
  };

  return <><Header/><main className="bg-[#f5f7fa]">
    <section className="border-b border-slate-200 bg-[#eef3f8]">
      <div className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 sm:py-20">
        <p className="eyebrow">For local businesses</p>
        <h1 className="mt-3 text-4xl font-black tracking-[-.05em] text-[#142c4c] sm:text-6xl">Upgrade for maximum visibility</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-600">Claim your listing at no cost to keep your details accurate. Enhanced and Featured add visibility on the city and category pages where customers compare local pros. Monthly, no contract, cancel anytime.</p>
        {(!region || !trade || availability === 'founding') && <p className="mx-auto mt-6 max-w-2xl rounded-2xl border border-orange-200 bg-orange-50 p-5 text-[#142c4c]"><strong>Founding business offer</strong> · Be the first Featured business on a city and category page. Get 60 days free, then pay $99/month automatically. Card required. Cancel anytime before the trial ends to avoid the first charge.</p>}
        <Link href={quizHref} className="mt-6 inline-flex rounded-xl bg-[#142c4c] px-5 py-3 font-extrabold text-white">Not sure which plan? Find your fit</Link>
        {region && trade ? <div className="mx-auto mt-5 max-w-2xl rounded-xl border border-[#bed0df] bg-white px-4 py-3 text-sm text-[#142c4c]"><p className="font-bold">Selected page: {trade.name} in {region.name}</p><p className="mt-1 text-slate-600">{featuredUnavailable ? 'The Featured spot on this page is taken. Enhanced is available.' : availability === 'unknown' ? 'Check availability at checkout.' : 'The Featured spot on this page is open.'}{pageLeads !== null && pageLeads > 0 ? ` ${pageLeads} quote ${pageLeads === 1 ? 'request was' : 'requests were'} submitted on this page in the last 30 days.` : ''}</p></div> : null}
      </div>
    </section>
    <section className="mx-auto grid max-w-6xl gap-6 px-5 py-14 sm:px-8 lg:grid-cols-3">
      <PlanCard
        icon={BadgeCheck}
        name="Free claimed listing"
        price="$0"
        description="Free is $0 a month. No card required. Correct your details and add the information customers use to choose a pro."
        items={['Claimed business badge', 'Edit phone, website, hours, service area, and description', 'Listed on your city and category pages', 'Profile views and website/phone clicks in your dashboard', 'Find-us badge for your website']}
        href={business ? '/dashboard' : '/claim'}
        action={business ? 'Go to your dashboard' : 'Claim free listing'}
        quiet
      />
      <PlanCard
        icon={Sparkles}
        name="Enhanced listing"
        price="$29/month"
        description="Look established and appear above free listings on every page where your business is listed."
        items={['Everything in Free', 'Logo and up to six photos', 'Placed above non-paying listings', 'Enhanced label on your listing card']}
        href={destination('enhanced')}
        action="Choose Enhanced"
      />
      <PlanCard
        icon={Crown}
        name="Featured"
        price="$99/month"
        description="Hold the one exclusive top spot on a city and category page. New requests from that page go directly to you by email and appear in your dashboard."
        items={['Everything in Enhanced', 'One exclusive spot per city/category page', 'Highlighted at the top of that page', 'Exclusive delivery of new quote requests']}
        href={featuredUnavailable ? destination('enhanced') : destination('featured')}
        action={featuredUnavailable ? 'Featured taken — choose Enhanced' : 'Choose Featured'}
        featured
      />
      <div className="lg:col-span-3 flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#27715c]"/><p>Paid plans require a claimed listing first (free, takes a minute). Payments use Stripe Checkout; Who Knows a Pro never sees or stores card details. Featured availability is checked again before checkout so two businesses cannot buy the same page. Cancel anytime from your dashboard. Check the effective date in Stripe before confirming.</p></div>
    </section>
    <section className="mx-auto max-w-5xl px-5 pb-6 sm:px-8">
      <h2 className="text-2xl font-black text-[#142c4c]">Compare plans</h2>
      <p className="mt-3 leading-7 text-slate-700">On each city and category page, the Featured business appears first, followed by Enhanced listings, then free listings. Featured includes Enhanced placement on the business’s other pages.</p>
      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="bg-[#eef3f8] text-[#142c4c]"><tr><th className="p-4">&nbsp;</th><th className="p-4">Free</th><th className="p-4">Enhanced · $29/mo</th><th className="p-4">Featured · $99/mo</th></tr></thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {comparison.map(([feature, free, enhanced, featured]) => <tr key={feature}><th scope="row" className="p-4 font-semibold text-[#142c4c]">{feature}</th><td className="p-4">{free}</td><td className="p-4">{enhanced}</td><td className="p-4">{featured}</td></tr>)}
          </tbody>
        </table>
      </div>
    </section>
    <section className="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:px-8">
      <h2 className="text-2xl font-black text-[#142c4c]">Questions</h2>
      <div className="mt-5 space-y-3">
        {faqs.map(([q, a]) => <details key={q} className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-extrabold text-[#142c4c]">{q}</summary><div className="mt-3 space-y-3 text-sm leading-7 text-slate-600">{a.split('\n\n').map((para) => <p key={para}>{para.split(/(\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('**') ? <strong key={i} className="font-extrabold text-[#142c4c]">{part.slice(2, -2)}</strong> : part)}</p>)}</div></details>)}
      </div>
    </section>
  </main><Footer/><PageEvent event="pricing_viewed" region={region?.slug} trade={trade?.slug} plan={input.plan === 'featured' || input.plan === 'enhanced' ? input.plan : undefined}/></>;
}

const comparison = [
  ['Listing on your city and category pages', 'Yes', 'Yes', 'Yes'],
  ['Claimed badge and editable details', 'Yes', 'Yes', 'Yes'],
  ['Views and click counts in your dashboard', 'Yes', 'Yes', 'Yes'],
  ['Logo and photo gallery', '—', 'Yes', 'Yes'],
  ['Placed above non-paying listings', '—', 'Yes', 'Yes'],
  ['Exclusive top spot on one page', '—', '—', 'Yes'],
  ['Exclusive quote routing for one page', '—', '—', 'Yes'],
  ['Price', '$0', '$29/month', '$99/month'],
];

const faqs = [
  ['Do I need to claim my listing first?', 'Yes. Claiming is free and confirms you represent the business. With an email address on your business website’s domain it takes about a minute; other addresses are reviewed by a person, usually within one business day.'],
  ['How does billing work?', 'Plans are billed monthly through Stripe Checkout and renew until you cancel. No contract and no setup fee.'],
  ['How do you count views and clicks?', 'Opening your profile counts as a view. We count at most one view per profile from the same browser and IP address in each clock hour. Seeing your listing in search results does not count as a profile view.\n\nWe count website and phone clicks separately. Each action counts once per business, browser and IP address in each 10-minute window across listing cards and profiles. We filter known bots and respect analytics opt-outs. A click does not confirm a completed call, visit or job.'],
  ['What happens if I cancel?', 'Open Manage billing in your dashboard. Your Featured spot stays reserved until the subscription ends on the date Stripe shows. It then opens to another business and your claimed listing stays free. We do not refund or prorate unused time unless required by law.'],
  ['How do quote requests reach me?', 'While you hold a page’s Featured spot, new requests from that page go to your verified email and your business dashboard. Without a Featured business, a request may reach several listed businesses after they claim their profiles.'],
  ['What does “exclusive” mean?', 'Only one business can be Featured on a given city and category page. Availability is checked again before checkout.'],
  ['Are results guaranteed?', 'No. We cannot promise a number of views, leads, or customers.'],
];

function PlanCard({ icon: Icon, name, price, description, items, href, action, featured = false, quiet = false }: { icon: typeof Sparkles; name: string; price: string; description: string; items: string[]; href: string; action: string; featured?: boolean; quiet?: boolean }) {
  return <article className={`flex flex-col rounded-3xl border bg-white p-7 shadow-[0_18px_55px_rgba(20,44,76,.08)] ${featured ? 'border-[#ec7d2c] ring-2 ring-[#ec7d2c]/10' : 'border-slate-200'}`}>
    <span className={`grid size-12 place-items-center rounded-2xl ${featured ? 'bg-[#fff0e4] text-[#d96c20]' : 'bg-[#eaf0f6] text-[#142c4c]'}`}><Icon className="size-6"/></span>
    <h2 className="mt-5 text-2xl font-black text-[#142c4c]">{name}</h2>
    <p className="mt-1 text-xl font-extrabold text-slate-700">{price}</p>
    <p className="mt-4 leading-7 text-slate-600">{description}</p>
    <ul className="mb-7 mt-6 space-y-3 text-sm text-slate-700">{items.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-[#27715c]"/>{item}</li>)}</ul>
    <a href={href} rel="nofollow" className={`mt-auto inline-flex w-full justify-center rounded-xl px-5 py-3 font-extrabold ${featured ? 'bg-[#ec7d2c] text-white hover:bg-[#d96c20]' : quiet ? 'border border-[#142c4c] text-[#142c4c] hover:bg-[#eef3f8]' : 'bg-[#142c4c] text-white hover:bg-[#203d62]'}`}>{action}</a>
  </article>;
}
