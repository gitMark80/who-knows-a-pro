# Who Knows a Pro sales workspace

After an authorized sign-in at /admin, open /admin/outreach. This branch starts paused. The CRM preview disables external delivery, including admin links. The hosted check exercises sign-in with an isolated identity on loopback, without opening a public login shortcut. Do not activate live delivery without Mark’s explicit approval. No deployment, login or directory import enrolls a business.

## Bavimail inbox and reply setup

The integration uses [Bavimail's REST API](https://bavimail.com/docs/api/reference), [signed webhooks](https://bavimail.com/docs/webhooks) and [inbound conversations](https://bavimail.com/docs/inbound). DNS verification and a working inbox are separate from enabling the CRM connection. The connection works with sending paused.

1. Keep the dedicated `BAVIMAIL_API_KEY` in Vercel Production as a sensitive server setting. Leave the main domain, Gmail forwarding, transactional provider and live switches unchanged. No migration or scheduled job is required to receive callbacks.
2. After deployment, sign in at [/admin/outreach](https://whoknowsapro.com/admin/outreach). Open **Settings** and choose **Check connection**. The CRM checks the active Bavimail inbox `mark@outreach.whoknowsapro.com`, its domain, inbound setting, return path and callback status. A preview cannot use production credentials.
3. Choose **Connect replies** to register a signed callback at `https://whoknowsapro.com/api/outreach/bavimail`. It subscribes to inbound mail, delivery, bounces, complaints and failures. This is an account-wide subscription. Only matching messages affect the CRM. The CRM saves the signing secret encrypted in a separate private configuration row and answers a signed challenge. Use **Check connection** again. If verification is still pending after a minute, choose **Retry verification**. This can happen if the initial challenge arrived before the signing secret was saved. A disabled or unfamiliar endpoint requires operator review.
4. Read the full conversation in Bavimail. The CRM matches the active inbox, original recipient and provider thread. It records the reply and stops that campaign's follow-ups for the recipient. Unrelated messages stay in Bavimail. The CRM does not save inbound message text or attachments or forward mail to Gmail. Bounces and complaints block future CRM delivery across campaigns. Check the Bavimail inbox and suppression list for unmatched messages and missed events.

The signing secret is encrypted with AES-256-GCM using a key derived from the server API key and webhook ID. Preserve that credential during recovery. If the API key or signing secret changes, pause delivery and reconcile the existing callback in Bavimail. Retire only the confirmed CRM callback before reconnecting with the new key. Check missed events against provider history before resuming.

### One private delivery test

Open [CRM settings](https://whoknowsapro.com/admin/outreach?tab=settings) in production and keep **Pause All Delivery** checked. Review the only recipient under **Test your inbox**. **Send Test Email to Myself** opens a confirmation. **Send one test** submits one real message from the verified inbox to the signed-in administrator. Only the saved first membership template is used, with a fictional Pensacola roofer and a category link. The regular local test inbox remains a preview.

Reply in the original thread from the admin address or the linked Gmail account shown as available in Settings. Use the link in the email and confirm **Test unsubscribe**. Return to Settings and select **Refresh test status**. Provider acceptance, delivery, a matching reply, the follow-up stop rule and test unsubscribe are separate results. The stop decision is simulated without scheduling follow-ups. Check the received headers and sender name separately. A test never enables live delivery or changes opt-ins.

For a forwarded admin inbox, the optional production-only sensitive setting `CRM_TEST_REPLY_PAIR_SHA256` allows one Gmail account to reply to private tests, including a test already delivered. Compute the lowercase hexadecimal SHA-256 digest of the trimmed, lowercased admin address, a single LF, and the trimmed, lowercased Gmail address with no trailing newline. Do not commit addresses or the digest. Removing the setting and redeploying disables alternate matching. A signed webhook, matching sender in the inbound record, passing DMARC verdict, same inbox and same provider thread are required. Only accepted private tests for the paired admin qualify. This does not grant admin access, change where tests are sent or broaden campaign matching.

The server rejects recipient overrides, disabled connections, blocked addresses, duplicate requests and unpaused delivery. Tests are limited to one per minute and five per rolling 24 hours. An uncertain handoff is never retried automatically. Check provider history before requesting another test. Each random test link is scoped to one receipt. Only its digest is stored. The append-only CRM log keeps test events separate from campaign reports, contacts and suppression. No migration or new credentials are required.

### Delivery remains a separate release

Choose one purpose for this inbox, keeping the other channel isolated. For opted-in campaigns use `OUTREACH_PROVIDER=bavimail` and `OUTREACH_FROM=mark@outreach.whoknowsapro.com`. For separately reviewed introductions use `B2B_PROVIDER=bavimail` and `B2B_FROM=mark@outreach.whoknowsapro.com` with the existing business review and policy gates. Both routes fail closed if they try to use this inbox together. Do not copy the Bavimail key to either gateway key variable.

Leave the selected channel's `NATIVE_VERIFIED` flag unset until an authorized controlled test confirms the actual From name, reply threading, one-click headers, signed events and opt-outs. Then the channel-specific flag is `OUTREACH_NATIVE_VERIFIED=yes` or `B2B_NATIVE_VERIFIED=yes`. The separate production approval flags, postal address, signed unsubscribe, unpaused controls, campaign review and scheduling rules still apply. The provider controls the From display name. The message includes the approved branding. Tracking is off. The CRM checks inbox identity, domain status, return path, signature and active webhook before sending. If a handoff has an uncertain result, inspect provider history before a new attempt. Bavimail jobs stop for manual reconciliation instead of retrying automatically.

## Architecture and release gates

- Next.js App Router uses the existing hashed admin session, email allowlist and same-origin check. Private operations use POST with no-store responses. The scheduled worker uses a bearer secret. Webhooks and opt-outs have independent signature checks. Keep contact exports and backups encrypted and outside Git. Restrict access to the admin account and rotate compromised credentials.
- The seed directory and approved Turso overrides are grouped by main_slug, falling back to slug. Only active markets and visible categories are included. Different canonical slugs require manual identity reconciliation. Claim login addresses are never imported as marketing permission. Private edits stay in crm_contact. The dashboard polls every 60 seconds, with 40 contacts per page. CSV exports the entire filtered result. The pipeline uses the current page. Drag cards or edit a stage inside a card. Claim, trial and payment milestones override earlier prospect stages.
- The existing billing webhook, prices, checkout, quote routing and Featured reservation logic are unchanged. A gated entitlement overlay only upgrades Free rows during an active founding trial. It does not write a billing tier, create a subscription, collect a card or reserve Featured. Test the public listing, dashboard and photo upload together on a disposable claimed profile. Check page caching before enabling trials.
- The branch preview without CRM_ENABLED presents a read-only directory after admin authentication. It skips the new tables. Unavailable fields show dashes. Saving, exporting, syncing, testing and enrollment need a migrated database. Never point a writable preview at production.

## Safe setup

1. Use a nonproduction Turso database with the existing schema, synthetic contacts and Stripe test credentials. Confirm the deployment’s database identity independently. Verify an encrypted snapshot with the database provider before any migration. Restore it to a separate database, check integrity and compare counts for businesses, claims, subscriptions, featured_slots, leads, webhooks, analytics_events, business_clicks and any existing crm_* tables. Keep the restore point and timestamp private. No production backup or migration is part of this branch.
2. Use the repository’s Node and pnpm versions. Install with the frozen lockfile. Run the following against a trusted shell with the isolated database credentials loaded. The migration requires an explicit backup confirmation, uses a libSQL write batch, and only creates missing CRM tables, indexes and append-only log triggers. It never runs during a build.
   
   ```sh
   node --test scripts/outreach-test.mjs
   CRM_BACKUP_CONFIRMED=yes CRM_MIGRATION_HOST="$CONFIRMED_DATABASE_HOST" node scripts/outreach-migrate.mjs
   pnpm exec tsc --noEmit
   pnpm lint
   pnpm build
   ```

   Run `pnpm run test:crm` for the isolated integration suite. Run `pnpm run test:crm:http` after a build for the compiled app with an isolated local database, synthetic accounts and file-only email. The test exercises registration, consent, admin authorization, campaign preview and approval, public privacy checks, lead routing and Featured exclusivity. No provider credentials are inherited by either test child.
3. Set CRM_ENABLED=true only for the migrated target and redeploy. Keep OUTREACH_LIVE unset. Check anonymous redirects, forbidden API access, the existing admin allowlist, mobile layouts, filtering, edits, CSV, duplicate recipients, approval changes, cancellation, bounce/reply and opt-out handling. Compare home, city, category, profile, sitemap, claims and quote routing to main. Use Stripe test mode to verify paid and canceled subscriptions and exclusive Featured checkout. Do not use customer data or send test mail externally.
4. Test free-to-Enhanced-to-free transitions on the isolated target using CRM_TRIALS=tested there only. Confirm that a paid upgrade wins, the slot cap holds under concurrency, reminders stop after payment and cached pages reflect expiry. Only after successful testing configure that flag on a release target and enable the program in Settings. Approve a separate reminder at enrollment for participants with reminder permission. The message is scheduled three days before expiry, or immediately for shorter trials.
5. Before any production release repeat the backup and restore check on production, migrate with the worker disabled, check counts again and verify transactional mail settings are unchanged. Release separately from live outreach. To roll back, pause campaigns, unset OUTREACH_LIVE, disable CRM_ENABLED and redeploy the previous application. Keep the opt-out handler, signing key and suppression records available for all prior messages. Do not restore over newer business data or drop private tables.

## Server environment

| Name | Purpose |
| --- | --- |
| TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, ADMIN_EMAIL | Existing environment-specific database and admin |
| STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID_ENHANCED, STRIPE_PRICE_ID_FEATURED, STRIPE_LIVE_MODE | Existing billing values. Never bring live values into preview |
| RESEND_API_KEY, CLAIM_EMAIL_FROM | Existing transactional settings. Leave unchanged |
| CRM_BACKUP_CONFIRMED | One-time migration shell flag, never a persistent deployment setting |
| CRM_ENABLED | Set to true after migration |
| CRM_TRIALS | Leave unset until trial tests. The value tested enables the entitlement checks |
| OUTREACH_ADDRESS | Valid physical business mailing address approved by the operator |
| OUTREACH_PROVIDER, OUTREACH_KEY | For a gateway, use its dedicated bearer key. Bavimail uses BAVIMAIL_API_KEY instead |
| OUTREACH_FROM | Bare address on a dedicated authenticated marketing subdomain. Display name is Mark \| WhoKnowsAPro.com |
| OUTREACH_INBOUND | Dedicated gateway receiving domain without @ |
| OUTREACH_WEBHOOK | Independent signing secret for the opt-in gateway, 32+ characters |
| OUTREACH_SECRET | Stable high-entropy unsubscribe signing secret of at least 32 characters. Preserve old links during key changes |
| CRON_SECRET | Independent high-entropy secret of at least 32 characters for Vercel Cron |
| OUTREACH_LIVE | Leave unset. Only the value approved on Vercel production can unlock delivery after explicit approval |

Keep every credential server-only. None belongs in NEXT_PUBLIC_ variables. Use separate production and staging credentials. Check that the sender domain, inbound mailbox routing, webhook and physical address are operational before approval. Preview is hard-blocked from sending. Sandbox campaigns remain ineligible for real delivery. Create fresh drafts after approval.

## Provider, DNS and compliance

1. Keep account mail separate. The CRM has no fallback to Resend. Its /emails API is for transactional mail. Its contacts and Broadcasts service requires a separate implementation for opted-in campaigns. Do not use Resend for prospecting, including through a gateway.
2. Verify the dedicated sending domain with the selected vendor, SPF, DKIM, DMARC alignment and monitored replies. Do not change unrelated MX or publish duplicate SPF records. Configure the signed callback on /api/outreach/events. Test the inbox, replies, complaints, bounces, prior suppressions and one-click opt-outs before enabling any vendor. Use a stable unsubscribe key, preserve previous links, and review suppression history before switching providers.
3. Require affirmative opt-in for all marketing, including promotional updates. The separate US prospecting review described below never counts as consent. Record evidence, date, applicable jurisdiction, source and verified email. A listing, public address, inquiry or claim alone is insufficient. Never route prospecting through Resend. Review recipient jurisdiction, lawful basis, sender identity, subject accuracy, ad disclosure, mailing address, offer terms, opt-out functionality and privacy notice before approval. Review customized copy manually. The template renderer controls the footer, it cannot verify physical address ownership or legal sufficiency. Retain minimal evidence and protect audit and suppression data. Review retention and privacy obligations before launch.
4. Use Settings for daily UTC caps and emergency pause. The worker reserves at most 10 messages per invocation with a five-minute lease and a one-day same-address cooldown. It checks prior steps, consent, claims, purchases, recipient changes, suppression and approval. Gateway and EmailPal requests reuse the job UUID as the idempotency key and retry transient failures up to four attempts. Bavimail requires manual reconciliation as described above. Investigate uncertain outcomes after 23 hours manually. Pausing cannot recall a message already handed to the provider. Monitor failed/stopped jobs, delivery events and webhook retries before increasing limits.

## Automatic Florida introductions

Only the primary directory project registers schedules in `vercel.ts`. The production scheduler checks public business websites from 6 to 9 a.m. Central on Monday through Saturday. It starts in Pensacola and works through other Florida listings. Only eligible free, unclaimed businesses with a unique public website match qualify for one invitation about their existing listing. No repeat introductions, follow-ups or marketing subscriptions are created. If fewer listings qualify, the remaining slots expire.

Automated delivery requires the existing approved Bavimail settings and pilot, the production-only flag `B2B_AUTOMATION=fl-introductions-mon-sat-v1` and a matching policy saved once by `node --import tsx scripts/activate-introductions.mjs --activate` on production main. Ordinary builds never enroll or resume delivery. The release checks the inbox, private test results and approved introduction. Changes to the template, sender or mailing address hold the automation for review.

The worker checks the Central delivery window from 9 to 10 a.m. every ten minutes. It processes up to four messages at a time with an overall ceiling of 20 per local day, including the approved three. A lower limit in Settings takes precedence. The archived and sandbox drafts remain separate. Open Overview for the next run and daily total, or use **Stop all sends** to pause. Before resuming, check provider history for incomplete handoffs. Failures, complaints, two bounces in 24 hours or ambiguous sends pause automatic delivery. The scheduler never retries an uncertain provider handoff.

### Daily shortfall notification

The primary production project checks at 10:15 and 10:35 a.m. Central Monday–Saturday, after the delivery window closes. If fewer than 20 CRM jobs were accepted by the provider that day, the administrator receives one internal operational email at the configured ADMIN_EMAIL via the existing transactional mail transport. The notice distinguishes acceptance from delivery confirmation, reports recorded job stops and safety pauses, current configuration blockers and any missing scheduler evidence. It never invents a reason when the CRM has none. The notice includes aggregate counts only, not prospect contact details. It does not create campaigns, retry outreach, lift a pause or increase the daily cap. A unique append-only log claim prevents duplicate administrator notices, including an uncertain transport handoff; investigate a failed or incomplete notice in the CRM log and Vercel logs. A missing database or cron run can prevent the alert itself. No new database migration or provider credential is needed.

## Manual prospect preparation

Open [Prospecting](https://whoknowsapro.com/admin/outreach?tab=prospecting) for unclaimed Pensacola roofing businesses with no earlier email. The daily screen shows the scheduler state and a pause button. **Check next websites** runs the same checks on demand for your current Florida filters. Fresh matches and exceptions are reused for 14 days. The site check is a match against published pages, not proof of ownership, deliverability or permission.

The scheduler requires the production CRM and a production-only CRON_SECRET with at least 32 characters. Restrict it to the primary project. The GET handler rejects unauthenticated requests and reserves each research time slot once. Daily research is independent of the delivery pause and can be stopped with **Pause research**. It reads only the listed website over HTTPS, checks robots directives, and tries the home page and one linked contact page. A distinct business name, Florida location and single same-domain address are required. Shared sites, conflicting mailboxes, inaccessible pages and missing evidence require attention. Never assume the absence of a contact restriction is permission.

Website checks write a private activity record. Matches appear with a proposed source and date, a note and a personalized introduction. Review the evidence and deselect any doubtful entries. The confirmation applies to each selected address, with one selection of up to ten. Saving rechecks eligibility and stores the address-specific reviews and one draft atomically. It leaves marketing subscriptions, public listings, approvals and delivery controls unchanged. The draft start defaults to 24 hours after saving. A sandbox draft stays in the sandbox. When delivery is separately authorized, make a fresh live draft from still-valid reviews, preview the saved recipients, then decide whether to approve it.

Run `node --test scripts/prospect-*.test.mjs` with Node 22.15+ for isolated website, scheduling, confirmation and rollback tests. The fixtures use no external websites or sending accounts.

## Original pilot setup

The daily preparation job is separate from delivery. The pilot runs only on production with the worker credential and a specific B2B_PILOT batch. Before automated enrollment, the worker can reserve only step zero of that live campaign. New drafts outside the release remain in test mode. Clearing the restriction disables this scheduled route. Revisit scheduling and scope together before a broader launch.

Use `node scripts/outreach-readiness.mjs` in the production project to check the recent reviewed draft, private test events, sender identity and one-click headers. B2B_PILOT is the SHA-256 of the original campaign ID, a vertical bar and its stored value. It is a selector and grants no access. Keep the blanket pause in place. After an authorized release, set the signed unsubscribe secret and provider, policy, verification and live gates in production only.

The one-time command `node --import tsx scripts/prepare-first-live.mjs --draft-only` checks the connection and exact three reviews, then creates a distinct live draft. The original stays intact. Repeating the command never creates additional batches. It runs only when explicitly requested by the operator. No schema changes or sending occur.

In Overview choose **Review all 3 emails**. Review the recipients, wording, mailing address and sender before choosing **Approve and schedule 3 emails**. Confirmation records final approval and unpauses only the restricted release. A stale preview or changed contact requires review again. **Stop all sends** still pauses delivery. If a contact opts out before the scheduled run, the worker skips that address. Check Bavimail for uncertain outcomes before any resend.

## Operating the workspace

- Select membership, Pensacola, FL, Roofing, unclaimed and eligible. Review count, excluded contacts, duplicate addresses, messages, offsets and start time. Limit each draft to 200 recipients. A separate approval is required. Recreate the draft if the audience, sender or templates changed. For website proposals select website and filter to the intended business. No pricing is collected automatically.
- Introductory subjects default to [Business Name] + WhoKnowsAPro.com. The default membership sequence runs on days 0, 5, 10 and 21. Use a second subject to split the sorted audience alternately between A and B. This is descriptive testing, without statistical significance estimates. Plain text remains mandatory. HTML supports only the listed tags and variable links. Test inbox messages are rendered locally and never delivered. Optional AI chooses among fixed greetings using an already installed browser language model and field availability only.
- Website assessment uses listed data only. No website listed or a social link adds 50. No listed email or phone adds 15. Manually confirmed broken site adds 50. Other manual flags add 15 each. Cap at 100. A missing listing field does not prove a business lacks a website. Confirm before proposing work. Quotes and potential MRR are projections. Enter receipts only after payment with unique external references.
- Sync paid Stripe invoices manually from Analytics. Only positive USD paid invoices tied to known subscription IDs are imported. Gross amounts include applicable tax and precede refunds and fees. Sync is idempotent by invoice ID. Large histories may exceed a function timeout. MRR uses the standard $29 and $99 prices for active subscription rows. ARR is 12 times that estimate. Neither is cash collected. Enhanced uses the first available placement, Featured uses the reserved placement when available. Cancellations count canceled subscription records.
- Directory conversion uses current listed businesses with a recorded paid invoice. It is a proxy for free-to-paid conversion because historical free cohorts are unavailable. Trial conversion uses a payment at or after enrollment. CAC uses entered acquisition spend per recorded membership payer. Lifetime value is observed gross per payer. Campaign attribution assigns receipts to the most recent same-purpose send in the preceding 30 days and does not establish causality. Site events exclude flagged automated traffic. Charts use UTC payment periods. Missing Stripe history, refunds, discounts, pending cancellations and incomplete events can affect comparisons.
- Before large-scale use, benchmark the catalog and history queries, which currently aggregate in application memory. Introduce incremental rollups and paginated invoice imports as volume grows. Reconcile any imported suppressions before launch.

## References

[Resend acceptable use](https://resend.com/legal/acceptable-use) · [Resend plans and newsletter requirements](https://resend.com/pricing) · [Webhook verification](https://resend.com/docs/dashboard/webhooks/verify-webhooks-requests) · [Idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Postmark](https://postmarkapp.com/pricing/) · [Vercel schedules](https://vercel.com/docs/cron-jobs/usage-and-pricing) · [FTC commercial email guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)

## December 14, 2026 release review

**Hold the merge, production migration, promotion and delivery.** The inspected production release is af0dd8d1. The tested preview code is b194d000. Mark must explicitly authorize launch. Do not promote a test campaign.

### Data scope

| Scope | Businesses | Placements | Businesses with email | Unique email | Address found again on a listed domain |
| --- | ---: | ---: | ---: | ---: | ---: |
| Catalog including retired categories | 7,811 | 18,879 | 513 | 512 | 452 |
| 40 active cities and 28 visible trades | 7,120 | 17,296 | 405 | 405 | 354 |
| Priority services and cities | 210 | 778 | 37 | 37 | 30 |

Canonical business IDs group repeat placements. The full catalog contains 40 trades, of which 12 are hidden. Every visible address has a dated September 25 source on the listed host. The fresh check matched complete addresses on source pages, homepages or other same-host official pages in retrieved web text. Cached pages are possible. Inbox ownership and deliverability remain unverified. Publication never supplies consent. No visible catalog entry has a blank URL. Of the 210 priority businesses, 197 listed links returned page text and 13 need manual rechecking. Access restrictions or lack of text cannot prove a broken or outdated site. The remaining site inventory needs a current manual review.

The [live coverage ledger](../reports/live-coverage-fill1000gk-2026-12-14.csv) agrees with 1,118 of 1,120 catalog placement counts. Sarasota pest control shows 16 live vs 15 catalog and West Palm Beach pool service 19 vs 20. Matching total placements cannot prove matching unique businesses. The [historical review](../reports/historical-flags-fill1000gk-2026-12-14.json) also records two external destinations with earlier access issues.

The separate hosted preview has 7,122 visible IDs and 211 priority IDs. Its authenticated export found 405 distinct email addresses across 405 businesses, 37 in priority combinations, zero recorded marketing opt-ins, zero missing URLs and zero manual broken or outdated flags. These figures cannot establish the private production totals. For a complete read-only reconciliation, use `node --import tsx scripts/outreach-audit.mjs /private/new-report.csv` with a read-only token loaded securely in a trusted environment. This command uses a read transaction, avoids the cold-start schema initializer, refuses a partial CRM schema, reports missing permission and assessment data as unknown and never overwrites an output. Do not commit the export.

### Acquisition and consent

- Prospecting ranks Pensacola, Pace, Milton, Gulf Breeze, Navarre and Cantonment within Florida. The order within cities is roofing, HVAC, plumbing, electrical, fence builders, landscaping, pool service and general contractors. Cantonment and general contractors have no active catalog entries. Use the private research form for them. Research notes do not publish listings, create contacts or enroll recipients.
- A phone note alone grants no permission. Save address-specific evidence, source, date, jurisdiction and purposes separately. The unchecked option at account verification for both registrations and claims covers only membership updates. Login and billing have no marketing dependency. The verified claim ID, address, business, time and version of the notice are recorded. Suppressions take precedence.
- One relevant US business introduction requires a documented, address-specific review, expires after 30 days and excludes opted-in marketing, prior outreach, existing customers and declines. Recheck authority and data source before approval. Use the saved recipient picker to review actual subject, message, schedule, recipient and variant. The server requires the approving administrator to open at least one saved preview, checks for changes and uses inert opt-out links in preview.
- The sender is **Mark | WhoKnowsAPro.com**. The prospecting subject is fixed at **[Business Name] + WhoKnowsAPro.com**. Confirm actual delivery identity and advertisement, postal address and unsubscribe disclosures in the chosen provider sandbox.

### Provider options and cost

| Provider | Published monthly price | Use and limits |
| --- | --- | --- |
| [Bavimail](https://bavimail.com/terms) | [Free or $5 Developer](https://bavimail.com/pricing) | Explicitly allows compliant cold outreach. Free includes 200 outbound per day, 6,000 total monthly and one webhook. REST API and signed webhooks. Native integration tested with simulations. Requires lawful basis, sender authentication, clean lists and opt-outs. |
| [EmailPal](https://www.emailpal.io/legal/acceptable-use) | [Starter $69](https://www.emailpal.io/) | Targeted lawful B2B. Requires identity, list hygiene, working opt-out, monitored replies and provider limits. The [direct API](https://www.emailpal.io/docs) has a 100-message mailbox ceiling per UTC day and lower operational limits can apply. Native adapter tested with mocks only. |
| [SuperSend](https://supersend.io/legal/aup) | [Starter $59](https://supersend.io/pricing) | 15,000 emails/month, API and webhooks. Optional $5/month inbox and $13/year domain. The connected mailbox provider must also permit the intended use. Requires an adapter. |
| [Resend](https://resend.com/legal/acceptable-use) | [Transactional Free or Pro $20](https://resend.com/pricing) | Current account mail only. The explicit opt-in rule rules out prospecting. Broadcasts has separate contact pricing. |

No purchase or plan change was made. The two existing Turso integrations report Starter at $0. [Vercel Pro](https://vercel.com/pricing) lists $20/month before additional usage and seats. Check actual invoices. At this audience size defer spending on volume. The alternatives above exclude taxes, overages, domains, additional hosting and adapter engineering. Follow the [FTC business guidance](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business) and any additional recipient jurisdiction rules.

### Delivery configuration

Keep OUTREACH_LIVE and B2B_LIVE unset. Only production with all readiness checks, an approved non-sandbox draft, unpaused settings and explicit release authorization can send. B2B requires its own B2B_LIVE approval in addition to the overall switch. Keep CRM_TRIALS off. Configure CRON_SECRET, OUTREACH_SECRET and OUTREACH_ADDRESS before any release. Use independent strong secrets and separate mailboxes for each purpose.

- **Opt-in gateway** uses OUTREACH_PROVIDER=gateway, OUTREACH_VENDOR, OUTREACH_URL, OUTREACH_KEY, OUTREACH_FROM, OUTREACH_INBOUND and OUTREACH_WEBHOOK.
- **Prospecting gateway** uses the equivalent B2B_ keys plus B2B_POLICY=reviewed after reviewing vendor and mailbox terms. Reject Resend downstream. Operate a trusted HTTPS connector, never a redirect or arbitrary vendor endpoint. Validate the provider signature upstream. Preserve consent, sender, text, HTML, one-click headers and the opt-out link. No vendor-generated follow-ups. Persist the Idempotency-Key and return the same unique string id after a retry. The JSON request includes job, purpose, from, to, reply_to, subject, text, html, unsubscribe and headers. Authenticate with a bearer key.
- Sign gateway feedback using base64url HMAC-SHA256 with the channel webhook secret over the channel, a dot, epoch seconds, a dot and the raw JSON bytes. Headers are x-crm-channel (membership or prospecting), x-crm-timestamp and x-crm-signature. Supply id, receipt and event (delivered, reply, unsubscribe, bounced, complained, failed or suppressed) within five minutes. Reconcile suppressions and pending callbacks before retiring a key or provider.
- **Native prospecting option** uses B2B_PROVIDER=emailpal, B2B_MAILBOX, B2B_FROM, B2B_KEY, B2B_WEBHOOK and B2B_POLICY. Set B2B_NATIVE_VERIFIED only after a controlled sandbox confirms the exact mailbox display name, no added signature or foreign reply address, recipient safeguards, one-click headers, receipt fields, opt-outs, message.received and message.delivery_updated signatures and event schemas. Disabled by default. The adapter checks mailbox identity before each handoff. Native provider opt-outs and replies still require reconciliation before a switch. No external account or key was configured.

### Historical release notes for PR #24

1. Protected Vercel preview and production use different Turso stores. Two preview-only rehearsals restored encrypted logical checkpoints to independent in-memory SQLite databases, verified integrity, foreign keys, schema and row digests, and reapplied the migration twice on the restored copy. Pre-migration 14 tables and 32 rows, post-migration 25 tables and 33 rows, excluding recovery storage. The encrypted checkpoints reside inside the staging database. Preserve CRM_STAGING_BACKUP_KEY. This is not an off-site recovery plan. The production team must take an independent backup, restore to a separate target and reconcile the private inventory before any production change. The ordinary build never runs migrations. The manual staging command is `node scripts/outreach-stage.mjs stage`, gated to the isolated Vercel preview, project, branch and key. Verify the preview store binding before invoking it.
2. The hosted build ran the compiled app on loopback against preview Turso. A temporary administrator redeemed a synthetic token once, passed the allowlist, opened the CRM and retrieved a no-store audit. Anonymous, wrong-origin, unsigned webhook and unauthorized cron checks passed. The deployed URL showed the admin sign-in gate. Mark’s individual hosted sign-in via his real mailbox is pending because preview mail is disabled. Use a controlled capture inbox for the operator rehearsal. Do not share credentials or grant anonymous access.
3. Compiled local and hosted-build tests used isolated file outboxes and synthetic records. They covered registration, optional consent, replay, phone notes, saved preview, approval, cancellation, private field checks, quote routing, and Featured conflict before Checkout. Stripe invoice and email transports were mocked. Still verify provider sandbox events, DNS alignment, real Stripe test-mode upgrade, cancellation and signed webhooks, the manual transfer flow, trial expiry and public caching before launch.
4. The original production dependency scan reported 40 advisories, including four critical. The updated frozen production dependency scan returned zero. Development dependencies retain four moderate and one low finding in esbuild, minimatch and satori. Review compatibility before changing transitive major versions. The code review and tests are not a penetration test. Define access, retention and suppression policies, monitor worker failures and keep opt-outs available during rollback.
5. PR #24 subsequently merged. The CRM was enabled separately. Live campaign delivery requires separate approval.
