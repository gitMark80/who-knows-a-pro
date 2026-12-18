import { automatic, automaticMatches, buildBatch, enrollment, matchesPolicy, sameMatch, pause, pauseStatements } from "./automation.mjs";
import { central, maximum } from "./schedule.mjs";
import { stamp } from "./prospects.mjs";
import { findTest, isTestToken } from "./self-test.mjs";
import { bavimailMailbox } from "./bavimail.mjs";
import { channel, deliver } from "./provider.mjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  sqlOne as one,
  sqlRun as run,
  sqlBatch as batch,
  config,
} from "@/db/runtime";
import { data, settings, live, stmt, log, promo, releaseId } from "./server.mjs";
import { home, render, reason, day, validEmail } from "./model.mjs";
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
  if (
    config("OUTREACH_PROVIDER") !== "resend" ||
    Buffer.from(key.replace(/^whsec_/, ""), "base64").length < 16 ||
    !id ||
    !ts ||
    !(Math.abs(Date.now() / 1000 - Number(ts)) < 300)
  )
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
  if (await one("SELECT 1 FROM crm_log WHERE id=?", [key])) return;
  const stop = [
    "unsubscribe",
    "bounced",
    "complained",
    "reply",
    "suppressed",
    "failed",
  ].includes(event);
  // Use the same stop decision, but only record a simulated follow-up.
  // A private test must never update a live job or the marketing block list.
  if (j.id.startsWith("self:")) {
    const actions = [
      log(j.email || "test", "self." + event, "", "", "", j.id, key),
    ];
    if (stop)
      actions.push(
        log("test", "self.stopped", "", event, "", j.id, "stop:" + j.id),
      );
    await batch(actions);
    return;
  }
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
  if (automatic() && ["complained","failed","bounced"].includes(event)) {
    const prior = event === "bounced" && await one(
      "SELECT 1 FROM crm_log WHERE event='bounced' AND at>? AND job<>? LIMIT 1",
      [Date.now()-day,j.id]);
    if (event !== "bounced" || prior)
      actions.push(...pauseStatements(prior ? "Two bounces in 24 hours" :
        event==="complained" ? "A recipient reported spam" : "Bavimail reported a failed delivery", log));
  }
  await batch(actions);
}
export async function unsubscribe(token) {
  if (isTestToken(token)) {
    const j = await findTest(token);
    if (!j) return false;
    await record(j, "unsubscribe", "optout:" + j.id);
    return true;
  }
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
  if (raw.length > 256000) return 413;
  if (headers.has("emailpal-signature")) {
    const ch = channel("prospecting");
    const signed = headers
      .get("emailpal-signature")
      .match(/^t=(\d+),\s*v1=([a-f0-9]{64})$/);
    if (
      ch.name !== "emailpal" ||
      ch.auth.length < 32 ||
      ch.auth === config("OUTREACH_WEBHOOK") ||
      !signed ||
      Math.abs(Date.now() / 1000 - Number(signed[1])) >= 300 ||
      !equal(
        createHmac("sha256", ch.auth)
          .update(signed[1] + "." + raw)
          .digest("hex"),
        signed[2],
      )
    )
      return 401;
    const envelope = JSON.parse(raw);
    const { id, data } = envelope;
    const type = envelope.type || envelope.event_type || envelope.event;
    if (!type || typeof id !== "string" || !id || id.length > 200 || !data)
      return 400;
    const byReceipt = async (receipt) => {
      if (typeof receipt !== "string" || !receipt || receipt.length > 200)
        return null;
      return one("SELECT * FROM crm_job WHERE provider=?", [
        ch.fingerprint + ":" + receipt,
      ]);
    };
    let job, event;
    if (type === "message.delivery_updated") {
      event = data.delivery_status;
      if (["sent", "queued", "deferred"].includes(event)) return 204;
      if (!["bounced", "complained", "failed", "delivered"].includes(event))
        return 400;
      job = await byReceipt(
        data.outbound_id || data.send_id || data.message_id || data.id,
      );
      if (!job) return 503;
    } else if (type === "message.received") {
      const from = (
        typeof data.from === "string" ? data.from : data.from?.email
      )
        ?.trim()
        .toLowerCase();
      if (!validEmail(from)) return 400;
      job = await one(
        "SELECT * FROM crm_job WHERE email=? AND instr(provider,?)=1 ORDER BY sent DESC LIMIT 1",
        [from, ch.fingerprint + ":"],
      );
      if (!job) return 204;
      event = "reply";
    } else return 204;
    await record(job, event, "emailpal:" + ch.fingerprint + ":" + id);
    return 204;
  }
  const route = headers.get("x-crm-channel");
  if (route) {
    if (!["prospecting", "membership"].includes(route)) return 401;
    const ch = channel(route),
      ts = headers.get("x-crm-timestamp");
    if (
      ch.name !== "gateway" ||
      ch.auth ===
        config(route === "prospecting" ? "OUTREACH_WEBHOOK" : "B2B_WEBHOOK") ||
      ch.auth.length < 32 ||
      !ts ||
      !(Math.abs(Date.now() / 1000 - Number(ts)) < 300) ||
      !equal(
        headers.get("x-crm-signature") || "",
        mac(route + "." + ts + "." + raw, ch.auth),
      )
    )
      return 401;
    const { id, receipt, event } = JSON.parse(raw);
    if (
      typeof id !== "string" ||
      !id ||
      id.length > 200 ||
      typeof receipt !== "string" ||
      !receipt ||
      receipt.length > 200 ||
      ![
        "delivered",
        "reply",
        "unsubscribe",
        "bounced",
        "complained",
        "failed",
        "suppressed",
      ].includes(event)
    )
      return 400;
    const job = await one(
      "SELECT j.* FROM crm_job j JOIN crm_campaign c ON c.id=j.campaign WHERE j.provider=? AND json_extract(c.value,'$.provider')=? AND (json_extract(c.value,'$.f.type')='prospecting')=?",
      [
        ch.fingerprint + ":" + receipt,
        ch.fingerprint,
        route === "prospecting" ? 1 : 0,
      ],
    );
    if (!job) return 503;
    await record(job, event, "gateway:" + ch.fingerprint + ":" + id);
    return 204;
  }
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
  if (
    j &&
    !(await one(
      "SELECT 1 FROM crm_campaign WHERE id=? AND json_extract(value,'$.f.type')<>'prospecting'",
      [j.campaign],
    ))
  )
    return 204;
  if (j) await record(j, event, "resend:" + headers.get("svix-id"));
  return 204;
}
export async function reserve(limit, now, scope = releaseId(), scheduled = false) {
  // One atomic reservation. An expired lease retries the same provider key within its TTL.
  return one(
    `UPDATE crm_job SET state='sending',locked=?,attempts=attempts+1
 WHERE id=(SELECT j.id FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id
 WHERE c.state='running' AND j.due<=? AND (j.state='pending' OR (j.state='sending' AND j.locked<?))
 AND json_extract(c.value,'$.sandbox')=0
 AND (?='' OR (c.id=? AND j.step=0 AND
   ((?=1 AND json_extract(c.value,'$.automatic') IS NOT NULL)
   OR (?=0 AND json_extract(c.value,'$.firstBatch')=1))))
 AND (?=0 OR (j.attempts=0 AND NOT EXISTS(SELECT 1 FROM crm_log l WHERE l.job=j.id AND l.event='attempt')))
 AND NOT EXISTS(SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused')=1)
 AND NOT EXISTS(SELECT 1 FROM crm_block b WHERE b.email=j.email)
 AND NOT EXISTS(SELECT 1 FROM crm_job p WHERE p.campaign=j.campaign AND p.email=j.email AND p.step<j.step AND p.state<>'sent')
 AND NOT EXISTS(SELECT 1 FROM crm_job p WHERE p.email=j.email AND (p.sent>? OR (p.state='sending' AND p.id<>j.id)))
 AND (SELECT count(*) FROM crm_job WHERE sent>=? OR (locked>=? AND id<>j.id AND (state='sending' OR ?=1)))<?
 ORDER BY j.due LIMIT 1) RETURNING *`,
    [
      now,
      now,
      now - 300000,
      scope, scope, Number(scheduled), Number(scheduled), Number(automatic()),
      now - day,
      automatic() ? central(now).midnight : Math.floor(now / day) * day,
      automatic() ? central(now).midnight : now - 300000,
      Number(automatic()), limit,
    ],
  );
}
export async function work() {
  if (!automatic()) return processJobs(releaseId(),10);
  const clock=central(), pilot=releaseId();
  if (!clock.dispatch || !pilot || !live("prospecting",clock.campaign)) return 0;
  const [cfg, policy] = await Promise.all([settings(),enrollment()]);
  if (cfg.paused || !matchesPolicy(cfg,policy)) return 0;
  const [lock]=await batch([log("scheduler","Delivery window","","","","","fl-send-"+clock.slot)]);
  if (!lock.rowsAffected) return 0;
  const overdue = await one("SELECT 1 FROM crm_job WHERE state='sending' AND locked<? LIMIT 1",
    [Date.now()-300000]);
  if (overdue) {
    await pause("An incomplete delivery needs reconciliation",log);
    return 0;
  }
  // Do not carry forward yesterday's unused volume or stale recipients.
  await batch([
    stmt("UPDATE crm_job SET state='stopped' WHERE state='pending' AND campaign LIKE 'fl-daily-%' AND campaign<?",clock.campaign),
    stmt("UPDATE crm_campaign SET state='complete' WHERE state='running' AND id LIKE 'fl-daily-%' AND id<?",clock.campaign),
  ]);
  const deadline=Date.now()+75000;
  const n=await processJobs(pilot,4,policy,deadline);
  if (n>=4 || (await settings()).paused || !central().dispatch) return n;
  if (!await one("SELECT 1 FROM crm_campaign WHERE id=?",[clock.campaign]))
    await buildBatch(await data(),cfg,policy,log);
  return n + await processJobs(clock.campaign,4-n,policy,deadline);
}

