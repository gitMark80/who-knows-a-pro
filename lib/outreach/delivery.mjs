import { createHmac, timingSafeEqual } from "node:crypto";
import {
  sqlOne as one,
  sqlRun as run,
  sqlBatch as batch,
  config,
} from "@/db/runtime";
import { data, settings, live, stmt, log, promo } from "./server.mjs";
import { brand, home, render, reason, day, validEmail } from "./model.mjs";
const mac = (s, k = config("OUTREACH_SECRET")) =>
  createHmac("sha256", k).update(s).digest("base64url");
const equal = (a, b) =>
  !!b &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function signed(id) {
  return id + "." + mac(id);
}
export function verify(raw, h) {
  const key = config("OUTREACH_WEBHOOK"),
    id = h.get("svix-id"),
    ts = h.get("svix-timestamp");
  if (!key || !id || !ts || !(Math.abs(Date.now() / 1000 - Number(ts)) < 300))
    return false;
  const expected = createHmac(
    "sha256",
    Buffer.from(key.replace(/^whsec_/, ""), "base64"),
  )
    .update(id + "." + ts + "." + raw)
    .digest("base64");
  return (h.get("svix-signature") || "")
    .split(" ")
    .some((x) => equal(x, "v1," + expected));
}
export async function record(j, event, key) {
  const stop = [
    "unsubscribe",
    "bounced",
    "complained",
    "reply",
    "suppressed",
    "failed",
  ].includes(event);
  const actions = [
    log("provider", event, j.business, "", j.campaign, j.id, key),
  ];
  if (stop) {
    if (!["reply", "failed"].includes(event))
      actions.push(
        stmt(
          "INSERT INTO crm_block VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET reason=excluded.reason WHERE excluded.reason='unsubscribe'",
          j.email,
          event,
          Date.now(),
        ),
      );
    actions.push(
      stmt("UPDATE crm_job SET state=? WHERE id=?", event, j.id),
      stmt(
        "UPDATE crm_job SET state='stopped' WHERE email=? AND state='pending'" +
          (["reply", "failed"].includes(event) ? " AND campaign=?" : ""),
        j.email,
        ...(["reply", "failed"].includes(event) ? [j.campaign] : []),
      ),
    );
  }
  await batch(actions);
}
export async function unsubscribe(token) {
  if (
    config("OUTREACH_SECRET").length < 32 ||
    !equal(token, signed(token.split(".")[0]))
  )
    return false;
  const j = await one("SELECT * FROM crm_job WHERE id=?", [
    token.split(".")[0],
  ]);
  if (!j) return false;
  await record(j, "unsubscribe", "optout:" + j.id);
  return true;
}
export async function webhook(raw, headers) {
  if (!verify(raw, headers)) return 401;
  const { type, data: x } = JSON.parse(raw);
  let event = type.replace(/^email\./, ""),
    j;
  if (event === "received") {
    const to = x.to?.find((s) => s.endsWith("@" + config("OUTREACH_INBOUND")));
    if (!to) return 204;
    j = await one("SELECT * FROM crm_job WHERE id=? AND sent IS NOT NULL", [
      to.split("@")[0],
    ]);
    event = "reply";
  } else {
    if (
      ![
        "sent",
        "delivered",
        "bounced",
        "complained",
        "failed",
        "suppressed",
        "delivery_delayed",
      ].includes(event) ||
      !x.email_id
    )
      return 204;
    j = await one("SELECT * FROM crm_job WHERE provider=?", [x.email_id]);
    if (!j && x.tags?.outreach) return 503;
  }
  if (j) await record(j, event, headers.get("svix-id"));
  return 204;
}
export async function reserve(limit, now) {
  // One atomic reservation. An expired lease retries the same provider key within its TTL.
  return one(
    `UPDATE crm_job SET state='sending',locked=?,attempts=attempts+1
 WHERE id=(SELECT j.id FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id
 WHERE c.state='running' AND j.due<=? AND (j.state='pending' OR (j.state='sending' AND j.locked<?))
 AND NOT EXISTS(SELECT 1 FROM crm_block b WHERE b.email=j.email)
 AND NOT EXISTS(SELECT 1 FROM crm_job p WHERE p.campaign=j.campaign AND p.email=j.email AND p.step<j.step AND p.state<>'sent')
 AND NOT EXISTS(SELECT 1 FROM crm_job p WHERE p.email=j.email AND (p.sent>? OR (p.state='sending' AND p.id<>j.id)))
 AND (SELECT count(*) FROM crm_job WHERE sent>=? OR (state='sending' AND locked>=? AND id<>j.id))<?
 ORDER BY j.due LIMIT 1) RETURNING *`,
    [
      now,
      now,
      now - 300000,
      now - day,
      Math.floor(now / day) * day,
      now - 300000,
      limit,
    ],
  );
}
export async function work() {
  if (!live() || (await settings()).paused) return 0;
  await run(
    "UPDATE crm_job SET state='stopped' WHERE state='pending' AND email IN (SELECT email FROM crm_block)",
  );
  if (
    !(await one(
      "SELECT 1 FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE c.state='running' AND j.state IN ('sending','pending') AND j.due<=? LIMIT 1",
      [Date.now()],
    ))
  )
    return 0;
  const d = await data();
  let n = 0;
  const deadline = Date.now() + 40000;
  for (let i = 0; i < 10; i++) {
    const cfg = await settings();
    if (cfg.paused || !live() || Date.now() > deadline) break;
    const j = await reserve(cfg.limit, Date.now());
    if (!j) break;
    const spec = JSON.parse(
      (await one("SELECT value FROM crm_campaign WHERE id=?", [j.campaign]))
        .value,
    );
    const snap = JSON.parse(j.snapshot),
      c = d.groups.get(j.business);
    const stop = async (why) =>
      batch([
        stmt(
          "UPDATE crm_job SET state='stopped' WHERE campaign=? AND business=? AND state IN ('pending','sending')",
          j.campaign,
          j.business,
        ),
        log("worker", "Stopped", j.business, why, j.campaign, j.id),
      ]);
    const fresh = await one(
      `SELECT EXISTS(SELECT 1 FROM businesses WHERE coalesce(main_slug,slug)=? AND (owner_email IS NOT NULL OR tier<>'free')) AS changed,
 EXISTS(SELECT 1 FROM subscriptions WHERE business_slug=? AND status IN ('active','trialing','past_due','incomplete')) AS paid,
 (SELECT value FROM crm_contact WHERE id=?) AS edit`,
      [j.business, j.business, j.business],
    );
    const edit = JSON.parse(fresh.edit || "{}");
    if (
      spec.sandbox !== false ||
      !c ||
      !edit.consent?.includes(spec.f.type) ||
      edit.bound !== j.email ||
      !edit.proof ||
      !edit.source ||
      !(Date.parse(edit.verified) <= Date.now()) ||
      edit.email !== j.email ||
      edit.owner !== snap.owner ||
      edit.stage === 8 ||
      fresh.paid ||
      (!snap.claimed && fresh.changed) ||
      reason(c, spec.f.type) ||
      c.email !== j.email ||
      c.name !== snap.name ||
      c.claimed !== snap.claimed ||
      (c.proposal !== snap.proposal && spec.f.type === "website") ||
      spec.address !== config("OUTREACH_ADDRESS") ||
      spec.from !== config("OUTREACH_FROM") ||
      (spec.offer &&
        JSON.stringify(spec.offer) !==
          JSON.stringify(promo(cfg, d.trials.length)))
    ) {
      await stop("Eligibility or offer changed");
      continue;
    }
    const first = (
      await one(
        "SELECT min(at) at FROM crm_log WHERE job=? AND event='attempt'",
        [j.id],
      )
    ).at;
    if (first && Date.now() - first > 23 * 3600000) {
      await stop("Reconcile provider before retry");
      continue;
    }
    const url = home + "/api/outreach/unsubscribe?t=" + signed(j.id);
    const msg = render(
      spec.steps[j.step],
      snap,
      url,
      spec.address,
      spec.offer,
      j.variant,
    );
    if (/[\r\n]/.test(msg.subject) || !validEmail(j.email)) {
      await stop("Invalid headers");
      continue;
    }
    await batch([
      log("worker", "attempt", j.business, msg.subject, j.campaign, j.id),
    ]);
    if (
      (await settings()).paused ||
      !(await one(
        "SELECT 1 FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE j.id=? AND j.state='sending' AND c.state='running' AND NOT EXISTS(SELECT 1 FROM crm_block WHERE email=j.email) AND NOT EXISTS(SELECT 1 FROM crm_log WHERE campaign=j.campaign AND business=j.business AND event='reply')",
        [j.id],
      ))
    ) {
      await run(
        "UPDATE crm_job SET state='pending' WHERE id=? AND state='sending'",
        [j.id],
      );
      break;
    }
    let res;
    try {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + config("OUTREACH_KEY"),
          "Idempotency-Key": j.id,
        },
        body: JSON.stringify({
          ...msg,
          from: brand + " <" + spec.from + ">",
          to: [j.email],
          reply_to: j.id + "@" + config("OUTREACH_INBOUND"),
          tags: [{ name: "outreach", value: j.id }],
          headers: {
            "List-Unsubscribe": "<" + url + ">",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }),
      });
    } catch {}
    if (res?.ok) {
      const result = await res.json();
      await batch([
        stmt(
          "UPDATE crm_job SET provider=?,sent=?,state=CASE WHEN state='sending' THEN 'sent' ELSE state END WHERE id=?",
          result.id,
          Date.now(),
          j.id,
        ),
        log("worker", "accepted", j.business, msg.subject, j.campaign, j.id),
      ]);
      n++;
    } else if (
      j.attempts < 4 &&
      (!res || res.status === 429 || res.status >= 500)
    ) {
      await run(
        "UPDATE crm_job SET state='pending',due=? WHERE id=? AND state='sending'",
        [Date.now() + 60000 * 5 ** j.attempts, j.id],
      );
    } else await record(j, "failed", "failure:" + j.id);
  }
  await run(
    "UPDATE crm_campaign SET state='complete' WHERE state='running' AND NOT EXISTS(SELECT 1 FROM crm_job WHERE campaign=crm_campaign.id AND state IN ('pending','sending'))",
  );
  return n;
}
