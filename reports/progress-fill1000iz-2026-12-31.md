# Who Knows a Pro directory fill and contact audit, December 31, 2026

Fixed run-start main was `d4d4bc9de3dab136420adb381aadcf1bbf249464`. Current catalogs expose 40 active cities and 28 visible categories, with 12 hidden categories. Grayton Beach is active. Panama City and Panama City Beach are separate. All 1,120 public pages were read before publishing. No competing fill was active at the baseline check.

**2 distinct new businesses published and live-verified.** 2 verified placements for new businesses and 2 for existing businesses. Shortfall against 1,000 new businesses was **998**. 0 current placements await exact live verification.

## Public contact audit

| Measure | Count |
| --- | ---: |
| Existing listing cards audited | 18148 |
| Distinct public profile slugs represented | 7720 |
| Missing phone fields before changes | 17915 |
| Existing phone fields added and live-verified | 1002 |
| Existing public profiles with a live-verified added number | 200 |
| Existing phone fields still unresolved | 16913 |
| Missing website links before changes | 0 |
| Existing website fields added | 0 |
| Remaining missing website links | 0 |
| Existing contact updates awaiting live verification | 0 |
| Phone links live-verified on this run’s new placements | 4 |

Checked 200 corresponding profile pages. 200 exposed the verified number, accounting for phone formatting. The audit records any profile discrepancies separately from the 1,002 verified category-card links. Checked 340 candidate contact sites in the contact research batches. Website completeness is based on whether cards have a link. Link quality was checked for researched destinations and newly added placements. Phone enrichment is applied after merging existing listing data and skips claimed records. The prior fixture failure was corrected by adding an empty contact dataset to the isolated fixture.

## Directory coverage

| Measure | Before | After |
| --- | ---: | ---: |
| Public city/category pages | 1120 | 1120 |
| Displaying 20 or more records | 392 | 392 |
| Displaying fewer than 20 records | 728 | 728 |
| Displaying zero records | 0 | 0 |
| Displayed deficit | 4709 | 4705 |
| Confirmed below 20 qualifying businesses | 793 | 806 |
| Verified with at least 20 qualifying businesses | 0 | 0 |
| Previously audited pages with zero qualifying businesses | 1 | 1 |
| Unknown exact qualifying business counts | 1112 | 1112 |
| Minimum remaining qualifying deficit | 5172 | 5213 |

The qualification deficit is a lower bound. Historical commercial listings are excluded where supported, and unaudited records do not establish completion. Previously flagged findings with no separately attributable deduction are handled conservatively to avoid double counting.

| City | Category | New business placements | Existing business placements | Minimum qualifying deficit |
| --- | --- | ---: | ---: | ---: |
| Birmingham, AL | Painting | 1 | 0 | 7 |
| Dothan, AL | HVAC | 0 | 1 | 10 |
| Dothan, AL | Plumbing | 1 | 1 | 9 |

Reviewed 33 named directory candidate identities or historical groups. 65 named candidate placements remain pending across current and carried research. 5 prior-run placements still have official-destination blockers. Priority-market leads commonly repeated existing identities, lacked a first-party site or could not establish exact local residential coverage. No market-wide shortage was verified.

Rechecked 110 historical Nexcore Pro and Clients First Landscape Solutions cards from current official sources. 47 had no matching earlier flag in the historical ledgers checked. The audit also confirmed one duplicate Destin gutter placement and flagged four possible septic duplicates for ownership review. Retail Fix It and Command7 remain publicly excluded and their public profiles both returned 404. No additional big national brand was confirmed for suppression.

The candidate collector already targets 20 and defaults to dry run. Qualification, exact page capacity, identity deduplication and seed preservation passed. The approval, non-test, claim and billing gates stayed in place.

| Change | Commit | Production | CI at checkpoint |
| --- | --- | --- | --- |
| Public contact fallback and initial numbers | 696e1d10e48a | READY | isolated fixture initially missed the new data dependency |
| More contacts, fixture correction and four placement entries | 977f21db0b10 | READY | success |

- [Placement evidence](placement-evidence-fill1000iz-2026-12-31.json)
- [City and category coverage](live-coverage-fill1000iz-2026-12-31.csv)
- [Contact counts by page](contact-coverage-fill1000iz-2026-12-31.csv)
- [Contact audit and publication status](contact-audit-fill1000iz-2026-12-31.json)
- [Pending placement candidates](pending-candidates-fill1000iz-2026-12-31.json)
- [Historical audit flags](historical-flags-fill1000iz-2026-12-31.json)
