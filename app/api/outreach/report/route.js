import { timingSafeEqual } from "node:crypto";
import { config, sqlOne as one, sqlAll as all, sqlBatch as batch } from "@/db/runtime";
import { sendEmail, escapeHtml } from "@/lib/email";
import { automatic, enrollment, matchesPolicy } from "@/lib/outreach/automation.mjs";
import { settings, live, log } from "@/lib/outreach/server.mjs";
import { validEmail } from "@/lib/outreach/model.mjs";
import { reportClock, shortfallReport } from "@/lib/outreach/daily-report.mjs";

export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };

export async function GET(req) {
  // This is a private operational notice, not a campaign or prospecting send.
  if (config("VERCEL_ENV") !== "production" ||
      config("VERCEL_PROJECT_ID") !== "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC")
    return new Response(null, { status: 404, headers });
  const key = config("CRON_SECRET");
  const expected = Buffer.from("Bearer " + key);
  const supplied = Buffer.from(req.headers.get("authorization") || "");
  if (key.length < 32 || supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected))
    return new Response(null, { status: 401, headers });
  const now = Date.now();
  const clock = reportClock(now);
  if (!clock) return Response.json({ status: "outside-report-window" }, { headers });
  const claimId = "fl-shortfall-report-" + clock.date;
  try {
    if (await one("SELECT 1 FROM crm_log WHERE id=?", [claimId]))
      return Response.json({ status: "already-reported" }, { headers });
    // Same daily sent count used by the outreach worker. "Sent" here means
    // accepted by the provider, not guaranteed inbox delivery.
    const [counts, cfg, policy, research, pause, gates, stops, activity, open, signals] = await Promise.all([
      one("SELECT count(*) accepted FROM crm_job WHERE sent>=? AND sent<?", [clock.midnight, now]),
      settings(),
      enrollment(),
      one("SELECT value FROM crm_config WHERE id=3"),
      one("SELECT at,detail FROM crm_log WHERE event='Delivery safety pause' AND at<? ORDER BY at DESC LIMIT 1", [now]),
      all("SELECT DISTINCT detail FROM crm_log WHERE event='Delivery gate blocked' AND at>=? AND at<?", [clock.midnight,now]),
      all("SELECT detail,count(*) n FROM crm_log WHERE event='Stopped' AND actor='worker' AND at>=? AND at<? GROUP BY detail", [clock.midnight,now]),
      one(`SELECT count(CASE WHEN event='Delivery window' THEN 1 END) windows,
        count(CASE WHEN event='No eligible introductions' THEN 1 END) empty,
        max(CASE WHEN event='Scheduled introductions' THEN CAST(detail AS INTEGER) END) planned,
        coalesce(sum(CASE WHEN event='Automatic website checks' THEN CAST(detail AS INTEGER) ELSE 0 END),0) checked
        FROM crm_log WHERE at>=? AND at<?`, [clock.midnight,now]),
      one("SELECT count(*) n FROM crm_job WHERE campaign=? AND state IN ('pending','sending')", [clock.campaign]),
      one(`SELECT count(DISTINCT CASE WHEN l.event='delivered' AND j.sent>=? AND j.sent<? THEN l.job END) delivered,
        count(DISTINCT CASE WHEN l.event IN ('failed','bounced','complained') AND l.at>=? AND l.at<? THEN l.job END) issues
        FROM crm_log l JOIN crm_job j ON j.id=l.job WHERE l.event IN ('delivered','failed','bounced','complained')`,
        [clock.midnight,now,clock.midnight,now]),
    ]);
    const report = shortfallReport({
      accepted: counts.accepted, paused: cfg.paused,
      pauseReason: pause && pause.at >= (policy.at || 0) ? pause.detail : "",
      automatic: automatic(), live: live("prospecting",clock.campaign),
      policy: matchesPolicy(cfg,policy),
      researchEnabled: !research || JSON.parse(research.value).enabled === true,
      limit: cfg.limit, gates: gates.map(x=>x.detail), stops,
      noEligible: activity.empty > 0, planned: activity.planned,
      incomplete: open.n, windows: activity.windows,
    });
    console.info("outreach daily result",JSON.stringify({
      date:clock.date,accepted:counts.accepted,delivered:signals.delivered,
      issues:signals.issues,paused:cfg.paused,waiting:open.n,
      windows:activity.windows,websiteChecks:activity.checked
    }));
    if (!report) return Response.json({ status: "target-met" }, { headers });
    const admin = config("ADMIN_EMAIL");
    if (!validEmail(admin)) throw new Error("Admin notification recipient not configured");
    const subject = "Who Knows a Pro — Outreach shortfall: " + report.accepted + "/" + report.target + " (" + clock.date + ")";
    const html = "<h2>Daily outreach report — " + clock.date + "</h2>" +
      "<p><strong>" + report.accepted + " of " + report.target + "</strong> accepted by the provider; " +
      report.missing + " below target. " + signals.delivered + " delivery confirmations as of this report. " +
      signals.issues + " job(s) with a failure, bounce or complaint reported today.</p>" +
      "<p>Website checks recorded today: " + activity.checked + ".</p><h3>Recorded reasons and current blockers</h3><ul>" +
      report.reasons.map(reason=>"<li>"+escapeHtml(reason)+"</li>").join("") +
      "</ul><p><a href=\"https://whoknowsapro.com/admin/outreach\">Open the outreach dashboard</a></p>" +
      "<p>No sends were retried, no limits were changed, and no safety gates were bypassed.</p>";
    // Atomic append-only claim, before transport. A second invocation cannot
    // send a duplicate after an uncertain handoff; failure is visible in logs.
    const [claim] = await batch([log("scheduler","Daily outreach alert attempted","",
      JSON.stringify({ date: clock.date, accepted: report.accepted, target: report.target }),
      "","",claimId)]);
    if (!claim.rowsAffected)
      return Response.json({ status: "already-reported" }, { headers });
    try {
      await sendEmail(admin,subject,html);
    } catch {
      await batch([log("scheduler","Daily outreach alert failed","","Check administrator notification transport","","",claimId+"-failed")]);
      console.error("Daily outreach alert transport failed");
      return Response.json({ status: "alert-failed" }, { status: 502, headers });
    }
    await batch([log("scheduler","Daily outreach alert accepted","","Administrator notice accepted by transport","","",claimId+"-accepted")]);
    console.info("outreach shortfall alert accepted",JSON.stringify({date:clock.date}));
    return Response.json({ status: "alert-accepted" }, { headers });
  } catch {
    console.error("Daily outreach report unavailable");
    return Response.json({ status: "report-unavailable" }, { status: 503, headers });
  }
}
