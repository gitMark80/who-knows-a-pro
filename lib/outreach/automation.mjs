import { randomUUID } from "node:crypto";
import { config, sqlAll as all, sqlOne as one, sqlBatch as batch } from "@/db/runtime";
import { day, home, validEmail, subject, focusCategories, introductionNote } from "./model.mjs";
import { prospects, siteEvent, stamp, checkSites } from "./prospects.mjs";
import { site } from "./site-check.mjs";
import { channel } from "./provider.mjs";
import { automaticPolicy, central, maximum, nextMorning } from "./schedule.mjs";

export const automatic = () => config("B2B_AUTOMATION") === automaticPolicy &&
  config("VERCEL_ENV") === "production" && config("CRM_ENABLED") === "true";
const market = { type:"prospecting", state:"FL", claim:"no", history:"no" };
const cities = ["Pensacola","Gulf Breeze","Pace","Cantonment","Milton","Perdido Key","Navarre",
  "Fort Walton Beach","Crestview","Destin","Grayton Beach","Panama City Beach","Panama City",
  "Tallahassee","Jacksonville","Tampa","Clearwater","St. Petersburg","Orlando","Sarasota",
  "Fort Myers","West Palm Beach","Naples","Fort Lauderdale","Miami"];
const index = (arr,v) => arr.includes(v) ? arr.indexOf(v) : arr.length;
const rank = p => 100 * index(cities,p.city) + index(focusCategories,p.category);
const nearest = c => c.places.filter(p=>p.state==="FL").sort((a,b)=>rank(a)-rank(b))[0];
const statement = (sql,...args) => ({sql,args});
export const policyDigest = cfg => stamp([automaticPolicy, cfg.templates.prospecting,
  channel("prospecting").fingerprint, config("OUTREACH_ADDRESS")]);
export const enrollment = async () => JSON.parse((await one("SELECT value FROM crm_config WHERE id=4"))?.value || "{}");
export function matchesPolicy(cfg,policy) {
  return automatic() && policy.digest === policyDigest(cfg) &&
    cfg.templates.prospecting?.length === 1 && cfg.templates.prospecting[0][0]===0 &&
    cfg.templates.prospecting[0][1]===subject && !cfg.templates.prospecting[0][4] &&
    Number.isInteger(cfg.limit) && cfg.limit>0;
}
// The simple resume button only reverses an ordinary operator pause.
export const unresolvedDelivery = `EXISTS(SELECT 1 FROM crm_job j WHERE j.state='sending'
  OR (j.sent IS NULL AND (j.attempts>0 AND j.state='pending' OR
    EXISTS(SELECT 1 FROM crm_log l WHERE l.job=j.id AND l.event='attempt'))))`;
