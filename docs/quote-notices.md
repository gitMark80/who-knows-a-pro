# Quote notices

The normal database setup adds quote_notices and its indexes. The existing outreach tables must already be installed for unfeatured notices. The admin queue, admin email and direct Featured routing operate independently.

A live release needs QUOTE_NOTICES_LIVE=approved in Vercel Production, the existing approved B2B and outreach switches, an unpaused CRM, signed unsubscribe secret, sender postal address and a ready B2B provider that permits these notices. Preview sends are disabled. Confirm that the provider and sender allow this specific use before enabling. A published address is not marketing consent.

These are event-triggered notifications outside the scheduled introduction campaign. They have no follow-up sequence. A quote can notify several recipients immediately. Suppressions and existing provider callbacks use crm_job with a quote-specific ID. A provider receipt marks a notice sent. An incomplete handoff is never automatically resent. Check the receipt history before reconciling an unsent row. A claim link visit is recorded once and does not grant access.

Run the isolated test with `node --import tsx tests/quote-notices.mjs`. It uses SQLite in memory and a temporary local mail file.
