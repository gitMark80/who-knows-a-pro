import { sqlBatch, sqlOne, sqlRun, withFounding } from "./db/runtime.ts";
import { ddl } from "./lib/outreach/schema.mjs";
import { dashboard, action } from "./lib/outreach/server.mjs";
import {
  work,
  unsubscribe,
  signed,
  webhook,
} from "./lib/outreach/delivery.mjs";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const f = { type: "membership", city: "Pensacola", category: "Roofing" };
await sqlBatch(ddl.map((sql) => ({ sql })));
const get = () => dashboard({ f });
let d = await get();
assert.equal(
  (await dashboard({ f, selected: "fixture" })).selected.auto[0],
  "No website listed",
);
assert.equal(d.stats["Unique businesses"], 2);
const act = (b) => action(b, "admin");
for (const id of ["fixture", "other"])
  await act({
    op: "contact",
    id,
    value: {
      email: "test@example.invalid",
      verified: "2026-01-01",
      source: "fixture",
      proof: "fixture",
      consent: ["membership"],
    },
  });
d = await get();
assert.equal(d.audience.duplicates, 1);
await act({
  op: "settings",
  cfg: { ...d.cfg, offer: true, paused: false },
  version: d.version,
});
d = await get();
assert.equal(await work(), 0);
Object.assign(process.env, {
  VERCEL_ENV: "production",
  OUTREACH_LIVE: "approved",
  OUTREACH_PROVIDER: "gateway",
  OUTREACH_VENDOR: "member-test",
  OUTREACH_URL: "https://members.invalid/mail",
  OUTREACH_WEBHOOK: "m".repeat(40),
  CRON_SECRET: "c".repeat(40),
  OUTREACH_KEY: "dummy",
  OUTREACH_INBOUND: "example.invalid",
});
d = await get();
await act({
  op: "draft",
  f,
  start: Date.now() + 200,
  name: "test",
  digest: d.audience.digest,
});
d = await get();
const id = d.reports[0].id;
await assert.rejects(
  act({
    op: "draft",
    f,
    start: Date.now() + 1000,
    name: "duplicate",
    digest: d.audience.digest,
  }),
);
await assert.rejects(act({ op: "approve", id }));
const preview = await act({ op: "review", id });
assert.equal(preview.messages[0].subject, "A & B Roofing + WhoKnowsAPro.com");
for (const op of ["approve", "pause", "resume"]) await act({ op, id });
let sent = 0;
globalThis.fetch = async (url, r) => {
  sent++;
  assert.equal(JSON.parse(r.body).subject, "A & B Roofing + WhoKnowsAPro.com");
  return Response.json({ id: "fake" });
};
await new Promise((r) => setTimeout(r, 300));
assert.equal(await work(), 1);
assert.equal(await work(), 0);
assert.equal(sent, 1);
const j = await sqlOne("SELECT * FROM crm_job WHERE provider LIKE '%:fake'");
const raw = JSON.stringify({ event: "reply", receipt: "fake", id: "evt0" });
const ts = Math.floor(Date.now() / 1000);
const h = new Headers({
  "x-crm-channel": "membership",
  "x-crm-timestamp": ts,
  "x-crm-signature": createHmac("sha256", process.env.OUTREACH_WEBHOOK)
    .update("membership." + ts + "." + raw)
    .digest("base64url"),
});
assert.equal(await webhook(raw + " ", h), 401);
assert.equal(await webhook(raw, h), 204);
assert.equal((await get()).stats.Replies, 1);
assert.equal(await unsubscribe(signed(j.id) + "x"), false);
assert.equal(await unsubscribe(signed(j.id)), true);
assert.equal((await get()).audience.count, 0);
await sqlRun(
  "INSERT INTO businesses(id,name,slug,main_slug,region,trade,location,website,owner_email,approved,updated_at) VALUES('fixture0','A & B Roofing','fixture0','fixture','pensacola-fl','roofing','','','admin@example.invalid',1,1)",
);
await act({ op: "trial", id: "fixture" });
const tier = async () =>
  (await withFounding([{ main_slug: "fixture", tier: "free" }]))[0].tier;
