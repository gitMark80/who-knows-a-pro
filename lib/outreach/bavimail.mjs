import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  createHash,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { config, sqlOne as one, sqlRun as run } from "@/db/runtime";
import { home, validEmail } from "./model.mjs";

export const bavimailSender = "mark@outreach.whoknowsapro.com";
export const bavimailRoot = "https://api.bavimail.com";
const endpoint = home + "/api/outreach/bavimail";
const events = {
  "email.outbound.delivered": "delivered",
  "email.outbound.bounced": "bounced",
  "email.outbound.complained": "complained",
  "email.outbound.failed": "failed",
  "email.inbound.received": "reply",
};
const uuid = (s) =>
  typeof s === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s);
const address = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");
const key = () => config("BAVIMAIL_API_KEY");
export function canConnectBavimail() {
  return (
    config("VERCEL_ENV") === "production" &&
    config("CRM_ENABLED") === "true" &&
    !!key() &&
    ![
      "RESEND_API_KEY",
      "OUTREACH_SECRET",
      "CRON_SECRET",
      "OUTREACH_KEY",
      "B2B_KEY",
    ].some((k) => key() === config(k))
  );
}

// Only call fixed, server-side API paths. Never relay provider payloads or credentials to the admin UI.
async function request(path, body, timeout = 4500) {
  if (!canConnectBavimail()) throw Error("Bavimail unavailable");
  const res = await fetch(bavimailRoot + path, {
    method: body ? "POST" : "GET",
    headers: { "x-api-key": key(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw Error("Bavimail request failed");
  return res.json();
}

// Row 1 holds public-facing CRM controls. Row 2 is never included in settings, exports or logs.
// Bind the one-time signing secret to this API key, webhook, inbox and callback URL.
function wrappingKey(id) {
  return hkdfSync("sha256", key(), id, endpoint, 32);
}
function seal({ id, secret }, inbox) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", wrappingKey(id), iv);
  cipher.setAAD(Buffer.from(inbox));
  const data = Buffer.concat([
    cipher.update(Buffer.from(secret, "hex")),
    cipher.final(),
  ]);
  return {
    id,
    inbox,
    box: Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64"),
  };
}
function unseal({ id, inbox, box }) {
  if (!uuid(id) || !uuid(inbox)) throw Error("Invalid connection");
  const bytes = Buffer.from(box, "base64");
  if (bytes.length !== 60) throw Error("Invalid signing secret");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    wrappingKey(id),
    bytes.subarray(0, 12),
  );
  decipher.setAAD(Buffer.from(inbox));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}
const saved = async () =>
  JSON.parse(
    (await one("SELECT value FROM crm_config WHERE id=2"))?.value || "{}",
  );
function subscribed(h) {
  return (
    uuid(h?.id) &&
    h.url === endpoint &&
    Array.isArray(h.event_types) &&
    Object.keys(events).every((event) => h.event_types.includes(event))
  );
}

class SetupError extends RangeError {}
async function inspect() {
  const [boxes, domains, hooks, state] = await Promise.all([
    request("/inboxes"),
    request("/domains"),
    request("/webhooks"),
    saved(),
  ]);
  const inbox = boxes.find(
    (b) =>
      b.provider === "bavimail" && address(b.full_email) === bavimailSender,
  );
  const domain = domains.find(
    (d) =>
      d.id === inbox?.domain_id && d.domain === bavimailSender.split("@")[1],
  );
  if (
    !uuid(inbox?.id) ||
    !inbox.is_active ||
    inbox.domain_status !== "verified" ||
    !domain?.is_active ||
    domain.status !== "verified" ||
    !domain.inbound_enabled
  )
    throw new SetupError(
      "Check the verified domain, active mark inbox and Receive mail setting in Bavimail.",
    );
  const matches = hooks.webhooks.filter((h) => h.url === endpoint);
  if (matches.length > 1)
    throw new SetupError(
      "Multiple matching callbacks found. Review Bavimail Webhooks.",
    );
  const hook = matches[0];
  if (hook) {
    if (!subscribed(hook) || hook.id !== state.id || state.inbox !== inbox.id)
      throw new SetupError(
        "A different webhook or inbox is registered. Review Bavimail Webhooks before reconnecting.",
      );
    unseal(state);
  }
  return {
    inbox,
    hook,
    state,
    mailFrom: domain.mail_from_status === "success",
    signature: !!inbox.signature_html?.trim(),
  };
}

// Explicit administrator action only. A connection never approves a campaign or changes delivery flags.
export async function bavimailSetup(connect = false) {
  if (!canConnectBavimail())
    throw new SetupError("Check the production Bavimail key and CRM settings.");
  try {
    const { inbox, hook, state, mailFrom, signature } = await inspect();
    const status = {
      sender: bavimailSender,
      mailFrom,
      signature,
      status: hook?.status || "missing",
    };
    if (!connect || hook?.status === "active") return status;
    if (hook) {
      if (hook.status !== "pending_verification")
        throw new SetupError("The webhook is disabled. Review it in Bavimail.");
      await request("/webhooks/" + hook.id + "/resend-verification", {});
      return status;
    }
    // Serialize double taps. An interrupted request can be reconciled with the provider after a minute.
    const lock = JSON.stringify({ creating: Date.now() });
    if (
      state.creating > Date.now() - 60000 ||
      !(
        await run(
          "INSERT INTO crm_config(id,value) VALUES(2,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE crm_config.value=?",
          [lock, JSON.stringify(state)],
        )
      ).rowsAffected
    )
      throw new SetupError("Connection in progress. Check again in a minute.");
    const created = await request("/webhooks", {
      url: endpoint,
      event_types: Object.keys(events),
      description: "Who Knows a Pro CRM replies and delivery",
    });
    if (!subscribed(created) || !/^[a-f0-9]{64}$/i.test(created.secret))
      throw Error("Invalid webhook");
    const result = await run(
      "UPDATE crm_config SET value=? WHERE id=2 AND value=?",
      [JSON.stringify(seal(created, inbox.id)), lock],
    );
    if (!result.rowsAffected) throw Error("Connection changed");
    return { ...status, status: "pending_verification" };
  } catch (e) {
    if (e instanceof SetupError) throw e;
    throw new SetupError(
      "Could not confirm the connection. Check Bavimail API permissions and the webhook status before retrying.",
    );
  }
}

// Run slow checks before the worker's final check for opt-outs, pause and cancellations.
export async function bavimailMailbox() {
  const { inbox, hook, mailFrom, signature } = await inspect();
  if (hook?.status !== "active" || !hook.verified_at || !mailFrom || signature)
    throw Error("Bavimail is not ready");
  return inbox.id;
}

export async function sendBavimail(inbox, job, msg, unsubscribe) {
  if (
    !uuid(inbox) ||
    !validEmail(job.email) ||
    !unsubscribe.startsWith(home + "/api/outreach/unsubscribe?t=") ||
    !msg.html.includes(unsubscribe) ||
    /[\r\n]/.test(msg.subject + unsubscribe)
  )
    throw Error("Invalid Bavimail message");
  const receipt = await request(
    "/outbound-emails",
    {
      inbox_id: inbox,
      to_emails: [job.email],
      subject: msg.subject,
      body: msg.html,
      track_opens: false,
      track_clicks: false,
      headers: {
        "List-Unsubscribe": "<" + unsubscribe + ">",
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    },
    8000,
  );
  if (
    !uuid(receipt.id) ||
    !uuid(receipt.thread_id) ||
    receipt.inbox_id !== inbox ||
    address(receipt.from_email) !== bavimailSender ||
    receipt.to_emails?.length !== 1 ||
    address(receipt.to_emails[0]) !== job.email ||
    !["queued", "sending", "sent", "delivered"].includes(receipt.status)
  )
    throw Error("Reconcile Bavimail receipt");
  // Both IDs are immutable. No new columns or storage of message bodies are needed.
  return Response.json({
    id: ["bavimail", inbox, receipt.id, receipt.thread_id].join(":"),
  });
}

// Bind a single forwarded-inbox reply address to its original administrator.
// Neither address nor the digest is supplied by the browser. The optional
// match below is only for self.accepted rows, never for campaign recipients.
export const hasTestGmail = () =>
  /^[a-f0-9]{64}$/.test(config("CRM_TEST_REPLY_PAIR_SHA256"));
function privateTestAdmin(from) {
  const admin = address(config("ADMIN_EMAIL"));
  if (
    !hasTestGmail() ||
    !validEmail(admin) ||
    from === admin ||
    !from.endsWith("@gmail.com")
  )
    return null;
  const fingerprint = createHash("sha256")
    .update(admin + "\n" + from)
    .digest("hex");
  return fingerprint === config("CRM_TEST_REPLY_PAIR_SHA256") ? admin : null;
}

// Match the original receipt for both campaigns and isolated admin tests. Test
// records live only in the append-only log and have a separate ID namespace.
const receipts = `(
  SELECT id,email,provider,sent,campaign,business,0 AS private_test FROM crm_job WHERE sent IS NOT NULL
  UNION ALL
  SELECT job AS id,actor AS email,detail AS provider,at AS sent,NULL AS campaign,NULL AS business,1 AS private_test
  FROM crm_log WHERE event='self.accepted'
)`;
async function awaitingReceipt(email, testAdmin = null) {
  return one(
    `SELECT 1 FROM crm_job WHERE email=? AND state='sending'
     UNION ALL SELECT 1 FROM crm_log r WHERE (r.actor=? OR r.actor=?) AND r.event='self.request'
       AND r.at>? AND NOT EXISTS (SELECT 1 FROM crm_log l WHERE l.id=r.job) LIMIT 1`,
    [email, email, testAdmin, Date.now() - 60000],
  );
}

export async function bavimailWebhook(raw, headers, record) {
  if (raw.length > 256000) return 413;
  const ts = headers.get("x-webhook-timestamp"),
    sig = headers.get("x-webhook-signature");
  if (
    !canConnectBavimail() ||
    !/^\d{10}$/.test(ts) ||
    Math.abs(Date.now() / 1000 - Number(ts)) > 300 ||
    !/^sha256=[0-9a-f]{64}$/.test(sig)
  )
    return 401;
  const state = await saved();
  if (!state.id) return state.creating ? 503 : 401;
  const expected = createHmac("sha256", unseal(state))
    .update(ts + ".")
    .update(raw)
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(sig.slice(7), "hex"))) return 401;
  let envelope;
  try {
    envelope = JSON.parse(raw.toString("utf8"));
  } catch {
    return 400;
  }
  if (!envelope || typeof envelope !== "object") return 400;
  if (envelope.type === "webhook.verification") {
    if (
      typeof envelope.verification_code !== "string" ||
      !envelope.verification_code ||
      envelope.verification_code.length > 1024
    )
      return 400;
    const result = await request("/webhooks/" + state.id + "/verify", {
      verification_code: envelope.verification_code,
    });
    return result.id === state.id && result.status === "active" ? 200 : 503;
  }
  const { event_id: id, event_type: type, data } = envelope;
  if (!type && data?.response === "The webhook has been sent") return 200;
  if (!Object.hasOwn(events, type)) return 204;
  if (!uuid(id) || !uuid(data?.email_id)) return 400;
  const token = "bavimail:" + state.id + ":" + id;
  if (await one("SELECT 1 FROM crm_log WHERE id=?", [token])) return 204;
  const prefix = "bavimail:" + state.inbox + ":";
  let job;
  if (events[type] === "reply") {
    const from = address(data.from_email);
    if (
      data.inbox_id !== state.inbox ||
      address(data.inbox_address) !== bavimailSender ||
      !validEmail(from)
    )
      return 204;
    // Fetch only for an existing recipient or its configured private test.
    const testAdmin = privateTestAdmin(from);
    const eligible =
      "(email=? OR (private_test=1 AND email=? AND id GLOB 'self:*')) AND provider LIKE ?";
    const candidate = await one(
      `SELECT 1 FROM ${receipts} WHERE ${eligible} LIMIT 1`,
      [from, testAdmin, prefix + "%"],
    );
    if (!candidate) return (await awaitingReceipt(from, testAdmin)) ? 503 : 204;
    const msg = await request("/inbound-emails/" + data.email_id);
    if (
      msg.id !== data.email_id ||
      msg.inbox_id !== state.inbox ||
      address(msg.inbox_address) !== bavimailSender ||
      address(msg.from_address) !== from ||
      !uuid(msg.thread_id)
    )
      return 204;
    // Require an authenticated Gmail sender in addition to the signed event,
    // matching inbox and original thread. Exact recipient matching is unchanged.
    const confirmedAdmin = msg.verdicts?.dmarc === "PASS" ? testAdmin : null;
    job = await one(
      `SELECT * FROM ${receipts} WHERE ${eligible} ORDER BY sent DESC LIMIT 1`,
      [from, confirmedAdmin, prefix + "%:" + msg.thread_id],
    );
    if (!job) return (await awaitingReceipt(from, confirmedAdmin)) ? 503 : 204;
  } else {
    if (address(data.from_email) !== bavimailSender) return 204;
    job = await one(`SELECT * FROM ${receipts} WHERE provider LIKE ? LIMIT 1`, [
      prefix + data.email_id + ":%",
    ]);
    if (!job) {
      // A signed callback can arrive before the worker commits its receipt.
      const recipient = address(data.to_emails?.[0]);
      return (await awaitingReceipt(recipient)) ? 503 : 204;
    }
    if (
      !Array.isArray(data.to_emails) ||
      !data.to_emails.some((v) => address(v) === job.email)
    )
      return 204;
  }
  await record(job, events[type], token);
  return 204;
}
