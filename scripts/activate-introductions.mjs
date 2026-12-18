// One explicit production enrollment. No delivery calls or campaign approvals.
import { database, sqlAll } from "../db/runtime.ts";
import { activateAutomatic, dashboard, settings, releaseId } from "../lib/outreach/server.mjs";
import { config as deployment } from "../vercel.ts";
import { maximum, nextMorning } from "../lib/outreach/schedule.mjs";

if (deployment.crons.length !== 2 || process.env.VERCEL_ENV !== "production" || process.env.VERCEL_GIT_COMMIT_REF !== "main" ||
    process.argv[2] !== "--activate") throw Error("Explicit production release on main only");
try {
  const cfg = await settings();
  if (cfg.paused || cfg.limit !== maximum)
    throw new RangeError("Delivery controls changed. Review the current limit and pause.");
  await activateAutomatic();
  const view = await dashboard({ f:{type:"prospecting",state:"FL"} });
  const a = view.automation;
  if (!a?.configured || !a.ready || view.cfg.paused || a.limit !== maximum ||
      !view.preparation?.enabled) throw new RangeError("Check the saved schedule and delivery controls.");
  const queue = await sqlAll(`SELECT c.id=? pilot, json_extract(c.value,'$.sandbox') sandbox,
    c.state, j.state job, count(*) n, sum(j.attempts) attempts, count(j.sent) sent, min(j.due) due
    FROM crm_campaign c JOIN crm_job j ON c.id=j.campaign GROUP BY pilot,sandbox,c.state,j.state`,
    [releaseId()]);
  console.log("DAILY_QUEUE "+JSON.stringify(queue));
  console.log("DAILY_READY "+JSON.stringify({
    configured:a.configured, active:a.ready && !view.cfg.paused, research:view.preparation.enabled,
    queued:a.queued, available:a.available, limit:a.limit, sent:a.sent,
    next:new Date(nextMorning()).toISOString()
  }));
} catch (error) {
  console.log("DAILY_READY halted",error instanceof RangeError ? error.message : "Production validation failed.");
  process.exitCode=1;
} finally {
  database().close();
}