assert.equal(await tier(), "enhanced");
await sqlRun("UPDATE crm_trial SET expiry=1");
assert.equal(await tier(), "free");
await sqlRun(
  "INSERT INTO subscriptions(id,business_id,business_slug,stripe_customer_id,plan,status,created_at,updated_at) VALUES('test','fixture0','fixture','fake','featured','active',1,1)",
);
assert.equal((await get()).stats["MRR · list price"], "$99");
console.log("integration passed");
const { stripe } = await import("./lib/stripe.ts");
process.env.STRIPE_SECRET_KEY = "sk_test_mock";
stripe().invoices.list = async function* () {
  yield {
    id: "in_mock",
    parent: { subscription_details: { subscription: "test" } },
    amount_paid: 9900,
    currency: "usd",
    status_transitions: { paid_at: Math.ceil(Date.now() / 1000) },
  };
};
await act({ op: "sync" });
await act({ op: "sync" });
assert.equal((await get()).metrics["Paid invoices · gross"], "$99.00");
import { channel } from "./lib/outreach/provider.mjs";
import { audit } from "./lib/outreach/audit.mjs";
const { contacts } = await (await import("./lib/outreach/server.mjs")).data();
assert.ok(audit(contacts).includes("Pensacola"));
const bx = "other";
await act({
  op: "contact",
  id: bx,
  value: {
    revision: (await dashboard({ f, selected: bx })).selected.revision,
    email: "trade@example.invalid",
    verified: "2026-01-01",
    source: "https://example.invalid",
    consent: [],
  },
});
const p = { type: "prospecting", priority: true };
await act({
  op: "research",
  city: "Cantonment",
  category: "General contractors",
  business: "Unlisted",
  note: "No campaign",
});
assert.equal((await dashboard({ f: p })).research[0].city, "Cantonment");
assert.equal((await dashboard({ f: p })).total, 2);
await assert.rejects(
  act({
    op: "contact",
    id: bx,
    value: {
      revision: (await dashboard({ f, selected: bx })).selected.revision,
      email: "trade@example.invalid",
      consent: ["updates"],
      source: "test",
      verified: "2026-01-01",
      proof: "call",
    },
  }),
);
assert.equal((await dashboard({ f: p })).audience.count, 0);
await act({ op: "call", id: bx, note: "Reached owner. No consent given." });
await act({
  op: "businessReview",
  id: bx,
  email: "trade@example.invalid",
  us: true,
  basis: "Fixture review of US business scope.",
});
assert.equal(channel("prospecting").ready, false);
Object.assign(process.env, {
  B2B_PROVIDER: "resend",
  B2B_VENDOR: "mock",
  B2B_URL: "https://test.invalid/api",
  B2B_POLICY: "reviewed",
  B2B_KEY: "test-only",
  B2B_FROM: "business@example.invalid",
  B2B_INBOUND: "reply.example.invalid",
  B2B_WEBHOOK: "w".repeat(40),
});
assert.equal(channel("prospecting").ready, false);
process.env.B2B_PROVIDER = "gateway";
const { live } = await import("./lib/outreach/server.mjs");
assert.equal(live("prospecting"), false);
process.env.B2B_LIVE = "approved";
assert.equal(live("prospecting"), true);
assert.equal(channel("prospecting").ready, true);
let view = await dashboard({ f: p });
assert.equal(view.audience.count, 1);
assert.equal((await get()).audience.count, 0);
await act({
  op: "draft",
  name: "Prospecting",
  start: Date.now() + 50,
  f: p,
  digest: view.audience.digest,
});
const k = (await dashboard({ f: p })).reports[0].id;
const checked = await act({ op: "review", id: k });
assert.equal(checked.messages.length, 1);
await act({ op: "approve", id: k });
let called = 0;
globalThis.fetch = async (url, req) => {
  assert.equal(url, "https://test.invalid/api");
  const message = JSON.parse(req.body);
  assert.equal(message.purpose, "prospecting");
  assert.equal(
    message.from,
    "Mark | WhoKnowsAPro.com <business@example.invalid>",
  );
  assert.equal(message.subject, "Other + WhoKnowsAPro.com");
  called++;
  return Response.json({ id: "accepted" });
};
await new Promise((r) => setTimeout(r, 100));
await work();
assert.equal(called, 1);
const body = JSON.stringify({
  event: "complained",
  receipt: "accepted",
  id: "evt1",
});
const stamp = Math.floor(Date.now() / 1000);
const sig = createHmac("sha256", process.env.B2B_WEBHOOK)
  .update("prospecting." + stamp + "." + body)
  .digest("base64url");
