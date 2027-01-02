'use client';

import { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { sendClientEvent } from '@/components/site/analytics-client';

const projects = [
  ['General estimate', 'your project', 'Would it help if I separated the materials and labor costs for you?'],
  ['Plumbing', 'the plumbing work', 'Would you like me to walk you through the parts and labor in the estimate?'],
  ['Heating & cooling', 'the HVAC replacement', 'Would a side-by-side look at the equipment and labor warranties help you decide?'],
  ['Roofing', 'the roof replacement', 'Would it help to see how we handle any damaged decking we find after removing the old shingles?'],
  ['Painting', 'the painting work', 'Would it help to go over which surfaces need patching and priming before we paint?'],
  ['Fencing', 'the new fence', 'Would it help to see the price with and without removal of the old fence?'],
  ['Lawn care', 'the lawn service', 'Would you like to compare the monthly cost of weekly and every-other-week visits?'],
  ['Electrical', 'the electrical work', 'Would it help to go over what the quote covers for permits and inspections?'],
] as const;

const steps = [
  { day: 1, label: 'Confirm receipt', message: (job: string) =>
    `Hi, did the estimate for ${job} come through? I can resend it here if that’s easier.` },
  { day: 3, label: 'Offer a detail', message: (job: string, question: string) =>
    `Hi, I wanted to follow up on ${job}. ${question}` },
  { day: 7, label: 'Wrap up', message: (job: string) =>
    `Thanks for considering us for ${job}. I’ll leave it here so I don’t crowd your inbox. If you’d like to pick this back up, just reply and I’ll confirm pricing and availability.` },
];

function CopyButton({ message }: { message: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus('copied');
      sendClientEvent('estimate_template_copied');
    } catch {
      setStatus('manual');
    }
  }

  return <>
    <button type="button" onClick={copy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#142c4c] px-5 py-3 font-bold text-white hover:bg-[#23466e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#142c4c]">
      {status === 'copied' ? <Check size={18} aria-hidden/> : <Copy size={17} aria-hidden/>}
      <span aria-live="polite">{status === 'copied' ? 'Message copied' : 'Copy message'}</span>
    </button>
    {status === 'manual' && <p role="status" className="mt-2 text-sm text-slate-700">Select the message above and choose Copy on your device.</p>}
  </>;
}

export function Messages() {
  const [project, setProject] = useState(0);
  const [step, setStep] = useState(0);
  const [, job, question] = projects[project];
  const message = steps[step].message(job, question);

  return <section aria-label="Message builder" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_14px_44px_rgba(20,44,76,.08)] sm:p-7">
    <label className="block text-sm font-bold">Type of work
      <select value={project} onChange={event => setProject(Number(event.target.value))}
        className="mt-2 block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold">
        {projects.map(([name], index) => <option key={name} value={index}>{name}</option>)}
      </select>
    </label>
    <fieldset className="mt-5">
      <legend className="text-sm font-bold">Days since you sent the estimate</legend>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {steps.map(({ day, label }, index) => <button key={day} type="button" aria-pressed={step === index} onClick={() => setStep(index)}
          className={`rounded-xl border px-1 py-2.5 text-sm font-black ${step === index ? 'ring-1 ring-inset ring-[#c45b11] bg-[#fff3e8] text-[#963f04]' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          Day {day}<span className="mt-0.5 block text-xs font-medium">{label}</span>
        </button>)}
      </div>
    </fieldset>
    <div className="mt-5 mb-4 rounded-xl bg-[#f4f7fb] p-4">
      <h2 className="flex items-center gap-2 text-xs font-bold tracking-widest text-slate-600 uppercase"><Mail size={16} aria-hidden/>Suggested reply</h2>
      <p aria-live="polite" className="mt-2 select-all leading-6 text-[#142c4c] sm:min-h-24">{message}</p>
    </div>
    <CopyButton key={message} message={message}/>
    <p className="mt-3 text-center text-xs leading-5 text-slate-600">Add your name before sending. This tool only copies text.</p>
  </section>;
}
