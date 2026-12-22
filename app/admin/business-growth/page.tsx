import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Header } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { currentAdminEmail } from '@/db/auth';
import { sqlAll } from '@/db/runtime';
import { questions, results, offers } from '@/app/business-growth/model';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Business growth quiz analytics', robots: { index: false, follow: false } };
type Row = { event: string; detail: string | null; count: number };
function growthRangeStart() { return Date.now() - 30 * 86400000; }

export default async function GrowthAnalytics() {
  if (!await currentAdminEmail()) redirect('/admin');
  let rows: Row[] = [];
  let failed = false;
  try {
    rows = await sqlAll<Row>(`SELECT event, detail, COUNT(*) AS count FROM analytics_events
      WHERE event IN ('business_growth_started','business_growth_answer','business_growth_result','business_growth_cta')
        AND automation = 0 AND created_at >= ? GROUP BY event, detail`, [growthRangeStart()]);
  } catch { failed = true; }
  const count = (event: string, detail?: string) => rows.filter(row => row.event === event && (detail === undefined || row.detail === detail)).reduce((sum, row) => sum + Number(row.count), 0);
  const summary = [
    ['Quiz loads', count('business_growth_started')],
    ['Recommendations shown', count('business_growth_result')],
    ['Offer link clicks', count('business_growth_cta')],
  ] as const;
  return <><Header/><main className="min-h-screen bg-[#f5f7fa] px-5 py-10"><div className="mx-auto max-w-5xl space-y-6">
    <div><Link className="text-sm font-bold underline" href="/admin/funnel">Back to conversion dashboard</Link>
      <h1 className="mt-4 text-3xl font-black text-[#142c4c]">Business growth questionnaire</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Last 30 days. These anonymous event totals show how often the quiz is opened, which answers are selected, and which offer links are clicked. Repeated visits and edited answers can count again. Clicks are not verified claims or paid conversions.</p>
      <Link href="/business-growth" className="mt-4 inline-flex font-bold text-[#142c4c] underline">Open questionnaire</Link>
    </div>
    {failed ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">Analytics are currently unavailable. Try again later.</p> : <>
      <div className="grid gap-3 sm:grid-cols-3">{summary.map(([label,value]) => <div key={label} className="rounded-2xl border bg-white p-5"><p className="text-3xl font-black text-[#142c4c]">{value.toLocaleString()}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>)}</div>
      <section className="overflow-x-auto rounded-2xl border bg-white p-5"><h2 className="text-lg font-black text-[#142c4c]">Offer performance</h2>
        <table className="mt-3 w-full min-w-[320px] text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="py-2">Offer</th><th className="px-2">Shown</th><th className="px-2">Clicks</th></tr></thead>
        <tbody>{results.map(result => <tr key={result} className="border-b border-slate-100"><th scope="row" className="py-3 font-semibold">{offers[result].name}</th><td className="px-2">{count('business_growth_result', result)}</td><td className="px-2">{count('business_growth_cta', result)}</td></tr>)}</tbody></table>
      </section>
      <section className="rounded-2xl border bg-white p-5"><h2 className="text-lg font-black text-[#142c4c]">Answer breakdown</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">{questions.map(q => <div key={q.id}><h3 className="text-sm font-bold text-[#142c4c]">{q.title}</h3><ul className="mt-2 space-y-2 text-sm">{q.options.map(a => <li key={a.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 text-slate-700"><span>{a.label}</span><strong>{count('business_growth_answer', q.id + ':' + a.id)}</strong></li>)}</ul></div>)}</div>
      </section>
      <p className="text-sm text-slate-600">Recommendations use fixed, reviewable rules today. Use these totals alongside the conversion dashboard to decide which questions or offers to test. No automatic price changes or marketing messages are triggered.</p>
    </>}
  </div></main><Footer/></>;
}
