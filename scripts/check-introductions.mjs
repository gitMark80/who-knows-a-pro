// Aggregate only. No recipients, content, tokens, or configuration values.
import {sqlAll as all,database} from "../db/runtime.ts";
import {data,settings,live,releaseId} from "../lib/outreach/server.mjs";
import {prospects,siteEvent} from "../lib/outreach/prospects.mjs";
import {defaults} from "../lib/outreach/model.mjs";
try {
if(process.env.VERCEL_ENV!=="production" || process.argv[2]!=="--check") throw Error("Production check only");
const cfg=await settings(), d=await data();
const history=await all("SELECT at,detail FROM crm_log WHERE event=? AND at>?",[siteEvent,Date.now()-1209600000]);
const queued=await all("SELECT j.business,j.email FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id WHERE c.state IN (?,?,?) AND j.state IN (?,?)",["draft","running","paused","pending","sending"]);
const p=prospects(d,{type:"prospecting",state:"FL"},history,queued);
const batches=await all("SELECT c.state,c.id=? pilot,j.state job,count(*) n,sum(j.attempts) attempts,count(j.sent) sent FROM crm_campaign c JOIN crm_job j ON c.id=j.campaign GROUP BY c.state,pilot,j.state",[releaseId()]);
const signals=await all("SELECT event,count(*) n FROM crm_log WHERE event IN (?,?,?,?,?,?,?) GROUP BY event",["Emergency stop","failed","complained","bounced","accepted","delivered","reply"]);
console.log("DAILY_CHECK "+JSON.stringify({batches,signals,paused:cfg.paused,limit:cfg.limit,live:live("prospecting",releaseId()),copy:JSON.stringify(cfg.templates.prospecting)===JSON.stringify(defaults.templates.prospecting),research:JSON.parse((await all("SELECT value FROM crm_config WHERE id=3"))[0]?.value||"{}").enabled,ready:p.ready.length,pending:p.pending.length,holds:p.holds.length,prior:history.length}));
} catch {console.log("DAILY_CHECK unavailable");process.exitCode=1} finally {database().close()}
