// Node 22.15+ isolated CRM exercise. Use the production schema and actions
// with a temporary in-memory database, fake directory and no provider access.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { firstMarket } from "../lib/outreach/model.mjs";
import { ddl } from "../lib/outreach/schema.mjs";
import { prospects, siteEvent } from "../lib/outreach/prospects.mjs";

const db = new DatabaseSync(":memory:");
for (const sql of ddl) db.exec(sql);
db.exec(`
  CREATE TABLE analytics_events(event,automation);
  CREATE TABLE businesses(id,owner_email);
  CREATE TABLE claims(id,business_id,status);
  CREATE TABLE subscriptions(id,business_slug,status,plan,featured_region,featured_trade,created_at);
`);
export const activeRegions = [{ slug: "pensacola-fl", name: "Pensacola, FL", state: "FL" }];
export const visibleTrades = [{ slug: "roofing", name: "Roofing" }];
export const config = (key) => ({
  CRM_ENABLED: "true", VERCEL_ENV: "production", CRON_SECRET: "x".repeat(40),
  OUTREACH_ADDRESS: "Fixture street, FL", B2B_PROVIDER: "bavimail",
})[key] || "";
export const stripe = () => assert.fail("Unexpected Stripe call");
export const outreachDirectory = () => ["alpha", "beta", "gamma"].map((name) => ({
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
