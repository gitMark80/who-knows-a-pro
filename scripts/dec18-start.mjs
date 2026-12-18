// One authorized advance of the first 20 introductions. No cron or UI entry.
import { sqlOne as one, sqlAll as all, database, config } from "../db/runtime.ts";
import { settings, data, releaseId, live } from "../lib/outreach/server.mjs";
import { pool, matchesPolicy, enrollment } from "../lib/outreach/automation.mjs";
import { central, maximum } from "../lib/outreach/schedule.mjs";
import { startDecember18 } from "../lib/outreach/delivery.mjs";
import { setTimeout as wait } from "node:timers/promises";

const now=central();
if (config("VERCEL_PROJECT_ID")!=="prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC" || config("VERCEL_ENV")!=="production" ||
    config("VERCEL_GIT_COMMIT_REF")!=="codex/one-time-introductions-dec18" || now.date!=="2026-12-18" ||
    !["--status","--send-20261218"].includes(process.argv[2]))
  throw Error("December 18 explicit operator command only");

async function report() {
  const jobs=await all(`SELECT case when j.campaign=? then 'pilot' else 'automatic' end scope, j.state,
      count(*) n, sum(j.attempts) attempts, count(j.sent) sent, count(j.provider) receipts
    FROM crm_job j WHERE campaign IN (?,?) GROUP BY scope,j.state`,[releaseId(),releaseId(),now.campaign]);
  const daily=await one(`SELECT count(*) sent,count(distinct business) businesses,count(distinct lower(email)) addresses
     FROM crm_job WHERE sent>=?`,[now.midnight]);
  const events=await all(`SELECT event,count(distinct l.job) n FROM crm_log l JOIN crm_job j ON l.job=j.id
      WHERE j.campaign IN (?,?) AND l.event IN ('accepted','delivered','failed','bounced','complained','reply','unsubscribe','suppressed','attempt')
      GROUP BY event`,[releaseId(),now.campaign]);
  const stops=await all(`SELECT detail,count(*) n FROM crm_log WHERE campaign IN (?,?) AND event='Stopped' AND at>=? GROUP BY detail`,
    [releaseId(),now.campaign,now.midnight]);
  const paused=(await settings()).paused;
  const status={jobs,daily,events,stops,paused};
  console.log("DEC18_STATUS "+JSON.stringify(status));
  return status;
}

try {
  await report();
  if (process.argv[2]==="--send-20261218") {
    const cfg=await settings();
    if (cfg.paused || !matchesPolicy(cfg,await enrollment()) || !live("prospecting",now.campaign) ||
        !/7901\s+4th\s+St/i.test(config("OUTREACH_ADDRESS")) ||
        !/33702/.test(config("OUTREACH_ADDRESS"))) throw new RangeError("Verify settings and footer.");
    const candidates=await pool(await data());
    if (candidates.ready.length<maximum-3) throw new RangeError("Recheck eligible contact count.");
    const sent=await startDecember18(report);
    console.log("DEC18_RESULT "+JSON.stringify({sent}));
    for(let i=0;i<6;i++){
      await wait(8000);
      const result=await report();
      if (result.paused || (result.events.find(x=>x.event==="delivered")?.n||0)>=sent) break;
    }
  }
} catch(e) {
  console.log("DEC18_HELD",e instanceof RangeError ? e.message : e.name);
  await report();
  process.exitCode=1;
} finally { database().close() }
