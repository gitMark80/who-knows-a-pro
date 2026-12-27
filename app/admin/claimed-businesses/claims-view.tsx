'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import type {getClaimReport} from '@/db/claimed-businesses';
type Report=Awaited<ReturnType<typeof getClaimReport>>;
type Breakdown=Report['cities'];
const date=(n:number|null)=>n?new Date(n).toLocaleDateString('en-US',{timeZone:'America/Chicago',year:'numeric',month:'short',day:'numeric'}):'Not recorded';
const tier=(s:string)=>s==='featured'?'Featured':s==='enhanced'?'Enhanced':s==='sponsored'?'Sponsored':'Free';
function BreakdownPanel({title,items,onSelect,selected}:{title:string;items:Breakdown;onSelect:(key:string)=>void;selected:string}) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5">
    <h2 className="mb-4 text-xl font-black">{title}</h2>
    {!items.length&&<p className="text-sm text-slate-500">No claimed businesses yet.</p>}
    <div className="max-h-72 space-y-2 overflow-y-auto">
      {items.map(item=><button type="button" key={item.key} aria-pressed={selected===item.key}
        onClick={()=>onSelect(selected===item.key?'':item.key)}
        className={'relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-lg border p-3 text-left text-sm '+(selected===item.key?'border-[#142c4c]':'border-slate-100')}>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-slate-100" style={{width:(100*item.count/(items[0]?.count||1))+'%'}}/>
        <span className="relative font-semibold">{item.label}</span><strong className="relative tabular-nums">{item.count}</strong>
      </button>)}
    </div>
  </article>;
}
export default function ClaimsView({report}:{report:Report}) {
  const router=useRouter();
  const [city,setCity]=useState('');
  const [category,setCategory]=useState('');
  const [search,setSearch]=useState('');
  const [page,setPage]=useState(0);
  const rows=report.businesses.filter(b=>b.placements.some(p=>(!city||p.region===city)&&(!category||p.trade===category))
    &&(!search.trim()||b.name.toLowerCase().includes(search.trim().toLowerCase())));
  const pageSize=25, maxPage=Math.max(0,Math.ceil(rows.length/pageSize)-1), current=Math.min(page,maxPage);
  const changeCity=(v:string)=>{setCity(v);setPage(0);};
  const changeCategory=(v:string)=>{setCategory(v);setPage(0);};
  return <>
    <section className="grid gap-3 sm:grid-cols-3">
      {[['Total claimed businesses',report.total],['First recorded claims today',report.today],['First recorded claims · last 30 days',report.last30]].map(([label,value])=>
        <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-4xl font-black tabular-nums">{value}</p><p className="mt-2 text-sm font-semibold text-slate-600">{label}</p></article>)}
    </section>
    <div className="my-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
      <span>One count per currently claimed, approved public business. Test listings excluded.</span>
      <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-bold" onClick={()=>router.refresh()}>Refresh</button>
    </div>
    <section className="grid gap-4 md:grid-cols-2">
      <BreakdownPanel title="By city" items={report.cities} selected={city} onSelect={changeCity}/>
      <BreakdownPanel title="By service category" items={report.categories} selected={category} onSelect={changeCategory}/>
    </section>
    <p className="my-3 text-xs text-slate-600">Breakdowns use owned listing locations/categories. A business with more than one claimed placement can appear in multiple groups, but counts once in the total. Click a group to filter the list.</p>
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-xl font-black">Business details</h2>
      <div className="my-4 grid gap-3 md:grid-cols-3">
        <label className="text-sm font-semibold">Business name<input className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Search businesses"/></label>
        <label className="text-sm font-semibold">City<select className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" value={city} onChange={e=>changeCity(e.target.value)}><option value="">All cities</option>{report.cities.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>
        <label className="text-sm font-semibold">Category<select className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" value={category} onChange={e=>changeCategory(e.target.value)}><option value="">All categories</option>{report.categories.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>
      </div>
      <p className="mb-3 text-sm text-slate-600">{rows.length} matching businesses</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="p-3">Business</th><th className="p-3">Location / category</th><th className="p-3">Membership</th><th className="p-3">First recorded claim</th></tr></thead>
        <tbody>{rows.slice(current*pageSize,(current+1)*pageSize).map(b=><tr key={b.slug} className="border-b border-slate-100 align-top">
          <td className="p-3 font-bold"><Link className="underline decoration-slate-300" href={'/business/'+encodeURIComponent(b.slug)}>{b.name}</Link></td>
          <td className="p-3">{b.placements.map(p=><div key={p.region+'|'+p.trade} className="mb-2"><strong>{p.city}</strong><div className="text-slate-600">{p.category}{p.location&&p.location!==p.city?' · '+p.location:''}</div></div>)}</td>
          <td className="p-3">{tier(b.tier)}</td><td className="p-3 whitespace-nowrap">{date(b.firstVerifiedAt)}</td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length&&<p className="py-6 text-center text-sm text-slate-500">No claimed businesses match this view.</p>}
      {rows.length>pageSize&&<div className="mt-4 flex items-center justify-between gap-2 text-sm"><button disabled={!current} onClick={()=>setPage(current-1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><span>{current+1} / {maxPage+1}</span><button disabled={current>=maxPage} onClick={()=>setPage(current+1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div>}
      <p className="mt-4 text-xs text-slate-500">{report.unknownDate} currently claimed businesses have no recorded verification date. They are included in the total, not the recent date counts. Dates are first recorded server verification events, not submission dates or repeat sign-ins.</p>
      <Link href="/admin#claim-reviews" className="mt-4 inline-block text-sm font-bold underline">Review pending claim requests separately</Link>
    </section>
  </>;
}
