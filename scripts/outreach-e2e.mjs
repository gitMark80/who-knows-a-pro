// Local compiled-app rehearsal with fresh storage and a file-only outbox.
// No service environment or user messages are inherited by the child process.
import { createClient } from "@libsql/client";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import { ddl } from "../lib/outreach/schema.mjs";
const dir = mkdtempSync(join(tmpdir(), "outreach-"));
const url = "file:" + join(dir, "local.db");
const db = createClient({ url });
const port = "38653",
  origin = "http://127.0.0.1:" + port;
const outbox = join(dir, "messages");
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", port, "-H", "127.0.0.1"],
  {
    env: {
      PATH: process.env.PATH,
      TURSO_DATABASE_URL: url,
      NODE_ENV: "production",
      CRM_ENABLED: "true",
      SITE_URL: origin,
      ADMIN_EMAIL: "qa@example.invalid",
      EMAIL_OUTBOX_FILE: outbox,
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: "ignore",
  },
);
const fetchLocal = (path, init = {}) =>
  fetch(origin + path, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(35000),
  });
const post = (path, body, cookie = "", form = false) =>
  fetchLocal(path, {
    method: "POST",
    headers: {
      cookie,
      origin,
      ...(form ? {} : { "content-type": "application/json" }),
    },
    body: form ? new URLSearchParams(body) : JSON.stringify(body),
  });
