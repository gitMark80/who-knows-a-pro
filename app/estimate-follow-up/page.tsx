import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowRight, CalendarDays, ClipboardList, Mail } from 'lucide-react';
import { PageEvent } from '@/components/site/analytics-client';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { guideLinks, guidePath } from '@/lib/estimate-guide';
import { Messages } from './messages';
import { VendorLink } from './vendor-link';

export const metadata: Metadata = {
  title: 'How to Follow Up on an Estimate | Free Contractor Templates',
  description: 'Choose a trade and copy a message for day 1, 3 or 7 after an estimate. Learn when to stop and compare calendar reminders with follow-up software.',
  alternates: { canonical: guidePath },
};

const schedule = [
  ['Day 1', 'Check delivery', 'Reply in the original thread so the homeowner can find the price and scope. Ask whether the estimate arrived and offer to resend it.'],
  ['Day 3', 'Answer one likely question', 'Make it easy to compare bids. For a fence, one price might include hauling away old posts while another leaves them in the yard. Offer to break out that cost.'],
  ['Day 7', 'Give them room', 'Let the homeowner know how to reach you later. Mark the estimate as paused and remove any remaining reminders. Confirm the price again if they return.'],
];

export default function EstimateFollowUpPage() {
  const links = guideLinks();
  const sponsored = Object.values(links).some(link => link.sponsored);
  return <>
    <Header/>
    <main>
      <PageEvent event="estimate_guide_viewed"/>
      <div className="border-b border-slate-200 bg-[#f4f7fb]">
        <div className="mx-auto grid max-w-6xl items-center gap-7 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-2 lg:gap-16 lg:py-16">
          <div>
            <p className="flex items-center gap-3 text-xs font-black tracking-[.15em] text-[#a54708] uppercase"><span className="h-0.5 w-8 bg-[#ec7d2c]"/>Free contractor guide</p>
            {sponsored && <p className="mt-3 text-sm font-semibold text-slate-700">We may earn a commission when you sign up through marked software links below.</p>}
            <h1 className="mt-4 max-w-xl text-[clamp(2.25rem,5vw,4.2rem)] leading-[1.02] font-black tracking-[-.05em] text-balance">How to follow up on an estimate</h1>
            <p className="mt-5 max-w-lg text-lg leading-7 text-slate-700">Sent a quote and heard nothing back? Pick the type of work and the day. Copy a short reply you can adapt to the job.</p>
            <a href="#tools" className="mt-5 inline-flex items-center gap-2 text-sm font-bold underline underline-offset-4">Compare follow-up tools <ArrowDown size={15} aria-hidden/></a>
          </div>
          <Messages/>
        </div>
      </div>
      <article className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">A one-week follow-up plan</h2>
        <p className="mt-3 max-w-3xl leading-7 text-slate-700">Use this schedule for nonurgent work when the customer has asked for an estimate. If they asked you to call next Friday, put that date on your calendar and skip the sequence.</p>
        <ol className="mt-8 grid gap-6 md:grid-cols-3 md:gap-9">
          {schedule.map(([day, title, copy]) => <li key={day} className="border-t-2 border-[#ec7d2c] pt-4">
            <p className="text-xs font-black tracking-[.12em] text-[#a54708] uppercase">{day}</p>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight">{title}</h3>
            <p className="mt-2 leading-7 text-slate-700">{copy}</p>
          </li>)}
        </ol>
        <p className="mt-7 rounded-xl bg-[#fff5ed] px-5 py-4 leading-7 text-[#593014]"><strong>When to stop.</strong> Pause reminders the moment someone replies. Answer questions personally. If they decline or ask you to stop, close the estimate and end the follow-up.</p>
        <section id="tools" className="mt-14 scroll-mt-24">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Which tool fits your workload?</h2>
          <p className="mt-3 max-w-3xl leading-7 text-slate-700">Start with the simplest option that lets you see who owes the next reply. Check what your current software already includes before adding another subscription.</p>
          <div className="mt-7 divide-y divide-slate-200 border-y border-slate-200">
            <div className="grid gap-3 py-6 md:grid-cols-[1fr_2fr] md:gap-8">
              <h3 className="flex items-start gap-3 text-xl font-black"><CalendarDays className="mt-0.5 shrink-0" aria-hidden/>Your calendar</h3>
              <p className="leading-7 text-slate-700">If you handle a few estimates yourself, set three reminders when you send each one. Use a job number in the title. Each morning, check for replies and clear reminders for closed jobs. Try this for a week and count how many follow-ups you miss.</p>
            </div>
            <div className="grid gap-3 py-6 md:grid-cols-[1fr_2fr] md:gap-8">
              <h3 className="flex items-start gap-3 text-xl font-black"><ClipboardList className="mt-0.5 shrink-0" aria-hidden/>Housecall Pro</h3>
              <div>
                <p className="leading-7 text-slate-700">For teams in the U.S. and Canada, Pipeline lets the office and field crew see open estimates and automate texts and emails by stage. Ask about plan costs and test what happens when someone approves by phone before turning on reminders.</p>
                <VendorLink link={links.housecallpro} label="Explore Housecall Pro Pipeline"/>
              </div>
            </div>
            <div className="grid gap-3 py-6 md:grid-cols-[1fr_2fr] md:gap-8">
              <h3 className="flex items-start gap-3 text-xl font-black"><Mail className="mt-0.5 shrink-0" aria-hidden/>GetResponse</h3>
              <div>
                <p className="leading-7 text-slate-700">If customers signed up for seasonal reminders, an email workflow can handle messages like a spring AC tune-up invitation. Keep estimate approvals in your job records. A request for a quote alone doesn’t give you permission to add someone to a marketing list.</p>
                <VendorLink link={links.getresponse} label="See GetResponse email automation"/>
              </div>
            </div>
          </div>
        </section>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#142c4c] p-6 text-white sm:p-8">
          <div><h2 className="text-xl font-black">Do customers know how to reach you?</h2>
            <p className="mt-1 text-sm leading-6 text-slate-200">Claim your free listing and check your phone number and website.</p></div>
          <Link href="/claim" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#142c4c] hover:bg-orange-50">Claim my listing <ArrowRight size={16} aria-hidden/></Link>
        </div>
      </article>
    </main>
    <Footer/>
  </>;
}
