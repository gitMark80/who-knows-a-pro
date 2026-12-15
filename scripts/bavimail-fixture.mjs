// Loaded by outreach-integration.mjs inside a disposable directory and database.
import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { sqlBatch, sqlOne, sqlRun } from "./db/runtime.ts";
import { ddl } from "./lib/outreach/schema.mjs";
import {
  bavimailSender as sender,
  bavimailWebhook,
  bavimailMailbox,
} from "./lib/outreach/bavimail.mjs";
import { dashboard, action, live } from "./lib/outreach/server.mjs";
import { record, work, unsubscribe } from "./lib/outreach/delivery.mjs";
import { channel } from "./lib/outreach/provider.mjs";

assert.equal(process.env.TURSO_DATABASE_URL, "file:bavimail.db");
const secret = "af".repeat(32),
  apiKey = "ak_fixture_only";
const box = {
  id: randomUUID(),
  provider: "bavimail",
  full_email: sender,
  is_active: true,
  domain_status: "verified",
  domain_id: randomUUID(),
};
const domain = {
  id: box.domain_id,
  domain: "outreach.whoknowsapro.com",
  status: "verified",
  is_active: true,
  inbound_enabled: true,
  mail_from_status: "success",
};
const hookId = randomUUID(),
  receipt = randomUUID(),
  thread = randomUUID(),
  inbound = randomUUID();
const email = "local@example.invalid";
let lastBody,
  hook,
  requests = 0,
  sends = 0,
  reads = 0,
  registrations = 0,
  detailThread = thread,
  detailSender = email,
  dmarc = "PASS",
  dropResponse = false;
globalThis.fetch = async (url, options) => {
  requests++;
  const { origin, pathname } = new URL(url);
  assert.equal(origin, "https://api.bavimail.com");
  assert.equal(options.headers["x-api-key"], apiKey);
  assert.equal(options.headers.Authorization, undefined);
  assert.equal(options.redirect, "error");
  const body = options.body && JSON.parse(options.body);
  const json = (x) => Response.json(x);
  if (pathname === "/inboxes")
    return json([{ ...box, provider: "google", id: randomUUID() }, box]);
  if (pathname === "/domains") return json([domain]);
  if (pathname === "/webhooks" && options.method === "GET")
    return json({ webhooks: hook ? [hook] : [] });
  if (pathname === "/webhooks") {
    assert.equal(body.url, "https://whoknowsapro.com/api/outreach/bavimail");
    assert.equal(body.event_types.length, 5);
    registrations++;
    hook = { ...body, id: hookId, status: "pending_verification" };
    return json({ ...hook, secret });
  }
  if (pathname === "/webhooks/" + hookId + "/resend-verification")
    return json(hook);
  if (pathname === "/webhooks/" + hookId + "/verify") {
    assert.deepEqual(body, { verification_code: "challenge" });
    hook.status = "active";
    hook.verified_at = new Date().toISOString();
    return json(hook);
  }
  if (pathname === "/outbound-emails") {
    sends++;
    lastBody = body;
    assert.equal(body.inbox_id, box.id);
    assert.equal(body.track_opens, false);
    assert.equal(body.track_clicks, false);
    assert.equal(
      body.headers["List-Unsubscribe-Post"],
      "List-Unsubscribe=One-Click",
    );
    assert.ok(
      body.body.includes(body.headers["List-Unsubscribe"].slice(1, -1)),
    );
    assert.match(body.body, /Advertisement/);
    assert.deepEqual(body.to_emails, [email]);
    if (dropResponse) throw Error("No response");
    return json({
      id: receipt,
      inbox_id: box.id,
      thread_id: thread,
      from_email: sender,
      to_emails: [email],
      status: "queued",
    });
  }
  if (pathname === "/inbound-emails/" + inbound) {
    reads++;
    return json({
      id: inbound,
      inbox_id: box.id,
      inbox_address: sender,
      from_address: detailSender,
      verdicts: { dmarc },
      thread_id: detailThread,
      body_text: "do not persist this",
    });
  }
  assert.fail(pathname);
};
await sqlBatch(ddl.map((sql) => ({ sql })));
const act = (op, args = {}) => action({ op, ...args }, "fixture");
const f = { type: "membership" };
const view = () => dashboard({ f });
Object.assign(process.env, {
  BAVIMAIL_API_KEY: apiKey,
  VERCEL_ENV: "preview",
  OUTREACH_PROVIDER: "bavimail",
  OUTREACH_FROM: sender,
});
await assert.rejects(act("bavimailConnect"));
assert.equal(requests, 0);
process.env.VERCEL_ENV = "production";
assert.equal((await act("bavimailCheck")).status, "missing");
box.is_active = false;
await assert.rejects(act("bavimailConnect"));
box.is_active = true;
assert.equal((await act("bavimailConnect")).status, "pending_verification");
await act("bavimailConnect");
assert.equal(registrations, 1);
assert.equal(live(), false);
await assert.rejects(bavimailMailbox());
const stored = (await sqlOne("SELECT value FROM crm_config WHERE id=2")).value;
for (const value of [secret, apiKey]) assert(!stored.includes(value));
const submit = (body, age = 0, extra = "") => {
  const ts = String(Math.floor(Date.now() / 1000) - age);
  const raw = JSON.stringify(body);
  const signature = createHmac("sha256", Buffer.from(secret, "hex"))
    .update(ts + "." + raw)
    .digest("hex");
  return bavimailWebhook(
    Buffer.from(raw + extra),
    new Headers({
      "x-webhook-timestamp": ts,
      "x-webhook-signature": "sha256=" + signature,
    }),
    record,
  );
};
const challenge = {
  type: "webhook.verification",
  verification_code: "challenge",
};
assert.equal(await submit(challenge, 301), 401);
assert.equal(await submit(challenge, 0, " "), 401);
assert.equal(await submit(challenge), 200);
assert.equal(
  await submit({
    data: { id: randomUUID(), response: "The webhook has been sent" },
  }),
  200,
);
assert.equal((await act("bavimailCheck")).status, "active");
assert.equal(await bavimailMailbox(), box.id);
process.env.BAVIMAIL_API_KEY = "ak_different_fixture";
await assert.rejects(submit(challenge));
process.env.BAVIMAIL_API_KEY = apiKey;
hook.status = "disabled";
await assert.rejects(bavimailMailbox());
hook.status = "active";
domain.mail_from_status = "pending";
await assert.rejects(bavimailMailbox());
domain.mail_from_status = "success";
box.signature_html = "Changed";
await assert.rejects(bavimailMailbox());
delete box.signature_html;
const screen = JSON.stringify(await view());
for (const value of [apiKey, secret, JSON.parse(stored).box])
  assert(!screen.includes(value));