export async function resumeBlock(policy) {
  if (!policy.digest || !Number.isFinite(policy.at)) return "Initial setup is not complete.";
  const row = await one(`SELECT
    EXISTS(SELECT 1 FROM crm_log WHERE event='Delivery safety pause' AND at>=?) safety,
    EXISTS(SELECT 1 FROM crm_log WHERE event='Emergency stop' AND at>=?) manual,
    ${unresolvedDelivery} uncertain`, [policy.at,policy.at]);
  if (row.safety || row.uncertain) return "Review the delivery history and resolve the safety issue before resuming.";
  if (!row.manual) return "Check the original setup or pause in Advanced settings.";
  return null;
}
export async function summary(cfg,live,d) {
  if (!automatic()) return null;
  const clock = central();
  const [policy, activity, research, issue, candidates, queued, confirmations, prep, gate, recent] = await Promise.all([
    enrollment(),
    one("SELECT count(*) sent FROM crm_job WHERE sent>=?",[clock.midnight]),
    one("SELECT max(at) at FROM crm_log WHERE event='Automatic website checks'"),
    one("SELECT detail,at FROM crm_log WHERE event='Delivery safety pause' ORDER BY at DESC LIMIT 1"),
    pool(d),
    one(`SELECT count(*) n FROM crm_job j JOIN crm_campaign c ON c.id=j.campaign
      WHERE c.state='running' AND j.state='pending' AND json_extract(c.value,'$.sandbox')=0
      AND (json_extract(c.value,'$.firstBatch')=1 OR c.id=?)`,[clock.campaign]),
    one(`SELECT count(DISTINCT j.id) n FROM crm_job j JOIN crm_log l ON l.job=j.id
      WHERE j.sent>=? AND l.event='delivered'`,[clock.midnight]),
    one("SELECT value FROM crm_config WHERE id=3"),
    one("SELECT detail FROM crm_log WHERE event='Delivery gate blocked' AND at>=? ORDER BY at DESC LIMIT 1",[clock.midnight]),
    all(`SELECT j.id,j.business,j.sent,j.state,
      EXISTS(SELECT 1 FROM crm_log l WHERE l.job=j.id AND l.event='delivered') delivered
      FROM crm_job j WHERE j.sent IS NOT NULL ORDER BY j.sent DESC LIMIT 10`),
  ]);
  return { available:candidates.ready.length, queued:queued.n, configured:!!policy.digest, ready:live && matchesPolicy(cfg,policy),
    limit:Math.min(maximum,cfg.limit), sent:activity.sent, lastResearch:research.at,
    issue:cfg.paused && issue?.at>=policy.at ? issue.detail : null, next:clock.dispatch ? null : nextMorning(),
    allowed:clock.allowed, dispatch:clock.dispatch, date:clock.date,
    confirmed:confirmations.n, researchEnabled:!prep || JSON.parse(prep.value).enabled===true,
    blocker:gate?.detail || null,
    resumeBlocked:cfg.paused ? await resumeBlock(policy) : null,
    recent:recent.map(j=>({id:j.id,name:d.groups.get(j.business)?.name || j.business,
      sent:j.sent,state:j.state,delivered:!!j.delivered})) };
}

// This pool is separate from manual address reviews and marketing subscriptions.
// Require positive site evidence and a unique same-domain public contact. Never
// convert a guess, a test approval, or a manual exception into eligibility.
export async function pool(d, own = "", now = Date.now()) {
  const [history, used, prior] = await Promise.all([
    all("SELECT at,detail FROM crm_log WHERE event=? AND at>?",[siteEvent,now-14*day]),
    all(`SELECT j.business,j.email FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id
      WHERE j.campaign<>? AND (c.state IN ('draft','running','paused') OR j.attempts>0 OR
        j.sent IS NOT NULL OR j.state IN ('stopped','failed','reply','bounced','complained','unsubscribe')
        OR json_extract(c.value,'$.sandbox')=0)`,[own]),
    all("SELECT DISTINCT business FROM crm_log WHERE event=?",[siteEvent]),
  ]);
  const seen = new Set(prior.map(x=>x.business));
  const {pending,ready} = prospects(d,market,history,used,now);
  const allowed = c => !c.b2b && !c.bound && !c.permissionAt && !c.next &&
    !c.permissionEditedAt && !c.reviewInvalidatedAt && !c.notes && !(c.issues?.length) &&
    c.places.every(p=>p.state==="FL") && !/[\r\n<>]/.test(c.name) && c.name.length<=150;
  const ordered = (a,b)=>rank(a)-rank(b) || a.id.localeCompare(b.id);
  const matches = [];
  for (const item of ready) {
    const c = d.groups.get(item.id);
    if (!allowed(c) || !validEmail(item.email) || !item.basis ||
        item.profile !== home+"/business/"+encodeURIComponent(c.id) ||
        !site(item.source) || site(item.source)!==site(c.website) ||
        /^(?:test|example|sample|donotreply|invalid|placeholder|yourname|user)@/i.test(item.email))
      continue;
    const place = nearest(c);
    matches.push({...item, basis:introductionNote({...c,...item},place), city:place.city, category:place.category, slug:place.slug,
      website:c.website, revision:c.revision, claimed:false, state:"FL"});
  }
  return {ready:matches.sort(ordered),pending:pending.filter(({c})=>allowed(c))
    .sort((a,b)=>Number(seen.has(a.c.id))-Number(seen.has(b.c.id)) ||
      rank(nearest(a.c))-rank(nearest(b.c)) ||
      Number(!a.c.email)-Number(!b.c.email) || a.c.id.localeCompare(b.c.id))};
}

