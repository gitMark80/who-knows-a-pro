"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import "./studio.css";
const api = async (body) => {
  const r=await fetch("/api/website-studio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if (r.status===403) throw new Error("Sign in at /admin.");
  const v=await r.json();
  if (!r.ok) throw new Error(v.error || "Request failed.");
  return v;
};
const date=(n)=>n?new Date(n).toLocaleString():"—";
function DesignControls({row,options,busy,asOf,run,images}) {
  const [family,setFamily]=useState(row.designFamily||"auto");
  function change(next) {
    const active=row.expires>asOf;
    if (active&&!window.confirm("This draft has an active share link. The same link will show the updated design. Continue?")) return;
    run({op:"redesign",id:row.id,family:next?"auto":family,next,revision:row.revision,confirm:active});
  }
  return <div className="st-design">
    <div><strong>{row.designLabel}</strong><small>{row.designVariant?" · Variation "+row.designVariant+" of 24":" · Upgrade available"}</small></div>
    <div className="st-actions"><select aria-label={"Design style for "+row.name} value={family} onChange={e=>setFamily(e.target.value)} disabled={busy}>
      <option value="auto">Automatic (trade recommended)</option>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
    </select><button disabled={busy} onClick={()=>change(false)}>Apply style</button><button disabled={busy} onClick={()=>change(true)}>{row.designFamily?"Next variation":"Upgrade design"}</button></div>
    <small>Review the result before sharing. The preview URL, expiration and page opens stay unchanged.</small>
    <div className="st-actions"><button disabled={busy||!images?.ready||!row.designFamily||images.dayUsed>=images.dayLimit||images.monthUsed>=images.monthLimit} onClick={()=>{
      const active=row.expires>asOf;
      if(window.confirm("Generate one OpenAI photo using your API credits? "+(active?"The active share link will display the new image. ":"")+"This is illustrative AI imagery, not the business’s actual work."))run({op:"hero",id:row.id,revision:row.revision,confirm:true});
    }}>{row.imageAt?"Regenerate OpenAI photo":"Generate OpenAI photo"}</button><small>{row.imageAt?"AI photo attached":row.imageState==="running"?"Image request in progress":row.imageState?"Last image request: "+row.imageState:"Original illustration"}</small></div>
    {!row.designFamily&&<small>Upgrade this original design before generating a photo.</small>}
    {row.imageAt&&<small>Changing the layout keeps the existing generated photo. Regenerate only if needed.</small>}
  </div>;
}
export default function Studio() {
  const [d,setD]=useState(null),[q,setQ]=useState(""),[filter,setFilter]=useState(""),[offset,setOffset]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[share,setShare]=useState(null);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let current=true;
    api({op:"read",q:filter,offset}).then(
      (value)=>{if(current){setD(value);setError("");}},
      (e)=>{if(current)setError(e.message);},
    );
    return ()=>{current=false;};
  },[filter,offset,refresh]);
  async function run(body) {
    setBusy(true);setError("");setNotice("");
    try {
      const result=await api(body);
      if (result.path) {
        const link=new URL(result.path,window.location.origin).href;
        setShare({id:body.id,link,expires:result.expires});
        setNotice("Private share link created. Copy it now; creating another link for this business revokes this one.");
      } else if (body.op==="generate" || body.op==="batch") setNotice(result.generated+" draft(s) generated.");
      else if(body.op==="hero")setNotice("OpenAI photo generated. Review the website before sharing.");
      else if(body.op==="automaticImages")setNotice(body.enabled?"Automatic OpenAI photos enabled.":"Automatic OpenAI photos paused.");
      else if(body.op==="redesign")setNotice("Design updated: "+result.designLabel+" · variation "+result.designVariant+". Review the website before sharing.");
      else if(body.op==="revoke"){if(share?.id===body.id)setShare(null);setNotice("Share link revoked.");}
      else setNotice(body.enabled?"Daily generation enabled.":"Daily generation paused.");
      setRefresh((n)=>n+1);
    } catch(e){setError(e.message);}
    finally {setBusy(false);}
  }
  return <main className="studio">
    <header className="st-head"><Link href="/admin/outreach">← Sales & outreach</Link><span>WHO KNOWS A PRO · PRIVATE WORKSPACE</span></header>
    <section className="st-intro"><div><p className="st-kicker">Website development</p><h1>Website Studio</h1><p>Six trade-specific design styles, 24 variations per style, and private previews. Generate automatically or customize a draft before sharing.</p></div><button className="st-primary" disabled={busy||!d||!d.candidateCount} onClick={()=>run({op:"batch",q:filter})}>Generate next 10 drafts</button></section>
    {error&&<p className="st-error" role="alert">{error}</p>}{notice&&<p role="status" className="st-notice">{notice}</p>}
    {share&&<section className="st-panel"><h2>Copy the private preview link</h2><p>Anyone with this link can view the concept until {date(share.expires)}. Share only with the intended business. Do not publish it.</p><input readOnly aria-label="Private share link" value={share.link} onFocus={(e)=>e.target.select()}/><div className="st-actions"><button onClick={async()=>{try{await navigator.clipboard.writeText(share.link);setNotice("Link copied.");}catch{setNotice("Select the link and copy it manually.");}}}>Copy link</button><a href={share.link} target="_blank" rel="noreferrer">Open shared preview</a><button onClick={()=>setShare(null)}>Close</button></div></section>}
    {!d&&!error&&<p>Loading website leads…</p>}
    {d&&<>
      <div className="st-stats"><div><small>Website candidates</small><strong>{d.candidateCount}</strong></div><div><small>Generated drafts</small><strong>{d.totalDrafts}</strong></div><div><small>Active share links</small><strong>{d.active}</strong></div></div>
      <section className="st-panel st-auto"><div><h2>Daily automatic generation</h2><p>Up to 10 new drafts at 8 a.m. Central, Monday–Saturday. Pensacola-area opportunities first, then the rest of Florida. Never sends emails or creates share links.</p><small>{d.last?"Last run: "+d.last.day+" · "+d.last.generated+" drafts":"No scheduled run recorded"}</small></div><button disabled={busy||!d.schedulerAvailable} onClick={()=>run({op:"automatic",enabled:!d.automatic})}>{d.automatic?"Pause daily generation":"Enable daily generation"}</button>{!d.schedulerAvailable&&<small>Available only on the primary production deployment.</small>}</section>
      <section className="st-panel st-auto"><div><h2>OpenAI website photos</h2><p>Generate a unique illustrative hero photo for each business. API credits are used for each request; the original illustration remains if generation fails. Automatic mode processes unshared modern drafts, Monday–Saturday in the morning.</p><p><strong>{d.images.dayUsed} / {d.images.dayLimit}</strong> requests today · <strong>{d.images.monthUsed} / {d.images.monthLimit}</strong> this month. Failed or uncertain requests count toward the limits. These are request caps, not a dollar budget.</p><small>{d.images.ready?d.images.model+" · "+d.images.quality+" quality":"Connect OPENAI_API_KEY in Vercel production to enable images."}</small></div><button disabled={busy||(!d.images.ready&&!d.images.automatic)} onClick={()=>{if(d.images.automatic||window.confirm("Enable paid OpenAI photo generation for eligible unshared drafts? This uses API credits, up to 10 requests a day and 200 a month."))run({op:"automaticImages",enabled:!d.images.automatic});}}>{d.images.automatic?"Pause automatic photos":"Enable automatic photos"}</button></section>
      <form className="st-search" onSubmit={(e)=>{e.preventDefault();setOffset(0);setFilter(q.trim());setRefresh((n)=>n+1);}}><input aria-label="Search business, city or category" placeholder="Search business, city or category" value={q} onChange={(e)=>setQ(e.target.value)}/><button>Search</button><button type="button" onClick={()=>{setQ("");setFilter("");setOffset(0);setRefresh((n)=>n+1);}}>Clear</button></form>
      <section className="st-panel"><h2>Website opportunities</h2><p>Missing, social-only or manually flagged websites. Search to find a specific business even if no problem has been recorded. Existing website issues can be marked in Website Development Leads.</p>{!d.candidates.length&&<p>No matching candidates.</p>}
      {d.candidates.map(c=><article className="st-record" key={c.id}><div><strong>{c.name}</strong><p>{c.city}, {c.state} · {c.category}</p><small>{c.flags.join(" · ")||"No recorded website issue"} · Score {c.score}/100</small></div><button disabled={busy} onClick={()=>run({op:"generate",id:c.id})}>Generate website</button></article>)}
      {d.candidateCount>d.candidates.length&&<small>Showing the first {d.candidates.length}. Narrow the search or generate a batch to see more.</small>}</section>
      <section className="st-panel"><h2>Generated website drafts</h2><p>Choose a style or try another variation. Designs use directory identity and category information, original illustrations and clearly labeled sample service ideas. No copied assets, invented credentials or live forms. Share links expire after 30 days.</p>{!d.drafts.length&&<p>No drafts in this view.</p>}
      {d.drafts.map(r=><article key={r.id} className="st-record st-draft"><div><strong>{r.name}</strong><p>{r.city}, {r.state} · {r.category}</p><small>{r.expires>d.asOf?"Shared · Expires "+date(r.expires):r.sharedAt?"Inactive link":"Private draft"} · {r.views} page opens (may include email scanners)</small></div><div className="st-actions"><a href={"/api/website-studio/draft/"+encodeURIComponent(r.id)} target="_blank" rel="noreferrer">Review website</a><button disabled={busy} onClick={()=>{if(window.confirm("Have you reviewed this unofficial concept? Creating a share link makes it accessible to anyone with the URL for 30 days and revokes any previous link."))run({op:"share",id:r.id,confirm:true});}}> {r.expires>d.asOf?"Rotate share link":"Create share link"}</button>{r.expires>d.asOf&&<button disabled={busy} onClick={()=>run({op:"revoke",id:r.id})}>Revoke</button>}</div><DesignControls key={r.revision} row={r} options={d.designOptions} busy={busy} asOf={d.asOf} run={run} images={d.images}/></article>)}
      <div className="st-actions"><button disabled={!offset||busy} onClick={()=>setOffset(Math.max(0,offset-40))}>Previous</button><small>{Math.floor(offset/40)+1}</small><button disabled={offset+40>=d.draftCount||busy} onClick={()=>setOffset(offset+40)}>Next</button></div></section>
    </>}
  </main>;
}