assert.equal(await work(), 0);
assert.equal(sends, 0);
assert.equal((await view()).audience.count, 0);
Object.assign(process.env, {
  OUTREACH_LIVE: "approved",
  CRON_SECRET: "test".repeat(10),
});
assert(!live());
process.env.OUTREACH_NATIVE_VERIFIED = "yes";
assert(live());
process.env.B2B_PROVIDER = "bavimail";
assert(!live() && !channel("prospecting").ready);
delete process.env.B2B_PROVIDER;
const d = await view();
await act("settings", { cfg: { ...d.cfg, paused: false }, version: d.version });
await act("contact", {
  id: "fixture",
  value: {
    email,
    verified: "2026-01-01",
    source: "fixture",
    proof: "test only",
    consent: ["membership"],
  },
});
const audience = (await view()).audience;
assert.equal(audience.count, 1);
await act("draft", {
  f,
  start: Date.now() + 100,
  digest: audience.digest,
  name: "Bavimail mock",
});
const id = (await view()).reports[0].id;
await act("review", { id });
await act("approve", { id });
await sqlRun("UPDATE crm_job SET due=1 WHERE step=0");
assert.equal(await work(), 1);
assert.equal(sends, 1);
assert.equal(
  (await sqlOne("SELECT provider FROM crm_job WHERE step=0")).provider,
  ["bavimail", box.id, receipt, thread].join(":"),
);
const event = (kind) => ({
  event_type: "email.outbound." + kind,
  event_id: randomUUID(),
  data: { email_id: receipt, from_email: sender, to_emails: [email] },
});
assert.equal(await submit(event("delivered")), 204);
const reply = {
  event_type: "email.inbound.received",
  event_id: randomUUID(),
  data: {
    email_id: inbound,
    inbox_id: box.id,
    inbox_address: sender,
    from_email: email,
  },
};
assert.equal(
  await submit({ ...reply, data: { ...reply.data, inbox_id: randomUUID() } }),
  204,
);
// A private reply address never expands the recipient list of an actual campaign.
const forwarded = "mock" + randomUUID().replaceAll("-", "") + "@gmail.com";
const pair = createHash("sha256")
  .update(email + "\n" + forwarded)
  .digest("hex");
