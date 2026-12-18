// Explicit one-off research on the existing Florida selection. No email delivery.
import { sqlOne as one, sqlBatch as batch, database } from "../db/runtime.ts";
import { data, settings, log, live, releaseId } from "../lib/outreach/server.mjs";
import { central } from "../lib/outreach/schedule.mjs";
import { enrollment, matchesPolicy, pool } from "../lib/outreach/automation.mjs";
import { checkSites, siteEvent } from "../lib/outreach/prospects.mjs";
const clock=central();
const today = () => process.env.VERCEL_PROJECT_ID === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC" &&
  clock.date === "2026-12-18" && central().date === clock.date && clock.allowed &&
  process.argv[2]==="--research" && live("prospecting", clock.campaign);
if (!today()) throw Error("Only for December 18 production research.");
try {
  const policy=await enrollment();
  const {n:sent}=await one("SELECT count(*) n FROM crm_job WHERE sent>=?",[clock.midnight]);
  const {n:pilot}=await one("SELECT count(*) n FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE c.id=? AND c.state='running' AND j.state='pending' AND j.attempts=0 AND json_extract(c.value,'$.sandbox')=0",[releaseId()]);
  const d=await data();
  const initial=await pool(d);
  const {pending}=initial;
  const started=Date.now();
  const reasons={};
  let checked=0, available=initial.ready.length;
  console.log("DEC18_START "+JSON.stringify({sent,pilot,available,pending:pending.length}));
  while (available<20-sent-pilot && checked<pending.length && Date.now()-started<540000 && today()) {
    const cfg=await settings();
    const enabled=await one("SELECT json_extract(value,'$.enabled') enabled FROM crm_config WHERE id=3");
    if (!enabled?.enabled || cfg.paused || !matchesPolicy(cfg,policy)) break;
    const next=pending.slice(checked,checked+25);
    const rows=(await Promise.all(Array.from({length:5},(_,i)=>checkSites(next.slice(i*5,i*5+5))))).flat();
    await batch([...rows.map(r=>log("scheduler",siteEvent,r.id,r.detail)),log("scheduler","Automatic website checks","",String(rows.length))]);
    checked+=rows.length;
    for (const r of rows) {
      const reason=JSON.parse(r.detail).issue || "Matched";
      reasons[reason]=(reasons[reason]||0)+1;
    }
    available=(await pool(d)).ready.length;
    console.log("DEC18_CHECK "+JSON.stringify({checked,available,reasons}));
  }
  console.log("DEC18_VERIFIED "+JSON.stringify({checked,available:(await pool(await data())).ready.length,sent,pilot}));
} finally { database().close() }
