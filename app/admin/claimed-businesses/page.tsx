import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentAdminEmail } from '@/db/auth';
import { getClaimReport } from '@/db/claimed-businesses';
import ClaimsView from './claims-view';
export const dynamic='force-dynamic';
export const metadata: Metadata={title:'Claimed businesses',robots:{index:false,follow:false}};
export default async function ClaimedBusinessesPage() {
  if (!await currentAdminEmail()) redirect('/admin');
  let report:Awaited<ReturnType<typeof getClaimReport>> | null=null;
  try {report=await getClaimReport();} catch { /* unavailable is not zero */ }
  return <main className="min-h-screen bg-[#f5f7fa] px-4 py-8 text-[#142c4c] sm:px-8">
    <div className="mx-auto max-w-6xl">
      <nav className="mb-5 flex flex-wrap items-center gap-4 text-sm font-bold">
        <Link className="underline" href="/admin/outreach">Email dashboard</Link>
        <Link className="underline" href="/admin">Admin home</Link>
      </nav>
      <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Private sales dashboard</p>
      <h1 className="mb-2 mt-2 text-3xl font-black sm:text-4xl">Claimed businesses</h1>
      <p className="mb-6 text-sm text-slate-600">See which business owners have taken ownership of their listings and where they are listed.</p>
      {report ? <ClaimsView report={report}/> : <div role="alert" className="rounded-xl border border-slate-200 bg-white p-5">Claim records are currently unavailable. Refresh the page or check the production database connection.</div>}
    </div>
  </main>;
}
