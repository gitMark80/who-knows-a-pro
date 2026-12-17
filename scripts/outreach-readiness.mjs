// Optional read-only production check. Never prints addresses, receipts or link contents.
// Run explicitly in the production project with the existing server configuration.
import { createClient } from "@libsql/client";
import { brand } from "../lib/outreach/model.mjs";
const env = process.env;
if (env.VERCEL_ENV !== "production" || env.CRM_ENABLED !== "true" ||
    !env.TURSO_DATABASE_URL || env.B2B_PROVIDER !== "bavimail" ||
    env.B2B_FROM !== "mark@outreach.whoknowsapro.com")
  throw Error("Missing production CRM settings");

async function provider(path) {
  const response = await fetch("https://api.bavimail.com/" + path, {
    headers: { "x-api-key": env.BAVIMAIL_API_KEY },
    redirect: "error",
    signal: AbortSignal.timeout(7500),
  });
  return response.ok ? response.json() : null;
}

let db;
try {
  db = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
  const query = async (sql, args = []) => (await db.execute({sql,args})).rows;
  const batches = await query(`SELECT state, json_extract(value,'$.sandbox') sandbox,
    json_extract(value,'$.count') n,
    (SELECT count(*) FROM crm_job j WHERE j.campaign=c.id AND j.sent IS NULL AND j.state='pending') pending
    FROM crm_campaign c WHERE json_extract(value,'$.f.type')='prospecting' ORDER BY at DESC LIMIT 6`);
  const [settings] = await query("SELECT json_extract(value,'$.paused') paused FROM crm_config WHERE id=1");
  const [recent] = await query(`SELECT count(*) n,count(DISTINCT address) addresses FROM crm_b2b
    WHERE reviewed>unixepoch('now','-24 hours')*1000 AND expires>unixepoch()*1000`);
  const [test] = await query("SELECT job,detail FROM crm_log WHERE event='self.accepted' ORDER BY at DESC LIMIT 1");
  const events = test ? (await query("SELECT event FROM crm_log WHERE job=? AND event LIKE 'self.%'", [test.job]))
    .map(r=>r.event).filter(x=>/^self\.[a-z]+$/.test(x)) : [];
  console.log("CRM_CHECK counts", JSON.stringify({ batches, paused: settings?.paused ?? 1, recent, events }));
  const id = test?.detail.split(":")[2];
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const [message, boxes, domains] = await Promise.all([
      provider("outbound-emails/"+id),provider("inboxes"),provider("domains"),
    ]);
    const inbox = boxes?.find(b=>b.full_email === env.B2B_FROM);
    const domain = domains?.find(d=>d.id === inbox?.domain_id);
    const headers = JSON.stringify(message?.headers || {}).toLowerCase();
    console.log("CRM_CHECK sender", JSON.stringify({
      delivered: message?.status === "delivered", from: message?.from_email === env.B2B_FROM,
      displayName: [message?.from_name,inbox?.display_name,inbox?.from_name].includes(brand),
      oneClick: headers.includes("list-unsubscribe-post") && headers.includes("list-unsubscribe=one-click"),
      testLink: headers.includes("/api/outreach/unsubscribe"),
      available: Object.keys(message || {}).filter(k=>/header|from|sender|name/.test(k)),
      identity: Object.keys(inbox || {}).filter(k=>/from|sender|name/.test(k)),
      verified: domain?.status === "verified", returnPath: domain?.mail_from_status === "success",
      active: !!inbox?.is_active, signature: !!inbox?.signature_html?.trim(),
    }));
  }
} catch {
  console.log("CRM_CHECK inconclusive");
  process.exitCode = 1;
} finally {
  db?.close();
}