const headers = new Headers({
  "x-crm-channel": "prospecting",
  "x-crm-timestamp": stamp,
  "x-crm-signature": sig,
});
assert.equal(await webhook(body + "!", headers), 401);
const switched = new Headers(headers);
switched.set("x-crm-channel", "membership");
assert.equal(await webhook(body, switched), 401);
assert.equal(await webhook(body, headers), 204);
assert.equal(await webhook(body, headers), 204);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_block WHERE reason='complained'"))
    .n,
  1,
);
console.log(
  "Purpose separation, provider, call, preview and complaint tests passed",
);
await act({ op: "stop" });
assert.equal((await get()).cfg.paused, true);
assert.equal((await dashboard({ f }, true)).stats.Sent, "—");
console.log("Stripe fixture, emergency stop, preview isolation passed");
const { deliver } = await import("./lib/outreach/provider.mjs");
Object.assign(process.env, {
  B2B_FROM: "mark@business.invalid",
  B2B_PROVIDER: "emailpal",
  B2B_MAILBOX: "mbx_test",
});
assert.equal(channel("prospecting").ready, false);
process.env.B2B_NATIVE_VERIFIED = "yes";
const native = channel("prospecting");
assert(native.ready);
const ms = {
  subject: "Mock + WhoKnowsAPro.com",
  text: "Mock body",
  html: "<p>Mock body</p>",
};
const spec = { f: p, provider: native.fingerprint };
let display = "Incorrect sender",
  sends = 0;
const demo = { id: "ep-test", email: "ep@example.invalid" };
globalThis.fetch = async (url, init) => {
  if (url.endsWith("/mailboxes/mbx_test"))
    return Response.json({
      id: native.mailbox,
      email: native.sender,
      display_name: display,
    });
  assert.equal(url, "https://www.emailpal.io/api/public/v1/inbox/send");
  assert.deepEqual(JSON.parse(init.body), {
    mailbox_id: "mbx_test",
    to: [demo.email],
    subject: ms.subject,
    body: ms.text,
    html: ms.html,
  });
  assert.equal(init.headers["Idempotency-Key"], demo.id);
  sends++;
  return Response.json({ id: "out_fixture" }, { status: 202 });
};
assert.equal((await deliver(spec, demo, ms, "test")).status, 409);
assert.equal(sends, 0);
display = "Mark | WhoKnowsAPro.com";
const accepted = await (await deliver(spec, demo, ms, "test")).json();
assert.equal(sends, 1);
await sqlRun(
  "INSERT INTO crm_job(id,email,state,provider,business,campaign) VALUES(?,?,'sent',?,'other',?)",
  [demo.id, demo.email, accepted.id, k],
);
const ep = JSON.stringify({
  id: "ep-event",
  type: "message.delivery_updated",
  data: { id: "out_fixture", delivery_status: "bounced" },
});
const auth = new Headers({
  "EmailPal-Signature":
    "t=" +
    stamp +
    ",v1=" +
    createHmac("sha256", native.auth)
      .update(stamp + "." + ep)
      .digest("hex"),
});
assert.equal(await webhook(ep + " ", auth), 401);
assert.equal(await webhook(ep, auth), 204);
assert.equal(await webhook(ep, auth), 204);
assert.equal(
  (await sqlOne("SELECT reason FROM crm_block WHERE email=?", [demo.email]))
    .reason,
  "bounced",
);
console.log(
  "EmailPal mocked sender, acceptance, signature and suppression checks passed",
);
