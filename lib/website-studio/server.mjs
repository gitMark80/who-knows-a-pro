import { randomUUID } from "node:crypto";
import { config, sqlAll, sqlOne, sqlRun, sqlBatch } from "@/db/runtime";
import { data } from "@/lib/outreach/server.mjs";
import { candidates, eligible, candidateSummary, makeSnapshot, digest, newToken, lifetime, maxBatch, tokenPattern, centralDay } from "./core.mjs";
import { chooseDesign, designInfo, designOptions, validDesign } from "./designs.mjs";
import { imageModel, imageQuality, imagePeriod, dayLimit, monthLimit, validHero, requestHero, ImageFailure } from "./images.mjs";

export function enabled() {
  return config("CRM_ENABLED") === "true" &&
    (config("VERCEL_ENV") !== "preview" || config("WEBSITE_STUDIO_ISOLATED_TEST") === "yes");
}
export function liveScheduler() {
  return enabled() && config("VERCEL_ENV") === "production" &&
    config("VERCEL_PROJECT_ID") === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC";
}
const assertEnabled = () => { if (!enabled()) throw new RangeError("Website Studio requires an enabled CRM and an isolated database for preview testing."); };
const draftRows = () => sqlAll("SELECT d.business,d.snapshot,d.created,d.updated,d.expires,d.shared_at,d.views,d.last_view,h.created AS image_at,(SELECT a.state FROM studio_image_attempt a WHERE a.business=d.business ORDER BY a.started DESC,a.id DESC LIMIT 1) AS image_state FROM studio_draft d LEFT JOIN studio_hero h ON h.business=d.business ORDER BY d.created DESC,d.business");
const metadata = (r) => {
  const snapshot = JSON.parse(r.snapshot);
  return { id:r.business, ...snapshot, ...designInfo(snapshot), revision:digest(r.snapshot), imageAt:r.image_at, imageState:r.image_state, created:r.created, updated:r.updated, expires:r.expires, sharedAt:r.shared_at, views:r.views, lastView:r.last_view };
};
const ids = (rows) => new Set(rows.map((r) => r.business));
const state = () => sqlOne("SELECT enabled FROM studio_setting WHERE id=1");
const draftInsert = (c, now, actor, day) => ({
  sql: "INSERT OR IGNORE INTO studio_draft(business,snapshot,created,updated,actor) SELECT ?,?,?,?,?"+(day ? " WHERE NOT EXISTS(SELECT 1 FROM studio_run WHERE day=?) AND EXISTS(SELECT 1 FROM studio_setting WHERE id=1 AND enabled=1)" : ""),
  args: [c.id,JSON.stringify(makeSnapshot(c)),now,now,actor,...(day ? [day] : [])],
});
export async function readStudio(b) {
  assertEnabled();
  const [d,rows,s] = await Promise.all([data(),draftRows(),state()]);
  const q = typeof b.q === "string" ? b.q.trim().slice(0,160) : "";
  const matches = candidates(d.contacts,ids(rows),q);
  const drafts = rows.map(metadata).filter((r) => !q || [r.name,r.city,r.category,r.id].some((x) => x.toLowerCase().includes(q.toLowerCase())));
  const offset = Number.isSafeInteger(b.offset) ? Math.max(0,Math.min(b.offset,100000)) : 0;
  const last = await sqlOne("SELECT day,at,generated FROM studio_run ORDER BY day DESC LIMIT 1");
  const asOf = Date.now();
  return { asOf, designOptions, images:await imageStatus(asOf), candidates:matches.slice(0,40).map(candidateSummary), candidateCount:matches.length, drafts:drafts.slice(offset,offset+40), draftCount:drafts.length, totalDrafts:rows.length, active:rows.filter((r) => r.expires > asOf).length, schedulerAvailable:liveScheduler(), automatic:!!s?.enabled, last };
}
export async function generate(actor, id, q = "") {
  assertEnabled();
  const [d,rows] = await Promise.all([data(),draftRows()]);
  const existing = ids(rows);
  let chosen;
  if (id) {
    const c = d.contacts.find((x) => x.id === id);
    if (!eligible(c) || existing.has(id)) throw new RangeError("Business unavailable or draft already exists.");
    chosen = [c];
  } else chosen = candidates(d.contacts,existing,typeof q === "string" ? q : "").slice(0,maxBatch);
  if (!chosen.length) return { generated:0 };
  const results = await sqlBatch(chosen.map((c) => draftInsert(c,Date.now(),actor)));
  return { generated:results.reduce((n,r) => n+r.rowsAffected,0) };
}
// Change only the draft's design fields. Existing tokens, expiration and views are
// preserved. A shared draft changes only with explicit operator confirmation.
export async function redesign(actor,id,family,next,revision,confirm) {
  assertEnabled();
  if (typeof revision !== "string" || !tokenPattern.test(revision) || typeof next !== "boolean")
    throw new RangeError("Refresh the draft and choose a design.");
  const d = await data();
  if (!eligible(d.contacts.find(c=>c.id===id))) throw new RangeError("Business unavailable or opted out.");
  const r = await sqlOne("SELECT snapshot,expires FROM studio_draft WHERE business=?",[id]);
  if (!r || digest(r.snapshot)!==revision) throw new RangeError("Draft changed. Refresh before redesigning.");
  const previous = JSON.parse(r.snapshot);
  const design = chooseDesign(previous,id,family,next);
  const snapshot = {version:2,name:previous.name,city:previous.city,state:previous.state,category:previous.category,categories:previous.categories,design};
  const now = Date.now();
  if (r.expires>now && confirm!==true) throw new RangeError("Confirm changing the active shared preview.");
  const result = await sqlRun("UPDATE studio_draft SET snapshot=?,updated=?,actor=? WHERE business=? AND snapshot=? AND (expires IS NULL OR expires<=? OR ?=1)",[JSON.stringify(snapshot),now,actor,id,r.snapshot,now,confirm===true?1:0]);
  if (!result.rowsAffected) throw new RangeError("Draft or share status changed. Refresh before redesigning.");
  return {ok:true,...designInfo(snapshot)};
}
export async function issue(actor,id) {
  assertEnabled();
  const d = await data();
  if (!eligible(d.contacts.find((c) => c.id === id))) throw new RangeError("Business unavailable or opted out.");
  const token = newToken(), now = Date.now();
  const result = await sqlRun("UPDATE studio_draft SET token_hash=?,expires=?,shared_at=?,updated=?,actor=?,views=0,last_view=NULL WHERE business=?",[digest(token),now+lifetime,now,now,actor,id]);
  if (!result.rowsAffected) throw new RangeError("Generate a draft first.");
  return { path:"/preview/"+token, expires:now+lifetime };
}
export async function revoke(actor,id) {
  assertEnabled();
  await sqlRun("UPDATE studio_draft SET token_hash=NULL,expires=NULL,updated=?,actor=? WHERE business=?",[Date.now(),actor,id]);
  return { ok:true };
}
export async function setAutomatic(value) {
  assertEnabled();
  if (!liveScheduler()) throw new RangeError("The daily scheduler is only available on the primary production deployment.");
  await sqlRun("INSERT INTO studio_setting(id,enabled) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled",[value ? 1 : 0]);
  return { ok:true };
}
export async function adminDraft(id,includeHero=false) {
  assertEnabled();
  const r = await sqlOne("SELECT snapshot FROM studio_draft WHERE business=?",[id]);
  if (!r) return null;
  const snapshot=JSON.parse(r.snapshot);
  return includeHero ? {...snapshot,heroImage:await heroFor(id)} : snapshot;
}
export async function sharedDraft(token,includeHero=false) {
  if (!enabled() || !tokenPattern.test(token)) return null;
  const hash = digest(token), now = Date.now();
  const r = await sqlOne("SELECT business,snapshot FROM studio_draft WHERE token_hash=? AND expires>?",[hash,now]);
  if (!r) return null;
  // Re-check current directory/CRM eligibility when issuing or opening a link.
  // This also prevents a removed or opted-out business from being served.
  const d = await data();
  if (!eligible(d.contacts.find((c) => c.id === r.business))) return null;
  const changed = await sqlRun("UPDATE studio_draft SET views=views+1,last_view=? WHERE business=? AND token_hash=? AND expires>?",[now,r.business,hash,now]);
  if (!changed.rowsAffected) return null;
  const snapshot=JSON.parse(r.snapshot);
  return includeHero ? {...snapshot,heroImage:await heroFor(r.business)} : snapshot;
}
export async function daily(now = Date.now()) {
  const t = centralDay(now);
  if (!liveScheduler() || !t.allowed || !(await state())?.enabled) return { generated:0, skipped:true };
  if (await sqlOne("SELECT day FROM studio_run WHERE day=?",[t.date])) return { generated:0, skipped:true };
  const [d,rows] = await Promise.all([data(),draftRows()]);
  const chosen = candidates(d.contacts,ids(rows),"",true).slice(0,maxBatch);
  const statements = chosen.map((c) => draftInsert(c,now,"daily studio",t.date));
  // The ledger is checked within the same atomic batch, so a repeated or overlapping cron
  // cannot create a second batch. Count the rows created by this particular run.
  statements.push({ sql:"INSERT OR IGNORE INTO studio_run(day,at,generated) SELECT ?,?,(SELECT count(*) FROM studio_draft WHERE created=? AND actor='daily studio') WHERE EXISTS(SELECT 1 FROM studio_setting WHERE id=1 AND enabled=1)",args:[t.date,now,now] });
  const result = await sqlBatch(statements);
  return { generated:result.slice(0,-1).reduce((n,r) => n+r.rowsAffected,0) };
}

