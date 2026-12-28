'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { activeRegionGroups, activeRegions, visibleTrades } from '@/data/catalog';
import { sendClientEvent } from '@/components/site/analytics-client';
import { TURNSTILE_RESET_EVENT, TurnstileField } from '@/components/site/turnstile-field';

type InitialBusiness = { id: string; name: string; website: string; location: string; region: string; trade: string };
type ClaimFormProps = { initialBusiness: InitialBusiness | null; initialRegion?: string; initialTrade?: string; requestedPlan?: 'enhanced' | 'featured' };

export function ClaimForm({ initialBusiness, initialRegion, initialTrade, requestedPlan }: ClaimFormProps) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);
  const started = useRef(false);
  const selectedTrade = initialBusiness && visibleTrades.some((trade) => trade.slug === initialBusiness.trade)
    ? initialBusiness.trade
    : initialTrade || visibleTrades[0].slug;
  function markStarted() {
    if (started.current) return;
    started.current = true;
    sendClientEvent('claim_started', { region: initialBusiness?.region || initialRegion, trade: initialBusiness?.trade || initialTrade, plan: requestedPlan });
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const body = { ...Object.fromEntries(new FormData(e.currentTarget)), formMs: Date.now() - startedAt.current };
      const res = await fetch('/api/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json() as { message?: string; error?: string };
      if (res.ok) setDone(data.message || 'Your request was received.');
      else { window.dispatchEvent(new Event(TURNSTILE_RESET_EVENT)); setError(data.error || 'Please try again.'); }
    } catch {
      window.dispatchEvent(new Event(TURNSTILE_RESET_EVENT));
      setError('We could not submit the claim right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  if (done) return <div role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-7 text-emerald-950"><CheckCircle2 className="size-8 text-emerald-600"/><h2 className="mt-4 text-xl font-extrabold">Request received</h2><p className="mt-2 leading-7">{done}</p></div>;
  return <form onSubmit={submit} onFocusCapture={markStarted} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40 sm:p-8">
    <input type="hidden" name="businessId" value={initialBusiness?.id || ''}/>
    <input type="hidden" name="requestedPlan" value={requestedPlan || ''}/>
    <input type="hidden" name="requestedRegion" value={initialRegion || initialBusiness?.region || ''}/>
    <input type="hidden" name="requestedTrade" value={initialTrade || initialBusiness?.trade || ''}/>
    <div className="hidden" aria-hidden="true"><Label htmlFor="companyFax">Company fax</Label><Input id="companyFax" name="companyFax" tabIndex={-1} autoComplete="off"/></div>
    {initialBusiness?<div className="rounded-xl border border-[#bed0df] bg-[#eef3f8] p-4"><p className="text-xs font-black uppercase tracking-wider text-[#35516d]">Claiming this profile</p><p className="mt-1 font-extrabold text-[#142c4c]">{initialBusiness.name}</p></div>:null}
    {requestedPlan ? <div className="rounded-xl border border-orange-200 bg-orange-50 p-4"><p className="text-xs font-black uppercase tracking-wider text-[#9b4917]">Selected after verification</p><p className="mt-1 font-extrabold text-[#142c4c]">{requestedPlan === 'featured' ? 'Featured — $99/month' : 'Enhanced listing — $29/month'}</p><p className="mt-1 text-xs text-slate-600">You will review the choice again before Stripe Checkout.</p></div> : null}
    <div><Label htmlFor="businessName">Business name</Label><Input id="businessName" name="businessName" required defaultValue={initialBusiness?.name} placeholder="Your business name" className="mt-2 h-12"/></div>
    <div className="grid gap-5 sm:grid-cols-2"><div><Label htmlFor="contactName">Your name</Label><Input id="contactName" name="contactName" required className="mt-2 h-12"/></div><div><Label htmlFor="email">Business email</Label><Input id="email" name="email" type="email" required placeholder="you@yourbusiness.com" className="mt-2 h-12"/></div></div>
    <div><Label htmlFor="website">Business website</Label><Input id="website" name="website" type="url" defaultValue={initialBusiness?.website} placeholder="https://..." className="mt-2 h-12"/></div>
    <div><Label htmlFor="location">City or service area</Label><Input id="location" name="location" required defaultValue={initialBusiness?.location} placeholder="Pensacola, FL" className="mt-2 h-12"/></div>
    <div className="grid gap-5 sm:grid-cols-2"><div><Label htmlFor="region">Directory region</Label><select id="region" name="region" defaultValue={initialBusiness?.region || initialRegion || activeRegions[0].slug} className="mt-2 h-12 w-full rounded-md border border-input bg-transparent px-3 text-sm">{activeRegionGroups.map(group => <optgroup key={group.state} label={group.state}>{group.regions.map(r => <option key={r.slug} value={r.slug}>{r.name}</option>)}</optgroup>)}</select></div><div><Label htmlFor="trade">Primary category</Label><select id="trade" name="trade" defaultValue={selectedTrade} className="mt-2 h-12 w-full rounded-md border border-input bg-transparent px-3 text-sm">{visibleTrades.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></div></div>
    <div><Label htmlFor="note">Anything we should know?</Label><Textarea id="note" name="note" className="mt-2 min-h-28" placeholder="Your role, service area, or a correction to the current listing"/></div>
    <TurnstileField action="claim"/>
    {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    <Button type="submit" disabled={busy} className="h-12 w-full bg-[#ec7d2c] text-white hover:bg-[#d96c20]">{busy ? <><Loader2 className="size-4 animate-spin"/>Submitting…</> : 'Verify and claim business'}</Button>
    <p className="text-xs leading-5 text-slate-500">Use an email on your business website’s domain (for example you@yourbusiness.com) to verify instantly. Gmail, Yahoo, or other addresses are reviewed by a person before access is granted, usually within one business day. Already manage this listing? Submit with the same email to get a new sign-in link.</p>
  </form>;
}
