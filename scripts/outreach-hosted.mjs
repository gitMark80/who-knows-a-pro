// Run after a build. Exercise compiled routes with an isolated, non-delivering
// administrator on loopback. This address is never allowlisted by the deployed app.
import { createClient } from "@libsql/client";
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";

const env = process.env,
  url = env.TURSO_DATABASE_URL;
const local = url?.startsWith("file:") && !env.VERCEL;
if (!local) {
  assert(
    env.VERCEL_ENV === "preview" &&
      env.VERCEL_GIT_COMMIT_REF === "dev/outreach-crm",
  );
  assert(
    env.VERCEL_PROJECT_ID === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC" &&
      env.CRM_STAGING_BACKUP_KEY,
  );
  assert(
    new URL(url).hostname.endsWith(".turso.io") &&
      !/prod/i.test(new URL(url).hostname),
  );
  assert(!env.OUTREACH_LIVE && !env.B2B_LIVE && env.ADMIN_EMAIL);
}
const token = randomBytes(32).toString("hex");
const email = "qa-" + randomBytes(16).toString("hex") + "@example.invalid";
const digest = createHash("sha256").update(token).digest("hex");
const db = createClient({ url, authToken: env.TURSO_AUTH_TOKEN });
const port = "37861",
  origin = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port],
  {
    env: {
      PATH: env.PATH,
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      VERCEL_ENV: "preview",
      ADMIN_EMAIL: email,
      CRM_ENABLED: "true",
      TURSO_DATABASE_URL: url,
      TURSO_AUTH_TOKEN: env.TURSO_AUTH_TOKEN,
    },
    stdio: "ignore",
  },
);
let phase = "startup";
const req = (path, init = {}) =>
  fetch(origin + path, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(45000),
  });
try {
  for (let i = 0; i < 60; i++) {
    if (
      await req("/admin")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(500);
  }
  phase = "anonymous";
  const post = (
    cookie = "",
    body = { op: "read", f: { type: "prospecting", priority: true } },
    site = origin,
  ) =>
    req("/api/outreach", {
      method: "POST",
      headers: { cookie, origin: site, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  assert((await post()).status === 403);
  assert((await req("/admin/outreach")).status === 307);
  assert((await req("/api/outreach/cron")).status === 401);
  assert(
    (await req("/api/outreach/events", { method: "POST", body: "{}" }))
      .status === 401,
  );
  phase = "single-use verification";
  const now = Date.now();
  await db.execute({
    sql: "INSERT INTO admin_login_tokens(token_hash,email,expires_at,created_at) VALUES(?,?,?,?)",
    args: [digest, email, now + 60000, now],
  });
  const verify = () =>
    req("/api/admin/verify", {
      method: "POST",
      headers: { origin },
      body: new URLSearchParams({ token }),
    });
  const responses = await Promise.all([verify(), verify()]);
  const cookies = responses
    .map((r) => r.headers.get("set-cookie"))
    .filter(Boolean);
  assert(
    cookies.length === 1 &&
      /HttpOnly/i.test(cookies[0]) &&
      /SameSite=lax/i.test(cookies[0]),
  );
  const cookie = cookies[0].split(";")[0];
  phase = "authenticated access";
  assert((await post(cookie, {}, "https://example.invalid")).status === 403);
  assert((await req("/admin/outreach", { headers: { cookie } })).ok);
  const read = await post(cookie);
  assert(read.ok && read.headers.get("cache-control").includes("no-store"));
  const view = await read.json();
  assert(!view.live && !view.readOnly && view.cfg.paused && view.total > 0);
  const audit = await post(cookie, { op: "audit" });
  assert(audit.ok);
  const totals = (await audit.text())
    .split("\r\n")
    .filter((s) => /^"(All|Priority)"/.test(s));
  assert(
    totals.length === 2 &&
      totals.every((s) => /^"(All|Priority)","",""(,"[0-9]+")+$/.test(s)),
  );
  console.log("CRM staging aggregates", totals.join(" | "));
  console.log(
    "CRM hosted HTTP checks passed",
    JSON.stringify({ priority: view.total, admin: true, delivery: false }),
  );
} catch (e) {
  console.error("CRM HTTP check stopped at", phase, e.code || "check failed");
  process.exitCode = 1;
} finally {
  if (server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  // Only ephemeral data created by this invocation.
  await db.batch(
    [
      { sql: "DELETE FROM admin_sessions WHERE email=?", args: [email] },
      {
        sql: "DELETE FROM admin_login_tokens WHERE email=? AND token_hash=?",
        args: [email, digest],
      },
    ],
    "write",
  );
  db.close();
}