// Private release command for the requested early start. No new HTTP endpoint.
// Only the first previously approved live jobs can move forward from Saturday.
// The remaining capacity goes through the usual daily audience and worker.
function afternoon() {
  const c=central();
  const hour=(Date.now()-c.midnight)/3600000;
  return c.allowed && c.date==="2026-12-18" && hour>=16 && hour<19 && automatic();
}
export async function startDecember18(report) {
  const clock=central(), pilot=releaseId();
  const eligible = async () => {
    const cfg=await settings(), policy=await enrollment();
    if (!afternoon() || !pilot || !live("prospecting",clock.campaign) ||
        !matchesPolicy(cfg,policy) || cfg.paused || cfg.limit!==maximum)
      throw new RangeError("Delivery controls prevent this release");
    return {cfg,policy};
  };
  const {policy}=await eligible();
  const first=await one(`SELECT COUNT(*) n FROM crm_job j JOIN crm_campaign c ON c.id=j.campaign
    WHERE c.id=? AND c.state='running' AND json_extract(c.value,'$.firstBatch')=1
      AND json_extract(c.value,'$.sandbox')=0 AND j.state='pending' AND j.step=0
      AND j.attempts=0 AND j.sent IS NULL`,[pilot]);
  if (first.n!==3 || await one("SELECT 1 FROM crm_job WHERE sent>=? OR locked>=? OR state='sending' LIMIT 1",
    [clock.midnight,clock.midnight]) || await one("SELECT 1 FROM crm_campaign WHERE id=?",[clock.campaign]))
    throw new RangeError("Already started or initial batch changed");
  await bavimailMailbox();
  await eligible();
  const [lock]=await batch([
    log("release","One-time early delivery","",clock.date,pilot,"","early-"+clock.campaign),
    stmt(`UPDATE crm_job SET due=? WHERE campaign=? AND state='pending'
      AND step=0 AND attempts=0 AND sent IS NULL AND due>?
      AND EXISTS (SELECT 1 FROM crm_campaign WHERE id=? AND state='running')
      AND EXISTS (SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused')=0)`,
      Date.now(),pilot,Date.now(),pilot),
  ]);
  if (!lock.rowsAffected) return 0;
  const deadline=Date.now()+600000;
  let sent=await processJobs(pilot,3,policy,deadline,true);
  await report();
  const {cfg}=await eligible();
  if (await one("SELECT 1 FROM crm_job WHERE campaign=? AND state IN ('pending','sending')",[pilot])) return sent;
  await buildBatch(await data(),cfg,policy,log,true);
  for (let i=0;i<5 && sent<maximum && Date.now()<deadline;i++) {
    await eligible();
    const n=await processJobs(clock.campaign,4,policy,deadline,true);
    sent+=n;
    await report();
    if (!n && !await one("SELECT 1 FROM crm_job WHERE campaign=? AND state='pending'",[clock.campaign])) break;
  }
  return sent;
}