function imageReady() {
  return liveScheduler()&&Boolean(config("OPENAI_API_KEY"));
}
const imageSetting=()=>sqlOne("SELECT enabled FROM studio_image_setting WHERE id=1");
async function imageStatus(now=Date.now()) {
  const p=imagePeriod(now);
  const [setting,counts]=await Promise.all([imageSetting(),sqlOne("SELECT count(*) AS month_count,coalesce(sum(CASE WHEN day=? THEN 1 ELSE 0 END),0) AS day_count FROM studio_image_attempt WHERE month=?",[p.day,p.month])]);
  return {ready:imageReady(),automatic:!!setting?.enabled,dayUsed:counts.day_count,monthUsed:counts.month_count,dayLimit,monthLimit,model:imageModel,quality:imageQuality};
}
export async function setAutomaticImages(value) {
  assertEnabled();
  if(value&&!imageReady())throw new RangeError("Add OPENAI_API_KEY to the primary production project first.");
  if(!liveScheduler())throw new RangeError("Image scheduling is only available on the primary production deployment.");
  await sqlRun("INSERT INTO studio_image_setting(id,enabled) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled",[value?1:0]);
  return {ok:true};
}
async function heroFor(id) {
  const row=await sqlOne("SELECT b64 FROM studio_hero WHERE business=?",[id]);
  return validHero(row?.b64)?row.b64:"";
}
export async function generateHero(actor,id,revision,confirm,automatic=false,provider=requestHero) {
  assertEnabled();
  if(!imageReady())throw new RangeError("OpenAI images are not configured. Add OPENAI_API_KEY in the production project.");
  if(typeof revision!=="string"||!tokenPattern.test(revision)||confirm!==true)throw new RangeError("Refresh the draft and confirm the image request.");
  const d=await data();
  if(!eligible(d.contacts.find(c=>c.id===id)))throw new RangeError("Business unavailable or opted out.");
  const row=await sqlOne("SELECT snapshot,expires,token_hash FROM studio_draft WHERE business=?",[id]);
  if(!row||digest(row.snapshot)!==revision)throw new RangeError("Draft changed. Refresh before requesting an image.");
  const snapshot=JSON.parse(row.snapshot);
  if(snapshot.version!==2||!validDesign(snapshot.design))throw new RangeError("Upgrade the draft design before adding a photo.");
  const now=Date.now(),p=imagePeriod(now),attempt=randomUUID();
  if(automatic&&(!p.automatic||row.expires>now))return {generated:0};
  // A timed-out worker may have spent credits. Count the attempt permanently and
  // never automatically retry it. A later explicit manual request is allowed.
  await sqlRun("UPDATE studio_image_attempt SET state='uncertain' WHERE state='running' AND started<?",[now-600000]);
  const reservation=await sqlRun(
    "INSERT OR IGNORE INTO studio_image_attempt(id,business,day,month,started,actor,state) SELECT ?,?,?,?,?,?,'running' WHERE "+
    "EXISTS(SELECT 1 FROM studio_draft WHERE business=? AND snapshot=? AND token_hash IS ? AND expires IS ?) "+
    "AND (SELECT count(*) FROM studio_image_attempt WHERE day=?)<? AND (SELECT count(*) FROM studio_image_attempt WHERE month=?)<? "+
    (automatic?"AND EXISTS(SELECT 1 FROM studio_image_setting WHERE id=1 AND enabled=1) AND NOT EXISTS(SELECT 1 FROM studio_hero WHERE business=?) AND NOT EXISTS(SELECT 1 FROM studio_image_attempt WHERE business=?) ":""),
    [attempt,id,p.day,p.month,now,actor,id,row.snapshot,row.token_hash,row.expires,p.day,dayLimit,p.month,monthLimit,...(automatic?[id,id]:[])]);
  if(!reservation.rowsAffected){
    if(automatic)return {generated:0};
    throw new RangeError("Image limit reached, another request is running, or the draft changed. Refresh and check usage.");
  }
  let result;
  try{
    result=await provider(snapshot,config("OPENAI_API_KEY"));
    if(!validHero(result.b64))throw new ImageFailure("Invalid generated JPEG. The request may have been billed.");
  }catch(e){
    const safe=e instanceof ImageFailure?e:new ImageFailure("Image result could not be confirmed. Check OpenAI usage.",true);
    await sqlRun("UPDATE studio_image_attempt SET state=? WHERE id=? AND state='running'",[safe.uncertain?"uncertain":"failed",attempt]);
    if(automatic)return {generated:0,failed:true};
    throw new RangeError(safe.message);
  }
  try{
    // Recheck eligibility and compare the exact original snapshot/share state.
    // A link created, revoked or rotated while rendering is not silently modified.
    const latest=await data();
    const permitted=eligible(latest.contacts.find(c=>c.id===id));
    if(!permitted){
      await sqlRun("UPDATE studio_image_attempt SET state='discarded',input_tokens=?,output_tokens=? WHERE id=? AND state='running'",[result.inputTokens,result.outputTokens,attempt]);
      if(automatic)return {generated:0};
      throw new RangeError("Business is no longer eligible. The image was not attached; the request may have been billed.");
    }
    const saved=await sqlBatch([
      {sql:"INSERT INTO studio_hero(business,b64,attempt,created,model,quality) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM studio_draft WHERE business=? AND snapshot=? AND token_hash IS ? AND expires IS ?) AND EXISTS(SELECT 1 FROM studio_image_attempt WHERE id=? AND state='running') ON CONFLICT(business) DO UPDATE SET b64=excluded.b64,attempt=excluded.attempt,created=excluded.created,model=excluded.model,quality=excluded.quality",args:[id,result.b64,attempt,Date.now(),imageModel,imageQuality,id,row.snapshot,row.token_hash,row.expires,attempt]},
      {sql:"UPDATE studio_image_attempt SET state=CASE WHEN EXISTS(SELECT 1 FROM studio_hero WHERE business=? AND attempt=?) THEN 'ready' ELSE 'discarded' END,input_tokens=?,output_tokens=? WHERE id=? AND state='running'",args:[id,attempt,result.inputTokens,result.outputTokens,attempt]},
    ]);
    if(!saved[0].rowsAffected){
      if(automatic)return {generated:0};
      throw new RangeError("Draft or share status changed during generation. The image was not attached; the request may have been billed.");
    }
    return {generated:1};
  }catch(e){
    if(e instanceof RangeError)throw e;
    await sqlRun("UPDATE studio_image_attempt SET state='uncertain' WHERE id=? AND state='running'",[attempt]);
    if(automatic)return {generated:0,failed:true};
    throw new RangeError("Image storage could not be confirmed. Check usage and refresh before requesting another image.");
  }
}
export async function dailyHero(now=Date.now()) {
  if(!imageReady()||!imagePeriod(now).automatic||!(await imageSetting())?.enabled)return {generated:0,skipped:true};
  const status=await imageStatus(now);
  if(status.dayUsed>=dayLimit||status.monthUsed>=monthLimit)return {generated:0,skipped:true};
  const [d,rows]=await Promise.all([data(),sqlAll("SELECT d.business,d.snapshot FROM studio_draft d WHERE (d.expires IS NULL OR d.expires<=?) AND NOT EXISTS(SELECT 1 FROM studio_hero h WHERE h.business=d.business) AND NOT EXISTS(SELECT 1 FROM studio_image_attempt a WHERE a.business=d.business) ORDER BY d.created DESC,d.business",[now])]);
  const contacts=new Map(d.contacts.map(c=>[c.id,c]));
  const row=rows.find(r=>{
    const s=JSON.parse(r.snapshot);
    return eligible(contacts.get(r.business))&&s.version===2&&validDesign(s.design);
  });
  if(!row)return {generated:0,skipped:true};
  return generateHero("daily image",row.business,digest(row.snapshot),true,true);
}
