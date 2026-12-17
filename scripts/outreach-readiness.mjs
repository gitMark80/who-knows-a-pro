// Optional read-only production check. Never prints addresses, receipts or link contents.
// Run explicitly in the production project with the existing server configuration.
import { createHash } from "node:crypto";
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
  // Identify the single recent test batch by a checksum. Never print addresses or IDs.
  const sources = await query(`SELECT id,value FROM crm_campaign WHERE at>=unixepoch('now','-24 hours')*1000
    AND state IN ('draft','running') AND json_extract(value,'$.sandbox')=1
    AND json_extract(value,'$.f.type')='prospecting' AND json_extract(value,'$.count')=3`);
  if (sources.length === 1) {
    const {id,value} = sources[0], spec=JSON.parse(value);
    const jobs = await query(`SELECT j.business FROM crm_job j JOIN crm_b2b b ON j.business=b.business
      AND j.email=b.address AND json_extract(j.snapshot,'$.reviewed')=b.reviewed
      WHERE j.campaign=? AND j.state='pending' AND j.attempts=0 AND j.sent IS NULL
      AND b.expires>unixepoch()*1000 AND NOT EXISTS (SELECT 1 FROM crm_block s WHERE s.email=j.email)`,[id]);
    console.log("CRM_CHECK match", JSON.stringify({
      reviewed: jobs.length, matched: jobs.every(j=>spec.f.ids?.includes(j.business)),
      postal: spec.address===env.OUTREACH_ADDRESS, sender: spec.from===env.B2B_FROM,
      single: spec.steps?.length===1, filteredIds: spec.f.ids?.length, market: spec.f.state==="FL",
      fingerprint: createHash("sha256").update(id+"|"+value).digest("hex"),
    }));
  }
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
      brand: [message?.from_name,inbox?.display_name,inbox?.from_name,message?.inbox_name,inbox?.name].includes(brand),
      fromIdentity: [inbox?.name,message?.inbox_name].map(n => [brand,"Mark Telhiard","Mark","mark","WhoKnowsAPro.com",env.B2B_FROM].includes(n) ? n : (n ? "other" : "unspecified")),
      oneClickTarget: (message?.headers?.["List-Unsubscribe"] || message?.headers?.["list-unsubscribe"] || "").startsWith("<https://whoknowsapro.com/api/outreach/unsubscribe?t=self_"),
      validMessage: message?.inbox_id===inbox?.id && message?.id===id && message?.to_emails?.length===1 && message?.to_emails[0]?.toLowerCase()===env.ADMIN_EMAIL?.toLowerCase(),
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