const forwardedReply = {
  ...reply,
  event_id: randomUUID(),
  data: { ...reply.data, from_email: forwarded.toUpperCase() },
};
process.env.ADMIN_EMAIL = email;
process.env.CRM_TEST_REPLY_PAIR_SHA256 = pair;
detailSender = forwarded;
assert.equal(await submit(forwardedReply), 204);
assert.equal((await view()).stats.Replies, 0);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_job WHERE state='pending'")).n,
  3,
);
delete process.env.CRM_TEST_REPLY_PAIR_SHA256;
detailSender = email;
assert.equal(reads, 0);
detailThread = randomUUID();
assert.equal(await submit(reply), 204);
assert.equal((await view()).stats.Replies, 0);
detailThread = thread;
delete process.env.OUTREACH_LIVE;
assert.equal(await submit(reply), 204);
assert.equal(await submit(reply), 204);
assert.equal(reads, 2);
assert.equal((await view()).stats.Replies, 1);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_job WHERE state='stopped'")).n,
  3,
);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_log WHERE event='reply'")).n,
  1,
);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_log WHERE detail LIKE '%do not persist%'"),
  null,
);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_block WHERE email=?", [email]),
  null,
);
const complaint = event("complained");
assert.equal(
  await submit({
    ...complaint,
    data: { ...complaint.data, email_id: randomUUID() },
  }),
  204,
);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_block WHERE email=?", [email]),
  null,
);
assert.equal(await submit(complaint), 204);
assert.equal(await submit(complaint), 204);
assert.equal(
  (await sqlOne("SELECT reason FROM crm_block WHERE email=?", [email])).reason,
  "complained",
);
assert.equal(await submit(event("bounced")), 204);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_log WHERE event='bounced'")).n,
  1,
);
// Simulate a lost response for a fresh reviewed draft in the isolated database.
await sqlRun("UPDATE crm_campaign SET state='complete'");
await sqlRun("DELETE FROM crm_block");
await sqlRun("DELETE FROM crm_job");
process.env.OUTREACH_LIVE = "approved";
dropResponse = true;
await act("draft", {
  f,
  start: Date.now() + 500,
  digest: (await view()).audience.digest,
  name: "Lost receipt",
});
const next = (await view()).reports.find((r) => r.name === "Lost receipt").id;
await act("review", { id: next });
await act("approve", { id: next });
await sqlRun("UPDATE crm_job SET due=1 WHERE step=0");
assert.equal(await work(), 0);
assert.equal(sends, 2);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_job WHERE state='stopped'")).n,
  4,
);
assert.equal(await work(), 0);
assert.equal(sends, 2);
console.log(
  "Bavimail mock passed registration, signatures, verification, inbox binding, opt-in, thread matching, suppression and no resend after a lost receipt",
);

