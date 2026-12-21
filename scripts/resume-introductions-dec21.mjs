// One-time operations command. No delivery or approval calls. A standard
// build, a preview or a subsequent day's deployment cannot execute it.
import { sqlOne as one, database } from "../db/runtime.ts";
import { action, dashboard } from "../lib/outreach/server.mjs";
import { bavimailMailbox } from "../lib/outreach/bavimail.mjs";
import { central, maximum, nextMorning } from "../lib/outreach/schedule.mjs";
import { config as deployment } from "../vercel.ts";

const clock=central();
if (process.env.VERCEL_ENV!=="production" || process.env.VERCEL_PROJECT_ID!=="prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC" ||
    process.env.VERCEL_GIT_COMMIT_REF!=="codex/resume-introductions-20261221" ||
    process.argv[2]!=="--resume" || clock.date!=="2026-12-21" || !clock.research ||
    deployment.crons.length!==2 || maximum!==20) throw Error("Invalid operating window");

let phase="initial";
const scope={f:{type:"prospecting",state:"FL"}};
function verify(view) {
  const a=view.automation;
  if (!a?.configured || !a.ready || view.cfg.limit!==maximum || a.limit!==maximum ||
      !view.preparation?.enabled || !view.providerReady) throw Error("Review settings");
  return a;
}
try {
  phase="policy";
  const view=await dashboard(scope);
  const initial=verify(view);
  phase="suppression";
  const b=await one(`SELECT count(distinct j.email) bounces, count(distinct b.email) blocked
    FROM crm_job j LEFT JOIN crm_block b ON b.email=j.email WHERE j.state='bounced'`);
  const previous=await one(`SELECT count(*) n FROM crm_job j JOIN crm_campaign c ON c.id=j.campaign
    WHERE c.state='running' AND j.state='pending' AND j.campaign LIKE 'fl-daily-%' AND j.campaign<?`,[clock.campaign]);
  const open=await one("SELECT count(*) n FROM crm_job WHERE state='sending' OR (state='pending' AND attempts>0 AND sent IS NULL)");
  const recent=await one("SELECT count(*) n FROM crm_log WHERE event IN ('bounced','complained','failed') AND at>?",[Date.now()-86400000]);
  console.log("RESUME_REVIEW "+JSON.stringify({blocked:b.blocked,bounces:b.bounces,stale:previous.n,unresolved:open.n,recent:recent.n,
    available:initial.available,queued:initial.queued,sent:initial.sent,priorBouncePause:initial.issue==="Two bounces in 24 hours"}));
  if (b.bounces!==2 || b.blocked!==b.bounces || recent.n || open.n) throw Error("Review delivery history");
  phase="provider";
  await bavimailMailbox();
  if (view.cfg.paused) {
    phase="concurrency";
    const changed=await one("SELECT 1 FROM crm_log WHERE event IN ('Emergency stop','Delivery safety pause','settings') AND at>=? LIMIT 1",
      [Date.parse("2026-12-21T13:48:15Z")]);
    if (changed || !central().research || initial.issue!=="Two bounces in 24 hours") throw Error("Review newer settings");
    phase="settings";
    await action({op:"settings",cfg:{...view.cfg,paused:false},version:view.version},"operator-resume-20261221");
  }
  phase="readback";
  const updated=await dashboard(scope), a=verify(updated);
  if (updated.cfg.paused) throw Error("Still paused");
  console.log("RESUME_READY "+JSON.stringify({active:true,paused:updated.cfg.paused,limit:a.limit,blocked:b.blocked,queued:a.queued,
    available:a.available,sent:a.sent,preparation:updated.preparation.enabled,lastResearch:a.lastResearch,next:new Date(nextMorning()).toISOString()}));
} catch (err) {
  console.log("RESUME_HELD "+phase+" "+err.name);
  process.exitCode=1;
} finally {
  database().close();
}
