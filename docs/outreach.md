# Who Knows a Pro sales workspace

Open /admin, sign in through the existing admin email flow, then open /admin/outreach. This branch starts paused. Do not activate live delivery without Mark’s explicit approval. No deployment, login or directory import enrolls a business.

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
   CRM_BACKUP_CONFIRMED=yes node scripts/outreach-migrate.mjs
   pnpm exec tsc --noEmit
   pnpm lint
   pnpm build
   ```

   The additional offline integration harness uses tsx as a test-only dependency. Install it in a disposable checkout with `npm install --no-save --package-lock=false tsx` if needed, then run `node scripts/outreach-integration.mjs`. It creates an isolated file database and uses synthetic directory data, fake signed events, a mocked mail transport and a mocked Stripe invoice iterator. No hosted services are required by the test.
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
| OUTREACH_PROVIDER, OUTREACH_KEY | resend and a separate domain-restricted API key |
| OUTREACH_FROM | Bare address on a dedicated authenticated marketing subdomain. Display name is Mark \| WhoKnowsAPro.com |
| OUTREACH_INBOUND | Dedicated receiving domain, without @, configured for inbound Resend events |
| OUTREACH_WEBHOOK | Signing secret for this marketing webhook endpoint only |
| OUTREACH_SECRET | Stable high-entropy unsubscribe signing secret of at least 32 characters. Preserve old links during key changes |
| CRON_SECRET | Independent high-entropy secret for Vercel Cron |
| OUTREACH_LIVE | Leave unset. Only the value approved on Vercel production can unlock delivery after explicit approval |

Keep every credential server-only. None belongs in NEXT_PUBLIC_ variables. Use separate production and staging credentials. Check that the sender domain, inbound mailbox routing, webhook and physical address are operational before approval. Preview is hard-blocked from sending. Sandbox campaigns remain ineligible for real delivery. Create fresh drafts after approval.

## Provider, DNS and compliance

Resend fits the existing API stack and supports per-message idempotency, delivery events and signed inbound events. Use a separate domain, key and webhook, preferably a separate account. Postmark Broadcast Streams are an alternative requiring their own adapter and suppression handling. Neither should be used as a route around consent. Budget $0 for a small isolated sandbox within existing infrastructure allowances. Resend lists 3,000 emails/month with a 100/day free cap, or $20/month for 50,000. Additional domains, receiving and usage may require an upgrade. Postmark lists a $15 entry paid tier. Check current provider pricing and include Vercel function invocations, Turso reads, DNS and existing billing costs. The 15-minute cron requires an eligible Vercel plan. No subscription changes are made here.

1. Add a dedicated marketing subdomain in Resend. Copy its exact SPF return-path record, DKIM records and required MX values into DNS. Do not overwrite the main domain’s MX or publish multiple SPF records at one hostname. Verify sender alignment. Configure a separate receiving subdomain with the provider’s inbound MX. Publish DMARC for the sending domain, initially monitoring reports with p=none, then enforce quarantine or reject after checking alignment across legitimate mail streams.
2. Configure POST https://whoknowsapro.com/api/outreach/events for email.sent, delivered, delivery_delayed, bounced, failed, suppressed, complained and received events using the provider’s email.* names. Verify signed delivery and signed reply routing. Monitor the provider inbox for the actual replies. The CRM records events, not message bodies. An inbound reply to the unique job address stops that sequence. Manual reply recording is also available. A hard or soft bounce, complaint, suppression or opt-out prevents future enrollment at the address. GET shows a confirmation form. POST handles both confirmation and one-click opt-out. Do not use link rewriting for opt-outs.
3. Require affirmative opt-in for each purpose. Record evidence, date, applicable jurisdiction, source and verified email. A listing, public address, inquiry or claim alone is insufficient. Do not send unsolicited cold mail. Review recipient jurisdiction, lawful basis, sender identity, subject accuracy, ad disclosure, mailing address, offer terms, opt-out functionality and privacy notice before approval. Review customized copy manually. The template renderer controls the footer, it cannot verify physical address ownership or legal sufficiency. Retain minimal evidence and protect audit and suppression data. Review retention and privacy obligations before launch.
4. Use Settings for daily UTC caps and emergency pause. The worker reserves at most 10 messages per invocation with a five-minute lease and a one-day same-address cooldown. It checks prior steps, consent, claims, purchases, recipient changes, suppression and approval. A job UUID is reused as the idempotency key. Retry transient failures up to four attempts. Investigate uncertain outcomes after 23 hours manually. Pausing cannot recall a message already handed to the provider. Monitor failed/stopped jobs, delivery events and webhook retries before increasing limits.

## Operating the workspace

- Select membership, Pensacola, FL, Roofing, unclaimed and eligible. Review count, excluded contacts, duplicate addresses, messages, offsets and start time. Limit each draft to 200 recipients. A separate approval is required. Recreate the draft if the audience, sender or templates changed. For website proposals select website and filter to the intended business. No pricing is collected automatically.
- Introductory subjects default to [Business Name] + WhoKnowsAPro.com. The default membership sequence runs on days 0, 5, 10 and 21. Use a second subject to split the sorted audience alternately between A and B. This is descriptive testing, without statistical significance estimates. Plain text remains mandatory. HTML supports only the listed tags and variable links. Test inbox messages are rendered locally and never delivered. Optional AI chooses among fixed greetings using an already installed browser language model and field availability only.
- Website assessment uses listed data only. No website listed or a social link adds 50. No listed email or phone adds 15. Manually confirmed broken site adds 50. Other manual flags add 15 each. Cap at 100. A missing listing field does not prove a business lacks a website. Confirm before proposing work. Quotes and potential MRR are projections. Enter receipts only after payment with unique external references.
- Sync paid Stripe invoices manually from Analytics. Only positive USD paid invoices tied to known subscription IDs are imported. Gross amounts include applicable tax and precede refunds and fees. Sync is idempotent by invoice ID. Large histories may exceed a function timeout. MRR uses the standard $29 and $99 prices for active subscription rows. ARR is 12 times that estimate. Neither is cash collected. Enhanced uses the first available placement, Featured uses the reserved placement when available. Cancellations count canceled subscription records.
- Directory conversion uses current listed businesses with a recorded paid invoice. It is a proxy for free-to-paid conversion because historical free cohorts are unavailable. Trial conversion uses a payment at or after enrollment. CAC uses entered acquisition spend per recorded membership payer. Lifetime value is observed gross per payer. Campaign attribution assigns receipts to the most recent same-purpose send in the preceding 30 days and does not establish causality. Site events exclude flagged automated traffic. Charts use UTC payment periods. Missing Stripe history, refunds, discounts, pending cancellations and incomplete events can affect comparisons.
- Before large-scale use, benchmark the catalog and history queries, which currently aggregate in application memory. Introduce incremental rollups and paginated invoice imports as volume grows. Reconcile any imported suppressions before launch.

## References

[Resend acceptable use](https://resend.com/legal/acceptable-use) · [Resend plans and newsletter requirements](https://resend.com/pricing) · [Webhook verification](https://resend.com/docs/dashboard/webhooks/verify-webhooks-requests) · [Idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Postmark](https://postmarkapp.com/pricing/) · [Vercel schedules](https://vercel.com/docs/cron-jobs/usage-and-pricing) · [FTC commercial email guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)