const messages = () =>
  readFileSync(outbox, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
const token = () =>
  messages()
    .at(-1)
    .html.match(/token=([a-z0-9]+)/i)[1];
const one = async (sql) => (await db.execute(sql)).rows[0];
const cookie = (r) => r.headers.get("set-cookie")?.split(";")[0];
try {
  for (let i = 0; i < 60; i++) {
    if (
      await fetchLocal("/admin")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(500);
  }
  assert(server.exitCode === null);
  await db.batch(ddl, "write");
  assert((await post("/api/admin/login", { email: "qa@example.invalid" })).ok);
  const admin = await post("/api/admin/verify", { token: token() }, "", true);
  const session = cookie(admin);
  assert(session?.startsWith("admin_session="));
  const api = async (body) => {
    const r = await post("/api/outreach", body, session);
    const response = await r.json();
    assert(r.ok, response.error);
    return response;
  };
  assert.equal(
    (await post("/api/outreach", { op: "bavimailConnect" })).status,
    403,
  );
  assert.equal(
    (await post("/api/outreach", { op: "bavimailConnect" }, session)).status,
    400,
  );
  assert.equal(
    (
      await post("/api/outreach/bavimail", {
        event_type: "email.outbound.bounced",
      })
    ).status,
    401,
  );
  assert.equal(
    (await post("/api/outreach/bavimail", { padding: "x".repeat(256001) }))
      .status,
    413,
  );
  const privateTest = {
    op: "sendSelfTest",
    confirm: true,
    requestId: "11111111-2222-4333-8444-555555555555",
  };
  assert.equal((await post("/api/outreach", privateTest)).status, 403);
  assert.equal((await post("/api/outreach", privateTest, session)).status, 400);
  assert.equal(
    (
      await fetchLocal("/api/outreach", {
        method: "POST",
        headers: {
          origin: "https://other.invalid",
          cookie: session,
          "content-type": "application/json",
        },
        body: JSON.stringify(privateTest),
      })
    ).status,
    403,
  );
  const invalidTest = "/api/outreach/unsubscribe?t=self_" + "0".repeat(64);
  assert.match(
    await (await fetchLocal(invalidTest)).text(),
    /Test unsubscribe/,
  );
  assert.equal((await post(invalidTest, {})).status, 400);
  assert.match(
    await (await fetchLocal("/api/outreach/unsubscribe?t=regular")).text(),
    /Unsubscribe from all marketing/,
  );
  const base = { region: "pensacola-fl", trade: "roofing" };
  let owner;
  for (const name of ["first", "second"]) {
    const input = {
      ...base,
      contactName: "Test Owner",
      email: "owner@" + name + ".invalid",
      businessName: name + " test roofs",
      website: "https://" + name + ".invalid",
      location: "Test Market",
      formMs: 4500,
    };
    const submit = await post("/api/claim", input);
    assert(submit.ok, "registration");
    const t = token();
    const form = await (await fetchLocal("/claim/verify?token=" + t)).text();
    assert(
      form.includes("directoryUpdates") &&
        !/<input[^>]*name="directoryUpdates"[^>]*checked/.test(form),
    );
    const confirm = await post(
      "/api/verify-claim",
      { token: t, ...(name === "first" ? { directoryUpdates: "yes" } : {}) },
      "",
      true,
    );
    assert(cookie(confirm)?.startsWith("pro_session="), "owner sign in");
    assert(
      !cookie(
        await post(
          "/api/verify-claim",
          { token: t, directoryUpdates: "yes" },
          "",
          true,
        ),
      ),
    );
    owner = cookie(confirm);
  }
  assert.equal((await one("SELECT count(*) n FROM crm_permission")).n, 1);
  const f = { type: "updates", city: "Pensacola" };
  const view = await api({ op: "read", f });
  assert.equal(view.audience.count, 1);
  const { id } = view.audience.sample[0];
  await api({ op: "call", id, note: "Demo only. No additional permissions." });
  assert.equal(
    (await api({ op: "read", f, selected: id })).timeline[0].event,
    "Phone call",
  );
  await api({
    op: "draft",
    f,
    name: "Demo news",
    start: Date.now() + 60000,
    digest: view.audience.digest,
  });
  const draft = (await api({ op: "read", f })).reports[0];
  assert(draft.sandbox);
  assert.equal(
    (await post("/api/outreach", { op: "approve", id: draft.id }, session))
      .status,
    400,
  );
  const preview = await api({ op: "review", id: draft.id });
  assert.equal(
    preview.messages[0].subject,
    "first test roofs + WhoKnowsAPro.com",
  );
  assert.equal(preview.target.email, "owner@first.invalid");
  assert(preview.messages[0].text.includes("/business/first-test-roofs"));
  await api({ op: "approve", id: draft.id });
  assert.equal(messages().length, 3);
  await api({ op: "cancel", id: draft.id });
  const lead = {
    ...base,
    name: "Quote",
    email: "visitor@example.invalid",
    phone: "555-0100",
    zip: "32501",
    jobDescription: "Demo only",
    preferredContactMethod: "email",
    formMs: 5000,
  };
  assert((await post("/api/leads", lead)).ok);
  assert.equal((await one("SELECT routed FROM leads")).routed, 0);
  const business = await one(
    "SELECT id FROM businesses WHERE main_slug='first-test-roofs'",
  );
  await db.execute({
    sql: "INSERT INTO featured_slots(id,region,trade,business_id,business_slug,status,updated_at) VALUES('slot','pensacola-fl','roofing',?,'first-test-roofs','active',1)",
    args: [business.id],
  });
  assert.equal(
    (await post("/api/checkout", { ...base, plan: "featured" }, owner)).status,
    409,
  );
  assert((await post("/api/leads", { ...lead, name: "Second" })).ok);
  assert.equal(
    (
      await one(
        "SELECT routed_business_id FROM leads WHERE name='Second' AND routed=1 AND business_notification_status='sent'",
      )
    ).routed_business_id,
    business.id,
  );
  assert.equal(messages().length, 6);
  for (const path of [
    "/",
    "/pensacola-fl",
    "/pensacola-fl/roofing",
    "/business/first-test-roofs",
    "/sitemap.xml",
    "/privacy",
  ]) {
    const response = await fetchLocal(path);
    assert(response.ok, path);
    const html = await response.text();
    assert(
      !html.includes("owner@first.invalid") &&
        !html.includes("visitor@example.invalid") &&
        !html.includes("No additional permissions"),
      "private content leaked on " + path,
    );
  }
  console.log(
    "Compiled app passed sign-in, new registrations, opt-in, decline, replay, phone history, private data, campaign preview, approval, cancellation, quote routing and Featured exclusivity. File-only notifications.",
  );
} finally {
  if (server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
