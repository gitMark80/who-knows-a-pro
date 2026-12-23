import { config, sqlAll, sqlOne, sqlRun, sqlBatch } from "@/db/runtime";
import { data } from "@/lib/outreach/server.mjs";
import { candidates, eligible, candidateSummary, makeSnapshot, digest, newToken, lifetime, maxBatch, tokenPattern, centralDay } from "./core.mjs";
import { chooseDesign, designInfo, designOptions } from "./designs.mjs";

export function enabled() {
  return config("CRM_ENABLED") === "true" &&
    (config("VERCEL_ENV") !== "preview" || config("WEBSITE_STUDIO_ISOLATED_TEST") === "yes");
}
export function liveScheduler() {
  return enabled() && config("VERCEL_ENV") === "production" &&
    config("VERCEL_PROJECT_ID") === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC";
}
const assertEnabled = () => { if (!enabled()) throw new RangeError("Website Studio requires an enabled CRM and an isolated database for preview testing."); };
const draftRows = () => sqlAll("SELECT business,snapshot,created,updated,expires,shared_at,views,last_view FROM studio_draft ORDER BY created DESC,business");
const metadata = (r) => {
  const snapshot = JSON.parse(r.snapshot);
  return { id:r.business, ...snapshot, ...designInfo(snapshot), revision:digest(r.snapshot), created:r.created, updated:r.updated, expires:r.expires, sharedAt:r.shared_at, views:r.views, lastView:r.last_view };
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
  return { asOf, designOptions, candidates:matches.slice(0,40).map(candidateSummary), candidateCount:matches.length, drafts:drafts.slice(offset,offset+40), draftCount:drafts.length, totalDrafts:rows.length, active:rows.filter((r) => r.expires > asOf).length, schedulerAvailable:liveScheduler(), automatic:!!s?.enabled, last };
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
export async function adminDraft(id) {
  assertEnabled();
  const r = await sqlOne("SELECT snapshot FROM studio_draft WHERE business=?",[id]);
  return r ? JSON.parse(r.snapshot) : null;
}
export async function sharedDraft(token) {
  if (!enabled() || !tokenPattern.test(token)) return null;
  const hash = digest(token), now = Date.now();
  const r = await sqlOne("SELECT business,snapshot FROM studio_draft WHERE token_hash=? AND expires>?",[hash,now]);
  if (!r) return null;
  // Re-check current directory/CRM eligibility when issuing or opening a link.
  // This also prevents a removed or opted-out business from being served.
  const d = await data();
  if (!eligible(d.contacts.find((c) => c.id === r.business))) return null;
  const changed = await sqlRun("UPDATE studio_draft SET views=views+1,last_view=? WHERE business=? AND token_hash=? AND expires>?",[now,r.business,hash,now]);
  return changed.rowsAffected ? JSON.parse(r.snapshot) : null;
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
