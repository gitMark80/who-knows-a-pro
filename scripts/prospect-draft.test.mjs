// Node 22.15+ isolated CRM exercise. Use the production schema and actions
// with a temporary in-memory database, fake directory and no provider access.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { firstMarket } from "../lib/outreach/model.mjs";
import { ddl } from "../lib/outreach/schema.mjs";
import { prospects, siteEvent } from "../lib/outreach/prospects.mjs";

import { createHash, randomUUID } from "node:crypto";
let db, directoryNames;
const originalNames = ["alpha","beta","gamma"];
function setup() {
directoryNames = originalNames;
for(const k of Object.keys(overrides)) delete overrides[k];
db = new DatabaseSync(":memory:");
for (const sql of ddl) db.exec(sql);
db.exec(`
  CREATE TABLE analytics_events(event,automation);
  CREATE TABLE businesses(id,owner_email,main_slug,slug,tier);
  CREATE TABLE claims(id,business_id,status);
  CREATE TABLE subscriptions(id,business_slug,status,plan,featured_region,featured_trade,created_at);
`);
}
const overrides = {};
export const activeRegions = [{ slug: "pensacola-fl", name: "Pensacola, FL", state: "FL" }];
export const visibleTrades = [{ slug: "roofing", name: "Roofing" }];
export const config = (key) => ({
  CRM_ENABLED: "true", VERCEL_ENV: "production", CRON_SECRET: "x".repeat(40),
  OUTREACH_ADDRESS: "Fixture street, FL", B2B_PROVIDER: "bavimail", ...overrides,
})[key] || "";
export const stripe = () => assert.fail("Unexpected Stripe call");
export const outreachDirectory = () => directoryNames.map((name) => ({
  name, slug: name, website: "https://" + name + ".com", tier: "free",
  region: "pensacola-fl", trade: "roofing", public_email: "",
}));
export const sqlAll = (sql, args = []) => db.prepare(sql).all(...args);
export const sqlOne = (sql, args = []) => db.prepare(sql).get(...args);
export const sqlRun = (sql, args = []) => ({ rowsAffected: db.prepare(sql).run(...args).changes });
export function sqlBatch(statements) {
  db.exec("BEGIN");
  try {
    const result = statements.map(({ sql, args }) => sqlRun(sql, args));
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

const aliases = new Set(["@/db/runtime","@/lib/stripe","@/data/catalog"]);
registerHooks({
  resolve(name, context, next) {
    if (aliases.has(name)) return { url: import.meta.url, shortCircuit: true };
    if (name === "@/lib/outreach/server.mjs") return next("../lib/outreach/server.mjs", {
      ...context, parentURL: import.meta.url,
    });
    return next(name, context);
  },
});
test("background preparation is isolated, scoped, reviewed, atomic and idempotent", async () => {
  setup();
  const { action, dashboard, dailyPreparation, data, log } = await import("../lib/outreach/server.mjs");
  const { GET } = await import("../app/api/outreach/prepare/route.js");
  assert.equal((await GET(new Request("https://local.invalid"))).status,401);
  const f = firstMarket, act = (b) => action(b,"admin"), view = () => dashboard({ f });
  const count = (table) => sqlOne("SELECT count(*) n FROM "+table).n;
  const d = await data();
  const { pending } = prospects(d, f, [], []);
  assert.equal(pending.length, 3);
  sqlBatch(pending.map(({c,key}) => log("fixture",siteEvent,c.id,JSON.stringify({
    key, email: "hello@" + c.id + ".com", source: c.website + "/contact",
  }))));
  await act({ op:"dailyPrep", enabled:false });
  assert.equal((await view()).preparation.enabled,false);
  assert.deepEqual(await dailyPreparation(),{checked:0});
  await act({ op:"dailyPrep", enabled:true });
  assert.deepEqual(await dailyPreparation(),{checked:0});
  assert.deepEqual(await dailyPreparation(),{checked:0});
  assert.equal(sqlOne("SELECT count(*) n FROM crm_log WHERE event='Daily preparation'").n,1);
  const s = await view();
  assert.equal(s.preparation.ready.length,3);
  assert.equal(s.audience.count,0);
  assert.equal(count("crm_b2b")+count("crm_contact")+count("crm_campaign")+count("crm_job"),0);
  const save = { op:"prospectDraft", f, ids:["alpha","beta"], digest:s.preparation.digest };
  await assert.rejects(act(save),/Confirm/);
  save.confirmed = true;
  await assert.rejects(act({...save,ids:["alpha","other"]}),/changed/);
  sqlRun("INSERT INTO crm_block VALUES('hello@gamma.com','unsubscribe',1)");
  await assert.rejects(act(save),/changed/);
  const updated = await view();
  assert.equal(updated.preparation.ready.length,2);
  save.digest = updated.preparation.digest;
  db.exec("CREATE TRIGGER abort_job BEFORE INSERT ON crm_job BEGIN SELECT RAISE(ABORT,'failed write'); END");
  await assert.rejects(act(save),/failed write/);
  assert.equal(count("crm_b2b")+count("crm_contact")+count("crm_campaign"),0);
  db.exec("DROP TRIGGER abort_job");
  const result = await act(save);
  assert.equal(result.sandbox,true);
  assert.equal(count("crm_b2b"),2);
  assert.equal(count("crm_contact"),2);
  assert.equal(count("crm_permission"),0);
  assert.equal(count("crm_campaign"),1);
  assert.equal(count("crm_job"),2);
  assert.equal(sqlOne("SELECT state FROM crm_campaign").state,"draft");
  assert.equal((await view()).cfg.paused,true);
  assert.equal((await view()).audience.count,2);
  await assert.rejects(act(save),/changed/);
  await assert.rejects(act({op:"approve",id:result.id}),/Preview/);
  const preview = await act({op:"review", id:result.id});
  assert.equal(preview.messages.length,1);
  assert.match(preview.messages[0].text,/Pensacola/);
  assert.equal(preview.recipients.length,2);
  await act({op:"approve",id:result.id});
  assert.equal(sqlOne("SELECT count(*) n FROM crm_job WHERE sent IS NOT NULL").n,0);
  assert.equal((await dashboard({f:{type:"membership"}})).audience.count,0);
  db.close();
});

async function setupPilot(t) {
  setup();
  const {action,dashboard,stageFirstBatch,releaseId,data,log,settings,live} = await import("../lib/outreach/server.mjs");
  const {bavimailSender:sender} = await import("../lib/outreach/bavimail.mjs");
  const actor="admin@example.invalid", f=firstMarket;
  const act=b=>action(b,actor), id=randomUUID(), domain=randomUUID();
  let hook;
  const submitted=[];
  const options={fail:false};
  Object.assign(overrides,{ADMIN_EMAIL:actor,B2B_FROM:sender,BAVIMAIL_API_KEY:"fake-key"});
  t.mock.method(globalThis,"fetch",async (url,opts)=>{
    const path=new URL(url).pathname;
    if(path==="/inboxes")return Response.json([{id,provider:"bavimail",full_email:sender,
      domain_id:domain,domain_status:"verified",is_active:true}]);
    if(path==="/domains")return Response.json([{id:domain,domain:sender.split("@")[1],is_active:true,
      status:"verified",inbound_enabled:true,mail_from_status:"success"}]);
    if(path==="/webhooks"&&opts.method==="GET")return Response.json({webhooks:hook?[hook]:[]});
    if(path==="/webhooks"){
      hook={...JSON.parse(opts.body),id:randomUUID(),secret:"cd".repeat(32),
        status:"active",verified_at:new Date().toISOString()};
      return Response.json(hook);
    }
    if(path==="/outbound-emails"){
      const msg=JSON.parse(opts.body);
      submitted.push(msg.to_emails[0]);
      if (options.fail) throw Error("Simulated provider timeout");
      assert.ok(msg.body.includes("Fixture street"));
      assert.ok(msg.body.includes(msg.headers["List-Unsubscribe"].slice(1,-1)));
      return Response.json({id:randomUUID(),thread_id:randomUUID(),inbox_id:id,
        from_email:sender,to_emails:msg.to_emails,status:"queued"});
    }
    assert.fail("Unexpected request");
  });
  await act({op:"bavimailConnect"});
  const {pending}=prospects(await data(),f,[],[]);
  sqlBatch(pending.map(({c,key})=>log("fixture",siteEvent,c.id,JSON.stringify({
    key,email:"hello@"+c.id+".com",source:c.website+"/contact",
  }))));
  const a=(await dashboard({f})).preparation;
  const original=await act({op:"prospectDraft",f,ids:a.ready.map(x=>x.id),digest:a.digest,confirmed:true});
  assert.equal(original.sandbox,true);
  const row=sqlOne("SELECT * FROM crm_campaign WHERE id=?",[original.id]);
  const pin=createHash("sha256").update(row.id+"|"+row.value).digest("hex");
  Object.assign(overrides,{B2B_POLICY:"reviewed",B2B_NATIVE_VERIFIED:"yes",B2B_LIVE:"approved",
    OUTREACH_LIVE:"approved",OUTREACH_SECRET:"y".repeat(40),B2B_PILOT:"a".repeat(64)});
  await assert.rejects(stageFirstBatch(),/Original/);
  overrides.B2B_PILOT=pin;
  const key=releaseId();
  assert(!live("prospecting") && live("prospecting",key) && !live("membership",key));
  await assert.rejects(stageFirstBatch(),/private inbox/);
  sqlBatch(["request","accepted","delivered","reply","unsubscribe","stopped"].map(k=>
    log(actor,"self."+k,"","","","self:fixture")));
  sqlRun("INSERT INTO crm_block VALUES('hello@beta.com','unsubscribe',1)");
  await assert.rejects(stageFirstBatch(),/changed/);
  sqlRun("DELETE FROM crm_block");
  assert.equal((await stageFirstBatch()).sandbox,false);
  assert.equal((await stageFirstBatch()).count,3);
  assert.deepEqual(sqlOne("SELECT * FROM crm_campaign WHERE id=?",[original.id]),row);
  assert.equal(sqlOne("SELECT count(*) n FROM crm_campaign").n,2);
  assert.equal((await settings()).paused,true);
  return {act, actor, key, original, submitted, options, action, releaseId, stageFirstBatch};
}

test("only the pinned three get a fresh live draft and a distinct administrator release", async t => {
  const {act, key, original, submitted, action} = await setupPilot(t);
  const {work} = await import("../lib/outreach/delivery.mjs");
  const {settings}=await import("../lib/outreach/server.mjs");
  assert.equal(await work(),0);
  assert.equal(submitted.length,0);
  const confirm={op:"approveFirst",id:key,confirm:true};
  await assert.rejects(act({op:"approve",id:key}),/final approval/);
  await assert.rejects(act(confirm),/Preview/);
  const view=await act({op:"previewFirst",id:key});
  assert.equal(view.messages.length,3);
  confirm.digest=view.digest;
  await assert.rejects(action(confirm,"other@example.invalid"),/unavailable/);
  await assert.rejects(act({...confirm,confirm:false}),/Preview/);
  assert.equal(submitted.length,0);
  db.exec("CREATE TRIGGER fail_release BEFORE INSERT ON crm_config WHEN NEW.id=1 BEGIN SELECT RAISE(ABORT,'failure'); END");
  await assert.rejects(act(confirm),/failure/);
  assert.equal(sqlOne("SELECT state FROM crm_campaign WHERE id=?",[key]).state,"draft");
  db.exec("DROP TRIGGER fail_release");
  await act(confirm);
  await assert.rejects(act(confirm),/no longer/);
  assert.equal((await settings()).paused,false);
  assert.equal(submitted.length,0);
  assert.equal(await work(),0);
  sqlRun("UPDATE crm_job SET due=0");
  sqlRun("UPDATE crm_campaign SET state='running' WHERE id=?",[original.id]);
  sqlRun("INSERT INTO crm_block VALUES('hello@beta.com','unsubscribe',1)");
  assert.equal(await work(),2);
  assert.deepEqual(submitted.sort(),["hello@alpha.com","hello@gamma.com"]);
  assert.equal(await work(),0);
  assert.equal(sqlOne("SELECT sum(attempts) n FROM crm_job WHERE campaign=?",[original.id]).n,0);
  db.close();
});

const saturday = Date.parse("2026-12-19T15:00:00Z");
async function scheduleTest(t,{approved=true,number=27}={}) {
  let now=saturday-3*3600000;
  t.mock.method(Date,"now",()=>now);
  const pilot=await setupPilot(t);
  const { act,key } = pilot;
  const server=await import("../lib/outreach/server.mjs");
  const delivery=await import("../lib/outreach/delivery.mjs");
  const automation=await import("../lib/outreach/automation.mjs");
  const {central,automaticPolicy}=await import("../lib/outreach/schedule.mjs");
  if(approved){
    const {digest}=await act({op:"previewFirst",id:key});
    await act({op:"approveFirst",id:key,digest,confirm:true});
  }
  overrides.B2B_AUTOMATION=automaticPolicy;
  directoryNames=[...originalNames,...Array.from({length:number},(_,i)=>"plumber"+String(i).padStart(2,"0"))];
  if (!approved) {
    await assert.rejects(server.activateAutomatic(),/paused during activation/);
    sqlRun("INSERT OR REPLACE INTO crm_config(id,value) VALUES(1,?)",
      [JSON.stringify({...await server.settings(),paused:false})]);
  }
  await server.activateAutomatic();
  const inspect=async c=>({email:"hello@"+c.id+".com",source:c.website+"/contact"});
  const scan=async()=>automation.research(await server.data(),server.log,inspect);
  assert.equal((await scan()).checked,Math.min(20,number));
  assert.equal((await scan()).checked,0);
  const set=(time)=>{now=time};
  return {...pilot,...server,...delivery,...automation,set,scan,central};
}

test("Pensacola hours follow daylight saving and do not admit Sundays",async()=>{
  const {central,nextMorning}=await import("../lib/outreach/schedule.mjs");
  assert.equal(central(saturday).dispatch,true);
  assert.equal(central(saturday+86400000).dispatch,false);
  assert.equal(nextMorning(saturday),saturday+2*86400000);
  assert.equal(central(Date.parse("2027-06-07T14:10:00Z")).dispatch,true);
  assert.equal(central(Date.parse("2027-06-07T15:10:00Z")).dispatch,true);
  assert.equal(central(Date.parse("2027-06-07T21:59:00Z")).dispatch,true);
  assert.equal(central(Date.parse("2027-06-07T22:00:00Z")).dispatch,false);
  assert.equal(central(Date.parse("2026-12-19T14:59:00Z")).dispatch,false);
  assert.equal(central(Date.parse("2026-12-19T22:59:00Z")).dispatch,true);
  assert.equal(central(Date.parse("2026-12-19T23:00:00Z")).dispatch,false);
  assert.equal(nextMorning(saturday+3*3600000),saturday+2*86400000);
  assert.equal(central(Date.parse("2027-03-14T14:00:00Z")).dispatch,false);
  assert.equal(central(Date.parse("2027-11-07T15:00:00Z")).dispatch,false);
});

test("shared daily cap includes pilot, no repeats, Sunday closed, Monday fresh",async t=>{
  const {work,scan,submitted,set,central,dashboard}=await scheduleTest(t);
  set(saturday-3600000);
  assert.equal(await work(),0);
  set(saturday);
  await Promise.all([work(),work()]);
  assert.equal(submitted.length,4);
  assert.equal(await work(),0);
  // Miss the original 9–10 a.m. slots; resume the same batch through the afternoon.
  for(const slot of [12,24,36,46,47]){
    set(saturday+slot*600000);
    await work();
  }
  assert.equal(submitted.length,20);
  set(saturday+8*3600000);
  assert.equal(await work(),0);
  assert.equal(new Set(submitted).size,20);
  assert.deepEqual(submitted.slice(0,3).sort(),originalNames.map(n=>"hello@"+n+".com"));
  const view=await dashboard({f:firstMarket});
  assert.equal(view.automation.sent,20);
  assert.equal(view.automation.ready,true);
  assert.equal(sqlOne("SELECT count(*) n FROM crm_permission").n,0);
  assert.equal(sqlOne("SELECT count(*) n FROM crm_b2b").n,3);
  assert.equal(sqlOne("SELECT count(*) n FROM crm_job WHERE campaign=?",[central().campaign]).n,17);
  set(saturday+86400000-7200000);
  assert.equal((await scan()).checked,0);
  set(saturday+86400000);
  assert.equal(await work(),0);
  set(saturday+172800000-7200000);
  assert.equal((await scan()).checked,7);
  set(saturday+172800000);
  for(let i=0;i<6;i++){ set(saturday+172800000+i*600000); await work(); }
  assert.equal(submitted.length,30);
  assert.equal(new Set(submitted).size,30);
  db.close();
});

test("holds unapproved pilot, rechecks edits, declines and opt-outs and respects emergency stop",async t=>{
  const {work,submitted,set,act,activateAutomatic}=await scheduleTest(t,{approved:false});
  set(saturday);
  assert.equal(await work(),4);
  assert.ok(submitted.every(email=>email.includes("plumber")));
  sqlRun("INSERT INTO crm_block VALUES(?,?,?)",["hello@plumber04.com","unsubscribe",Date.now()]);
  sqlRun("INSERT INTO crm_contact VALUES(?,?)",["plumber05",JSON.stringify({stage:8})]);
  sqlRun("INSERT INTO crm_contact VALUES(?,?)",["plumber06",JSON.stringify({email:"new@plumber06.com"})]);
  set(saturday+600000);
  await work();
  assert.ok(!submitted.some(email=>/plumber0[456]/.test(email)));
  await act({op:"stop"});
  await assert.rejects(activateAutomatic(),/Already configured/);
  set(saturday+1200000);
  assert.equal(await work(),0);
  db.close();
});

test("simple controls resume only a safe manual pause and never send directly",async t=>{
  const {work,submitted,set,act,settings,dashboard,record}=await scheduleTest(t);
  set(saturday);
  await work();
  const before=submitted.length;
  await act({op:"stop"});
  assert.equal((await dashboard({f:firstMarket})).automation.resumeBlocked,null);
  assert.equal((await act({op:"checkAutomaticHealth"})).ok,true);
  assert.equal(submitted.length,before);
  assert.equal((await settings()).paused,true);
  await assert.rejects(act({op:"resumeAutomatic",confirm:false}),/paused or configured/);
  await act({op:"resumeAutomatic",confirm:true});
  assert.equal((await settings()).paused,false);
  assert.equal(submitted.length,before);
  set(saturday+600000);
  await work();
  assert.ok(submitted.length>before);
  const jobs=sqlAll("SELECT * FROM crm_job WHERE sent IS NOT NULL");
  await record(jobs[0],"complained","simple-safety");
  await act({op:"stop"});
  assert.match((await dashboard({f:firstMarket})).automation.resumeBlocked,/safety issue/);
  assert.equal((await act({op:"checkAutomaticHealth"})).ok,false);
  await assert.rejects(act({op:"resumeAutomatic",confirm:true}),/safety issue/);
  assert.equal((await settings()).paused,true);
  db.close();
});

test("no retry after uncertain handoff and automatic pause on complaints or repeated bounces",async t=>{
  const {work,submitted,set,options,settings,record}=await scheduleTest(t);
  set(saturday);
  await work();
  const jobs=sqlAll("SELECT * FROM crm_job WHERE sent IS NOT NULL");
  await record(jobs[0],"bounced","bounce1");
  assert.equal((await settings()).paused,false);
  await record(jobs[1],"bounced","bounce2");
  assert.equal((await settings()).paused,true);
  sqlRun("UPDATE crm_config SET value=json_set(value,'$.paused',json('false')) WHERE id=1");
  await record(jobs[2],"complained","complaint");
  assert.equal((await settings()).paused,true);
  sqlRun("UPDATE crm_config SET value=json_set(value,'$.paused',json('false')) WHERE id=1");
  options.fail=true;
  set(saturday+600000);
  assert.equal(await work(),0);
  assert.equal((await settings()).paused,true);
  assert.equal(submitted.length,5);
  set(saturday+1200000);
  assert.equal(await work(),0);
  assert.equal(submitted.length,5);
  db.close();
});
