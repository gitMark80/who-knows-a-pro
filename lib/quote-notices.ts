import { config, isPublicDirectoryBusiness, sqlAll, sqlBatch, sqlRun, type Business } from '@/db/runtime';
import type { LeadRecord } from '@/db/revenue';
import { escapeHtml, sendEmail } from '@/lib/email';
import { channel, deliver } from '@/lib/outreach/provider.mjs';
import { bavimailMailbox } from '@/lib/outreach/bavimail.mjs';
import { signed } from '@/lib/outreach/delivery.mjs';
import { home, validEmail } from '@/lib/outreach/model.mjs';
import { settings } from '@/lib/outreach/server.mjs';

// No request body or homeowner fields enter the outreach transport.
function verifiedAddress(b: Business) {
  const email = b.public_email?.trim().toLowerCase();
  if (!isPublicDirectoryBusiness(b) || !email || !validEmail(email) || !b.email_source_url ||
    !b.email_verified_at || !Number.isFinite(Date.parse(b.email_verified_at))) return null;
  try {
    const source = new URL(b.email_source_url);
    const host = (url: URL) => url.hostname.replace(/^www\./, '');
    if (/^https?:$/.test(source.protocol) && host(source) === host(new URL(b.website))) return email;
  } catch { /* Invalid evidence is not a verified address. */ }
  return null;
}

export async function notifyListings(leadId: string, city: string, trade: string, listings: Business[]) {
  const offline = !config('VERCEL') && !config('VERCEL_ENV') && Boolean(config('EMAIL_OUTBOX_FILE'));
  const provider = channel('prospecting');
  // This event is independent of scheduled campaigns. Never send it through transactional Resend.
  if (!offline && (config('VERCEL_ENV') !== 'production' || config('QUOTE_NOTICES_LIVE') !== 'approved' ||
    config('CRM_ENABLED') !== 'true' || config('B2B_LIVE') !== 'approved' || config('OUTREACH_LIVE') !== 'approved' ||
    !provider.ready || config('OUTREACH_SECRET').length < 32 || config('OUTREACH_ADDRESS').length < 12 ||
    (await settings()).paused)) return;
  const inbox = !offline && provider.name === 'bavimail' ? await bavimailMailbox() : undefined;
  const seen = new Set<string>();
  const recipients = listings.flatMap(b => {
    const email = verifiedAddress(b);
    if (!email || seen.has(email)) return [];
    seen.add(email);
    return [{ b, email }];
  });
  // Bound concurrent handoffs. The CRM job ID also supports signed opt-outs and bounce callbacks.
  async function send({ b, email }: typeof recipients[number]) {
    const id = crypto.randomUUID();
    const slug = b.main_slug || b.slug;
    const kind = b.owner_email ? 'dashboard' : 'claim';
    const [job] = await sqlBatch([
      { sql: `INSERT OR IGNORE INTO crm_job (id,campaign,business,email,step,variant,due,state,snapshot)
          SELECT ?,?,?,?,1,'A',?,'notice','{}'
          WHERE NOT EXISTS (SELECT 1 FROM crm_block WHERE email=?)
          AND NOT EXISTS (SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused')=1)`,
        args: [id, 'quote-' + leadId, slug, email, Date.now(), email] },
      { sql: `INSERT INTO quote_notices(id,lead_id,business_slug,listing_slug,kind)
          SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM crm_job WHERE id=?)`, args: [id, leadId, slug, b.slug, kind, id] },
    ]);
    if (!job.rowsAffected) return;
    const unsubscribe = home + '/api/outreach/unsubscribe?t=' + signed(id);
    const url = kind === 'claim' ? home + '/claim?business=' + encodeURIComponent(b.slug) + '&notice=' + id : home + '/dashboard';
    const subject = 'A homeowner in ' + city.replace(/, [A-Z]{2}$/, '') + ' requested a ' + trade + ' quote on your listing.';
    const action = kind === 'claim' ? 'Claim your free profile to see it.' : 'View the request in your dashboard.';
    const address = config('OUTREACH_ADDRESS');
    const footer = 'Business listing notice from Who Knows a Pro · Restless Faith Media LLC · ' + address;
    const text = subject + ' ' + action + '\n' + url + '\n' + footer + '\nUnsubscribe: ' + unsubscribe;
    const html = '<p>' + escapeHtml(subject) + ' <a href="' + escapeHtml(url) + '">' + action +
      '</a></p><p>' + escapeHtml(footer) + ' · <a href="' + unsubscribe + '">Unsubscribe</a></p>';
    let receipt = 'local:' + id;
    if (offline) await sendEmail(email, subject, html);
    else {
      const response = await deliver({ f: { type: 'prospecting' }, provider: provider.fingerprint },
        { id, email }, { subject, text, html }, unsubscribe, inbox);
      if (!response.ok) throw Error('Provider rejected notice');
      receipt = (await response.json()).id;
    }
    const now = Date.now();
    await sqlBatch([
      { sql: "UPDATE crm_job SET sent=?,provider=?,state='sent' WHERE id=?", args: [now, receipt, id] },
      { sql: 'UPDATE quote_notices SET sent_at=? WHERE id=?', args: [now, id] },
    ]);
  }
  for (let i = 0; i < recipients.length; i += 3) {
    const results = await Promise.allSettled(recipients.slice(i, i + 3).map(send));
    if (results.some(r => r.status === 'rejected')) console.error('Check quote notice delivery for lead', leadId);
  }
}

// A visit is attribution only. It cannot authenticate a business or unlock a lead.
export async function trackClaimVisit(id: string, listingSlug: string) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return;
  await sqlRun(`UPDATE quote_notices SET clicked_at=? WHERE id=? AND listing_slug=?
    AND kind='claim' AND sent_at IS NOT NULL AND clicked_at IS NULL`, [Date.now(), id, listingSlug]);
}

// Pass only the currentBusiness() session, never a URL parameter or the public profile.
export async function inboxForOwner(business: Business) {
  if (!business.owner_email || !isPublicDirectoryBusiness(business)) return [];
  const slug = business.main_slug || business.slug;
  return sqlAll<Pick<LeadRecord, 'id' | 'name' | 'email' | 'phone' | 'zip' | 'job_description' |
    'preferred_contact_method' | 'region' | 'trade' | 'created_at'>>(
    `SELECT l.id,l.name,l.email,l.phone,l.zip,l.job_description,l.preferred_contact_method,l.region,l.trade,l.created_at
     FROM leads l WHERE (l.routed=1 AND l.routed_business_slug=?)
       OR (l.routed=0 AND EXISTS (SELECT 1 FROM quote_notices n WHERE n.lead_id=l.id
           AND n.business_slug=? AND n.sent_at IS NOT NULL))
     ORDER BY l.created_at DESC LIMIT 50`, [slug, slug]);
}
