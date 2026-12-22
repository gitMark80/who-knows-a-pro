'use client';
/* eslint-disable @next/next/no-html-link-for-pages -- Native anchors preserve navigation and click beacons. */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { goalQuestion, budgetQuestion, branchQuestions, offers, recommend, type Goal, type Budget, type Result } from './model';

type Props = { signedIn: boolean; business?: string; region?: string; trade?: string; featuredUnavailable: boolean };
type GrowthEvent = 'business_growth_started' | 'business_growth_answer' | 'business_growth_result' | 'business_growth_cta';

function log(event: GrowthEvent, detail?: string, context?: { region?: string; trade?: string }) {
  try {
    void fetch('/api/events', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ event, detail, path: '/business-growth', region: context?.region, trade: context?.trade, wd: navigator.webdriver === true }),
    }).catch(() => {});
  } catch { /* Analytics never blocks the quiz. */ }
}

export function GrowthQuiz(props: Props) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [detail, setDetail] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const started = useRef(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const context = { region: props.region, trade: props.trade };
  useEffect(() => { if (!started.current) { started.current = true; log('business_growth_started', undefined, { region: props.region, trade: props.trade }); } }, [props.region, props.trade]);
  useEffect(() => { if (step > 0) titleRef.current?.focus(); }, [step]);
  const question = step === 0 ? goalQuestion : step === 1 ? budgetQuestion : branchQuestions[goal || 'claim'];
  const current = step === 0 ? goal : step === 1 ? budget : detail;
  function choose(id: string) {
    if (!question.options.some(option => option.id === id)) return;
    if (step === 0) { if (goal !== id) setDetail(''); setGoal(id as Goal); }
    else if (step === 1) setBudget(id as Budget);
    else setDetail(id);
  }
  function next() {
    if (!current || !question.options.some(option => option.id === current)) return;
    log('business_growth_answer', question.id + ':' + current, context);
    if (step < 2) { setStep(step + 1); return; }
    if (!goal || !budget) return;
    const recommendation = recommend(goal, budget, detail, props.featuredUnavailable);
    setResult(recommendation);
    setStep(3);
    log('business_growth_result', recommendation, context);
  }
  function destination(plan: Result) {
    if (plan === 'website') return 'mailto:hello@whoknowsapro.com?subject=Website%20consultation';
    const params = new URLSearchParams();
    if (plan !== 'free') params.set('plan', plan);
    if (props.region) params.set('region', props.region);
    if (props.trade) params.set('trade', props.trade);
    if (props.business && !props.signedIn) params.set('business', props.business);
    return (props.signedIn ? '/dashboard' : '/claim') + (params.size ? '?' + params.toString() : '');
  }
  const pricingParams = new URLSearchParams();
  if (props.region) pricingParams.set('region', props.region);
  if (props.trade) pricingParams.set('trade', props.trade);
  const pricingHref = '/pricing' + (pricingParams.size ? '?' + pricingParams.toString() : '');
  const offer = result ? offers[result] : null;
  return <div className="mx-auto max-w-xl">
    <div className="mb-7 text-center"><p className="eyebrow">For local business owners</p>
      <p className="mt-3 text-3xl font-black tracking-tight text-[#142c4c] sm:text-4xl">Find the right fit for your business.</p>
      <p className="mt-3 text-sm leading-6 text-slate-600">Three quick questions. No payment or contact details required.</p>
    </div>
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <div className="mb-7 flex gap-2" role="progressbar" aria-label="Questionnaire progress" aria-valuemin={0} aria-valuemax={3} aria-valuenow={Math.min(step + 1, 3)}>
        {[0, 1, 2].map(i => <span key={i} className={'h-1.5 flex-1 rounded-full ' + (i <= step ? 'bg-[#27715c]' : 'bg-slate-200')}/>)}
      </div>
      {step < 3 ? <>
        <p className="text-xs font-black uppercase tracking-widest text-[#27715c]">Question {step + 1} of 3</p>
        <h1 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-black text-[#142c4c] focus:outline-none">{question.title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{question.description}</p>
        <div className="mt-6 grid gap-3" role="group" aria-label={question.title}>
          {question.options.map(option => <button key={option.id} type="button" aria-pressed={current === option.id} onClick={() => choose(option.id)}
            className={'flex min-h-14 items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27715c] ' + (current === option.id ? 'border-[#27715c] bg-[#edf7f2] text-[#174f3e]' : 'border-slate-200 text-[#142c4c] hover:border-[#27715c]')}>
            {option.label}{current === option.id && <CheckCircle2 className="size-5 shrink-0"/>}
          </button>)}
        </div>
        <div className="mt-7 flex items-center justify-between gap-4">
          {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-2 px-2 py-3 text-sm font-bold text-slate-600"><ArrowLeft className="size-4"/>Back</button> : <Link className="text-sm font-semibold text-slate-600 underline" href={pricingHref}>Skip to pricing</Link>}
          <button type="button" onClick={next} disabled={!current} className="inline-flex items-center gap-2 rounded-xl bg-[#142c4c] px-5 py-3 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40">{step === 2 ? 'See my recommendation' : 'Next'}<ArrowRight className="size-4"/></button>
        </div>
      </> : offer && result ? <>
        <p className="text-xs font-black uppercase tracking-widest text-[#27715c]">Your suggested next step</p>
        <h1 ref={titleRef} tabIndex={-1} className="mt-3 text-3xl font-black tracking-tight text-[#142c4c] focus:outline-none">{offer.headline}</h1>
        <p className="mt-3 text-base leading-7 text-slate-600">{offer.description}</p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-[#f5f7fa] p-5">
          <p className="text-sm font-bold text-slate-600">{offer.name}</p><p className="mt-1 text-3xl font-black text-[#142c4c]">{offer.price}</p>
          <ul className="mt-5 space-y-3 text-sm text-slate-700">{offer.benefits.map(item => <li className="flex gap-2" key={item}><CheckCircle2 className="size-5 shrink-0 text-[#27715c]"/>{item}</li>)}</ul>
        </div>
        {props.featuredUnavailable && result === 'enhanced' && <p className="mt-4 text-sm text-slate-600">The selected page's Featured position is currently unavailable. Enhanced is a possible alternative.</p>}
        <a onClick={() => log('business_growth_cta', result, context)} href={destination(result)} className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#142c4c] px-4 py-3 text-center font-extrabold text-white">{props.signedIn && result === 'free' ? 'Open your dashboard' : offer.action}<ArrowRight className="size-4"/></a>
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-bold text-[#142c4c]">
          {result !== 'free' && <a href={destination('free')} onClick={() => log('business_growth_cta', 'free', context)} className="underline">{props.signedIn ? 'Open dashboard' : 'Start free instead'}</a>}
          <Link href={pricingHref} className="underline">Compare all plans</Link>
          <button type="button" className="underline" onClick={() => { setResult(null); setStep(2); }}>Change answers</button>
        </div>
        <p className="mt-5 text-center text-xs leading-5 text-slate-500">Paid listing plans renew monthly, cancel anytime, and require a claimed listing. Results are not guaranteed. Website consultations are separate.</p>
      </> : null}
    </div>
    <p className="mt-5 text-center text-xs leading-5 text-slate-500">We use selected answers to suggest an option and improve this questionnaire. No contact details are requested here. <Link href="/privacy" className="underline">Privacy policy</Link>.</p>
  </div>;
}
