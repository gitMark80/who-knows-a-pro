import { createHash, randomBytes } from "node:crypto";
import { config, sqlAll, sqlOne, sqlRun } from "@/db/runtime";
import { home, day, render, validEmail, validate } from "./model.mjs";
import {
  bavimailSender,
  bavimailMailbox,
  canConnectBavimail,
  hasTestGmail,
  sendBavimail,
} from "./bavimail.mjs";

// Isolate tests from contacts, campaigns, the worker and production suppression.
// Keep only a digest of the random unsubscribe capability, never the link itself.
const testId = (token) =>
  "self:" + createHash("sha256").update(token).digest("hex");
export const isTestToken = (token) => /^self_[0-9a-f]{64}$/.test(token);
export async function findTest(token) {
  if (!isTestToken(token)) return null;
  return sqlOne(
    "SELECT job id FROM crm_log WHERE job=? AND event='self.accepted'",
    [testId(token)],
  );
}

function recipient(actor) {
  const email = config("ADMIN_EMAIL").toLowerCase();
  if (
    !canConnectBavimail() ||
    !validEmail(email) ||
    email === bavimailSender ||
    typeof actor !== "string" ||
    actor.toLowerCase() !== email
  )
    throw new RangeError(
      "Sign in as the production CRM administrator with a separate receiving address.",
    );
  return email;
}

export async function testStatus(actor) {
  const email = recipient(actor);
  const latest = await sqlOne(
    "SELECT job,at FROM crm_log WHERE event='self.request' AND actor=? ORDER BY at DESC LIMIT 1",
    [email],
  );
  const events = latest
    ? await sqlAll(
        "SELECT event,at FROM crm_log WHERE job=? AND event LIKE 'self.%' ORDER BY at",
        [latest.job],
      )
    : [];
  return {
    email,
    gmailReplyEnabled: hasTestGmail(),
    requested: latest?.at ?? null,
    events: Object.fromEntries(events.map((e) => [e.event.slice(5), e.at])),
  };
}

export async function sendSelfTest(b, actor, cfg) {
  const email = recipient(actor);
  if (
    b.confirm !== true ||
    typeof b.requestId !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(b.requestId) ||
    Object.keys(b).some((k) => !["op", "confirm", "requestId"].includes(k))
  )
    throw new RangeError("Confirm a single test to your admin inbox.");
  if (cfg.paused !== true)
    throw new RangeError("Pause campaign delivery before running a test.");
  const step = cfg.templates.membership[0];
  if (!validate([step]))
    throw new RangeError("Check the first saved membership template.");
  let inbox;
  try {
    inbox = await bavimailMailbox();
  } catch {
    throw new RangeError(
      "Check the Bavimail reply connection, return path and inbox signature first. No test was sent.",
    );
  }
  const token = "self_" + randomBytes(32).toString("hex");
  const job = testId(token);
  const link = home + "/api/outreach/unsubscribe?t=" + token;
  const sample = {
    name: "Sample Roofing",
    owner: "Mark",
    city: "Pensacola",
    category: "Roofing",
    profile: home + "/pensacola-fl/roofing",
    slug: "sample-roofing",
  };
  const msg = render(
    step,
    sample,
    link,
    config("OUTREACH_ADDRESS") || "Test only · mailing address pending",
    null,
  );
  msg.subject = "[Test " + b.requestId.slice(0, 6) + "] " + msg.subject;
  msg.html =
    "<p><strong>Who Knows a Pro · Private test</strong><br>Reply to this email to check reply tracking. Unsubscribe below to test the link. Only this test will be affected.</p><hr>" +
    msg.html;

  // A single writer wins, including across deployments. Never retry an uncertain handoff.
  const now = Date.now();
  const lock = await sqlRun(
    `INSERT OR IGNORE INTO crm_log(id,at,actor,job,event)
     SELECT ?,?,?,?,'self.request'
     WHERE NOT EXISTS (SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused') IS NOT 1)
     AND NOT EXISTS (SELECT 1 FROM crm_block WHERE email=?)
     AND NOT EXISTS (SELECT 1 FROM crm_log WHERE actor=? AND event='self.request' AND at>?)
     AND (SELECT count(*) FROM crm_log WHERE actor=? AND event='self.request' AND at>?)<5
     AND NOT EXISTS (SELECT 1 FROM crm_log WHERE actor=? AND event IN ('self.bounced','self.complained'))`,
    [
      "self-request:" + b.requestId,
      now,
      email,
      job,
      email,
      email,
      now - 60000,
      email,
      now - day,
      email,
    ],
  );
  if (!lock.rowsAffected)
    throw new RangeError(
      "No new test was sent. Check the last test, delivery pause and any address blocks. Limit one per minute and five per 24 hours.",
    );
  let receipt;
  try {
    receipt = (await (await sendBavimail(inbox, { email }, msg, link)).json())
      .id;
  } catch {
    // An API timeout may mean the provider already received the message.
    receipt = null;
  }
  try {
    await sqlRun(
      "INSERT INTO crm_log(id,at,actor,job,event,detail) VALUES(?,?,?,?,?,?)",
      [
        job,
        Date.now(),
        email,
        job,
        receipt ? "self.accepted" : "self.unknown",
        receipt || "",
      ],
    );
  } catch {
    throw new RangeError(
      "Check Bavimail and your inbox before trying again. The CRM could not save the test receipt.",
    );
  }
  return testStatus(actor);
}