// The private test uses the saved template and authenticated admin inbox only.
process.env.ADMIN_EMAIL = email;
const testRequest = () => ({
  op: "sendSelfTest",
  confirm: true,
  requestId: randomUUID(),
});
const status = () => action({ op: "selfTestStatus" }, email);
const send = (b = testRequest()) => action(b, email);
const firstRequest = testRequest();
const priorJobs = await sqlOne("SELECT count(*) n FROM crm_job");
await assert.rejects(send(), /Pause/);
await act("stop");
process.env.VERCEL_ENV = "preview";
await assert.rejects(send());
process.env.VERCEL_ENV = "production";
delete process.env.OUTREACH_LIVE;
delete process.env.OUTREACH_NATIVE_VERIFIED;
delete process.env.OUTREACH_ADDRESS;
delete process.env.OUTREACH_SECRET;
delete process.env.OUTREACH_PROVIDER;
await assert.rejects(action(testRequest(), "someone@example.invalid"));
await assert.rejects(send({ ...testRequest(), confirm: false }));
await assert.rejects(
  send({ ...testRequest(), email: "customer@example.invalid" }),
);
await assert.rejects(
  send({ ...testRequest(), cc: ["customer@example.invalid"] }),
);
hook.status = "disabled";
await assert.rejects(send(), /No test was sent/);
hook.status = "active";
await sqlRun("INSERT INTO crm_block VALUES(?,?,?)", [
  email,
  "unsubscribe",
  Date.now(),
]);
await assert.rejects(send(), /No new test/);
await sqlRun("DELETE FROM crm_block WHERE email=?", [email]);
assert.equal(sends, 2);
assert.equal((await status()).requested, null);
dropResponse = false;
const attempts = await Promise.allSettled([
  send(firstRequest),
  send(firstRequest),
]);
assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
assert.equal(sends, 3);
await assert.rejects(send(), /No new test/);
const current = await status();
assert(current.events.accepted);
assert(!current.events.delivered);
assert(!JSON.stringify(current).includes("self_"));
assert.equal(current.email, email);
assert.match(lastBody.subject, /^\[Test [a-f0-9]+\] Sample Roofing/);
assert.match(lastBody.body, /Private test/);
assert.match(lastBody.body, /Pensacola/);
assert.deepEqual(lastBody.to_emails, [email]);
assert(!lastBody.cc_emails && !lastBody.bcc_emails);
const link = lastBody.headers["List-Unsubscribe"].slice(1, -1);
const opt = new URL(link).searchParams.get("t");
assert.match(opt, /^self_[a-f0-9]{64}$/);
assert.equal(await unsubscribe("self_" + "0".repeat(64)), false);
assert.equal(await submit(event("delivered")), 204);
assert((await status()).events.delivered);
const diagnosticReply = { ...reply, event_id: randomUUID() };
detailThread = randomUUID();
await submit(diagnosticReply);
assert(!(await status()).events.reply);
// A reply from the linked Gmail account may arrive after a test unsubscribe
// and after deployment. Never infer the mapping from the test recipient alone.
assert.equal(await unsubscribe(opt), true);
assert.equal(await unsubscribe(opt), true);
assert((await status()).events.unsubscribe && (await status()).events.stopped);
detailSender = forwarded;
detailThread = thread;
const priorReads = reads;
assert.equal((await status()).gmailReplyEnabled, false);
await submit(forwardedReply);
process.env.CRM_TEST_REPLY_PAIR_SHA256 = pair;
process.env.ADMIN_EMAIL = "new-admin@example.invalid";
await submit(forwardedReply);
process.env.ADMIN_EMAIL = email;
await submit({
  ...forwardedReply,
  data: { ...forwardedReply.data, from_email: "unrelated@example.invalid" },
});
assert.equal(reads, priorReads);
assert.equal((await status()).gmailReplyEnabled, true);
assert(!JSON.stringify(await status()).includes(pair));
assert(!JSON.stringify(await status()).includes(forwarded));
assert.equal(await submit(forwardedReply, 0, " "), 401);
await submit({
  ...forwardedReply,
  data: { ...forwardedReply.data, inbox_id: randomUUID() },
});
assert.equal(reads, priorReads);
detailSender = email;
await submit(forwardedReply);
detailSender = forwarded;
dmarc = "FAIL";
await submit(forwardedReply);
dmarc = undefined;
await submit(forwardedReply);
dmarc = "PASS";
detailThread = randomUUID();
await submit(forwardedReply);
assert(!(await status()).events.reply);
detailThread = thread;
assert.equal(await submit(forwardedReply), 204);
assert.equal(await submit(forwardedReply), 204);
assert((await status()).events.reply && (await status()).events.stopped);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_log WHERE actor=? OR detail LIKE ?", [
    forwarded,
    "%" + forwarded + "%",
  ]),
  null,
);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_log WHERE event='self.stopped'")).n,
  1,
);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_log WHERE event='self.reply'")).n,
  1,
);
assert.equal(
  (
    await sqlOne(
      "SELECT count(*) n FROM crm_log WHERE event='self.unsubscribe'",
    )
  ).n,
  1,
);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_block WHERE email=?", [email]),
  null,
);
// Test replies from the original admin address must still work as before.
detailSender = email;
await submit(diagnosticReply);
await submit(diagnosticReply);
assert.equal(
  (await sqlOne("SELECT count(*) n FROM crm_log WHERE event='self.reply'")).n,
  2,
);
assert.equal((await sqlOne("SELECT count(*) n FROM crm_job")).n, priorJobs.n);
assert.equal(
  await sqlOne("SELECT 1 FROM crm_log WHERE detail LIKE ?", ["%" + opt + "%"]),
  null,
);
assert.equal((await view()).cfg.paused, true);
assert.equal((await view()).stats.Sent, 0);
assert.equal(await work(), 0);
const clock = Date.now;
try {
  let now = clock() + 61000;
  Date.now = () => now;
  await assert.rejects(send(firstRequest), /No new test/);
  dropResponse = true;
  for (let i = 0; i < 4; i++) {
    assert((await send()).events.unknown);
    now += 61000;
  }
  await assert.rejects(send(), /No new test/);
  assert.equal(sends, 7);
  await submit(event("bounced"));
  assert.equal(
    await sqlOne("SELECT 1 FROM crm_block WHERE email=?", [email]),
    null,
  );
  now += 2 * 86400000;
  await assert.rejects(send(), /No new test/);
} finally {
  Date.now = clock;
}
console.log(
  "Self-test passed private Gmail reply matching, campaign isolation, admin binding, pause, isolation, replay, rate limits, receipts, replies, stop decision and test-only opt-out",
);
