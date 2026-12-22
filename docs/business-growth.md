# Adaptive business growth funnel (v1)

- Public route: /business-growth (optional business, region, trade parameters, validated server-side).
- Entry links: /claim and /pricing. Outreach can later link directly with a valid business ID and UTM tags; no outreach templates or schedules are changed in this PR.
- Admin-only analytics: /admin/business-growth, linked from /admin/funnel. Uses existing event storage and rate-limit/bot/opt-out protection. No database migration or new API key required. The website consultation CTA opens a mail draft; it does not create a CRM lead or send an email automatically.
- The recommendation adapts to selected priorities, budget and a branch-specific question. Free and comparison options remain visible. Featured is subject to availability and rechecked by the existing checkout. No automatic checkout.
- Fixed choice analytics are aggregate events, not unique users or attributed paid outcomes. No free text is collected. Do not infer conversion rates directly from these event totals.
- This is rules-based, not autonomous model learning. Future work: use permissioned CRM and server-confirmed claims and Stripe outcomes to evaluate experiments; require review before changing recommendations or sending outreach.

## Test
Run `node --experimental-strip-types --test scripts/business-growth.test.mjs` on Node 22.13+; then `pnpm build` and verify the four branches, Back/Change answers, signed-in and signed-out destinations, availability check, opt-out and admin authorization on a preview deployment.
