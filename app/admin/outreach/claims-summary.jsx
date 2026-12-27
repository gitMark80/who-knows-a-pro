"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
export default function ClaimsSummary(){
  const [summary,setSummary]=useState(null);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    let active=true;
    const update=async()=>{
      try{
        const r=await fetch("/api/admin/claimed-businesses",{cache:"no-store"});
        if(!r.ok)throw Error("Unavailable");
        const result=await r.json();
        if(active){setSummary(result);setUnavailable(false);}
      }catch{if(active){setSummary(null);setUnavailable(true);}}
    };
    update();
    const poll=setInterval(()=>{if(!document.hidden)update();},60000);
    return()=>{active=false;clearInterval(poll);};
  },[]);
  return <article>
    <h2>Claimed businesses</h2>
    <div className="o-grid">
      <article><small>Total claimed</small><strong>{summary?.total ?? "—"}</strong></article>
      <article><small>First recorded today</small><strong>{summary?.today ?? "—"}</strong></article>
      <article><small>First recorded in last 30 days</small><strong>{summary?.last30 ?? "—"}</strong></article>
    </div>
    <p>{unavailable?"Claim totals are currently unavailable.":summary?"Verified ownership, not form submissions. Each business is counted once.":"Checking claim records…"}</p>
    <Link href="/admin/claimed-businesses" className="font-bold underline">View claimed businesses by location and category</Link>
  </article>;
}
