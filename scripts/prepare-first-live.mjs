// Explicit production release only. This is never called by normal builds,
// HTTP requests or the scheduler. No approval or sending occurs here.
import { stageFirstBatch, settings, live, releaseId } from "../lib/outreach/server.mjs";
import { sqlOne, database } from "../db/runtime.ts";

const env = process.env;
if (process.argv[2] !== "--draft-only" || env.VERCEL_ENV !== "production" ||
    env.VERCEL_GIT_COMMIT_REF !== "main" || !env.B2B_PILOT || !live("prospecting",releaseId()))
  throw Error("Production draft preparation is unavailable");
try {
  const draft = await stageFirstBatch();
  const row = await sqlOne(`SELECT count(*) n, count(DISTINCT j.email) recipients FROM crm_job j
    JOIN crm_campaign c ON c.id=j.campaign WHERE c.id=? AND c.state='draft'
    AND json_extract(c.value,'$.sandbox')=0 AND json_extract(c.value,'$.firstBatch')=1
    AND j.step=0 AND j.attempts=0 AND j.state='pending' AND j.sent IS NULL AND j.provider IS NULL
    AND NOT EXISTS (SELECT 1 FROM crm_log WHERE campaign=c.id AND event='approve')`,[releaseId()]);
  if (draft.sandbox || draft.count!==3 || row.n!==3 || row.recipients!==3 || !(await settings()).paused)
    throw new RangeError("Live draft verification failed.");
  console.log("CRM_RELEASE verified 3 distinct pending recipients, one unscheduled draft awaiting approval, delivery paused, zero attempts");
} catch (err) {
  console.log("CRM_RELEASE halted", err instanceof RangeError ? err.message.slice(0,110) : "Unable to verify the draft.");
  process.exitCode=1;
} finally {
  database().close();
}