export async function research(d,log,inspect) {
  const clock = central();
  if (!automatic() || !clock.research) return {checked:0};
  const [lock] = await batch([log("scheduler","Research window","","","","","fl-check-"+clock.slot)]);
  if (!lock.rowsAffected) return {checked:0};
  const {ready,pending} = await pool(d);
  if (ready.length>=maximum || !pending.length) return {checked:0,available:ready.length};
  const results = await checkSites(pending,inspect,20);
  await batch([...results.map(r=>log("scheduler",siteEvent,r.id,r.detail)),
    log("scheduler","Automatic website checks","",String(results.length))]);
  return {checked:results.length};
}

export async function buildBatch(d,cfg,policy,log) {
  const clock=central(), id=clock.campaign;
  if (cfg.paused || !clock.dispatch || !matchesPolicy(cfg,policy)) return;
  // A single immutable audience for the entire local day, even across repeated cron calls.
  if (await one("SELECT 1 FROM crm_campaign WHERE id=?",[id])) return;
  const {ready}=await pool(d);
  const {n}=await one("SELECT count(*) n FROM crm_job WHERE sent>=? OR locked>=?",
    [clock.midnight,clock.midnight]);
  const list=ready.slice(0,Math.max(0,Math.min(maximum,cfg.limit)-n));
  if (!list.length) {
    await batch([log("scheduler","No eligible introductions","",clock.date,"","","empty-"+id)]);
    return;
  }
  const now=Date.now();
  const ch=channel("prospecting");
  const spec={ f:{...market,ids:list.map(x=>x.id)}, automatic:automaticPolicy,
    name:"Florida introductions · "+clock.date, start:now, sandbox:false, count:list.length,
    route:ch.label, from:ch.sender, provider:ch.fingerprint, address:config("OUTREACH_ADDRESS"),
    steps:cfg.templates.prospecting, offer:null, policy:policy.digest,
    digest:stamp([id,policy.digest,list]), duplicates:0, skipped:0 };
  const rows=list.map(x=>statement(`INSERT INTO crm_job(id,campaign,business,email,step,variant,due,state,snapshot)
    VALUES(?,?,?,?,0,'A',?,'pending',?)`,randomUUID(),id,x.id,x.email,now,JSON.stringify(x)));
  await batch([
    statement(`INSERT INTO crm_campaign SELECT ?, 'running', ?, ? WHERE
      EXISTS (SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused')=0)
      AND EXISTS(SELECT 1 FROM crm_config WHERE id=4 AND json_extract(value,'$.digest')=?)`,
      id,JSON.stringify(spec),now,policy.digest),
    statement(`INSERT INTO crm_log(id,at,actor,campaign,event,detail)
       VALUES(?,CASE WHEN EXISTS(SELECT 1 FROM crm_campaign WHERE id=?) THEN ? ELSE NULL END,
        'scheduler',?,'Scheduled introductions',?)`,"schedule-"+id,id,now,id,String(list.length)),
    ...rows,
  ]);
}

export async function automaticMatches(d,scope) {
  const {ready}=await pool(d,scope);
  return new Map(ready.map(x=>[x.id,x]));
}
export function sameMatch(row,j,snap,spec,policy,cfg) {
  return !!row && j.email===row.email && j.step===0 && j.variant==="A" &&
    j.campaign===central().campaign && spec.automatic===automaticPolicy &&
    spec.policy===policy.digest && matchesPolicy(cfg,policy) &&
    stamp(spec.steps)===stamp(cfg.templates.prospecting) && spec.count<=maximum &&
    !spec.offer && spec.f.type==="prospecting" && spec.f.ids.includes(j.business) &&
    stamp(row)===stamp(snap);
}

export const pauseStatements=(reason,log)=>[
  statement("UPDATE crm_config SET value=json_set(value,'$.paused',json('true')) WHERE id=1"),
  log("scheduler","Delivery safety pause","",reason),
];
export async function pause(reason,log) {
  await batch(pauseStatements(reason,log));
}