async function processJobs(scope, count, policy, deadline = Date.now()+40000, early = false) {
  const scheduled = !!policy && scope!==releaseId();
  const active = () => (!automatic() || (policy && (early ? afternoon() : central().dispatch))) &&
    (live() || live("prospecting", scope));
  if (!active() || (await settings()).paused) return 0;
  await run(
    "UPDATE crm_job SET state='stopped' WHERE state='pending' AND email IN (SELECT email FROM crm_block) AND (?='' OR campaign=?)",
    [scope, scope],
  );
  if (
    !(await one(
      "SELECT 1 FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE c.state='running' AND json_extract(c.value,'$.sandbox')=0 AND j.state IN ('sending','pending') AND j.due<=? AND (?='' OR c.id=?) LIMIT 1",
      [Date.now(), scope, scope],
    ))
  )
    return 0;
  const d = await data();
  let n = 0;
  const matches = scheduled ? await automaticMatches(d,scope) : null;
  for (let i = 0; i < count; i++) {
    const cfg = await settings();
    if (
      cfg.paused ||
      (policy && !matchesPolicy(cfg,policy)) ||
      !active() ||
      Date.now() > deadline
    )
      break;
    const j = await reserve(policy ? Math.min(maximum,cfg.limit) : cfg.limit, Date.now(), scope, scheduled);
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
    const type = spec.f.type;
    const current = { ...c, ...edit };
    if (
      type === "prospecting" &&
      (await one(
        "SELECT 1 FROM crm_job WHERE (email=? OR business=?) AND id<>? AND (sent IS NOT NULL OR state='reply' OR attempts>0) LIMIT 1",
        [j.email, j.business, j.id],
      ))
    ) {
      await stop("Prior outreach");
      continue;
    }
    if (type === "prospecting")
      current.b2b = await one("SELECT * FROM crm_b2b WHERE business=?", [
        j.business,
      ]);
    if (
      type === "updates" &&
      !(await one(
        "SELECT 1 FROM businesses WHERE coalesce(main_slug,slug)=? AND lower(owner_email)=?",
        [j.business, j.email],
      ))
    ) {
      await stop("Owner changed");
      continue;
    }
    if (
      spec.sandbox !== false ||
      !live(type, j.campaign) ||
      (spec.firstBatch && (scope !== j.campaign || type !== "prospecting" || j.step !== 0 ||
        spec.count !== 3 || !spec.f.ids?.includes(j.business))) ||
      spec.provider !== channel(type).fingerprint ||
      !c ||
      (scheduled ? (
        !sameMatch(matches.get(j.business),j,snap,spec,policy,cfg) ||
        stamp(edit)!==snap.revision || !c.places.some(p=>p.state==="FL" && p.slug===snap.slug)
      ) : (
        (type === "prospecting" && current.b2b?.reviewed !== snap.reviewed) ||
        reason(current,type) || current.email !== j.email ||
        reason(c,type) || c.email !== j.email
      )) ||
      current.owner !== snap.owner ||
      fresh.paid ||
      (!snap.claimed && fresh.changed) ||

      c.name !== snap.name ||
      c.claimed !== snap.claimed ||
      (c.proposal !== snap.proposal && spec.f.type === "website") ||
      spec.address !== config("OUTREACH_ADDRESS") ||
      spec.from !== channel(type).sender ||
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
    const bavimail = channel(type).name === "bavimail";
    // The public Bavimail send contract does not promise idempotent retries.
    // A missing response or expired lease must never trigger a second handoff.
    if (first && (bavimail || Date.now() - first > 23 * 3600000)) {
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
    let inbox;
    if (bavimail) {
      try {
        inbox = await bavimailMailbox();
      } catch {
        if (policy) await pause("Check Bavimail inbox, return path and webhook",log);
        await stop(
          "Check Bavimail inbox, return path and signed webhook before sending",
        );
        break;
      }
    }
    if (
      (await settings()).paused ||
      !(await one(
        "SELECT 1 FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE j.id=? AND j.state='sending' AND c.state='running' AND NOT EXISTS(SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused')=1) AND NOT EXISTS(SELECT 1 FROM crm_trial t WHERE t.id=j.business AND t.expiry>unixepoch()*1000 AND json_extract(c.value,'$.f.type')<>'reminder') AND NOT EXISTS(SELECT 1 FROM subscriptions s WHERE s.business_slug=j.business AND s.status IN ('active','trialing','past_due','incomplete')) AND NOT EXISTS(SELECT 1 FROM crm_block WHERE email=j.email) AND NOT EXISTS(SELECT 1 FROM crm_log WHERE campaign=j.campaign AND business=j.business AND event='reply')",
        [j.id],
      ))
    ) {
      if (policy) {
        await stop("Delivery paused or eligibility changed before dispatch");
        break;
      }
      await run(
        "UPDATE crm_job SET state='pending' WHERE id=? AND state='sending'",
        [j.id],
      );
      break;
    }
    if (!active() || (early && !matchesPolicy(await settings(),await enrollment()))) {
      await stop("Outside delivery window");
      break;
    }
    // Persist a one-way handoff marker before contacting the provider.
    const [attempt]=await batch([
      log("worker","attempt",j.business,msg.subject,j.campaign,j.id,
        policy ? "attempt:"+j.id : undefined),
    ]);
    if (policy && !attempt.rowsAffected) {
      await pause("Duplicate attempt prevented",log);
      break;
    }
    let res;
    try {
      res = await deliver(spec, j, msg, url, inbox);
    } catch {}
    if (bavimail && !res?.ok) {
      if (policy) await pause("Unconfirmed Bavimail handoff. Check the provider history",log);
      await stop(
        "Check Bavimail delivery history before retrying. No automatic resend.",
      );
      break;
    }
    if (res?.status === 409 && channel(type).name === "emailpal") {
      await stop("Check mailbox identity or suppression before retry");
      continue;
    }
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
      if (early) await new Promise(resolve=>setTimeout(resolve,2000));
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
    "UPDATE crm_campaign SET state='complete' WHERE state='running' AND (?='' OR id=?) AND NOT EXISTS(SELECT 1 FROM crm_job WHERE campaign=crm_campaign.id AND state IN ('pending','sending'))",
    [scope, scope],
  );
  return n;
}
