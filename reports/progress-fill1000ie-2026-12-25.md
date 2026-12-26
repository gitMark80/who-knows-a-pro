# Who Knows a Pro checkpoint · December 25, 2026, late evening

Fixed main baseline `212e68dd4c15ba837377047df9e45525ebc63107` with 19,473 seed rows. The current catalog contains 40 active cities and 28 visible categories, with 12 hidden. Grayton Beach is active and Pensacola Beach is inactive. Panama City and Panama City Beach are distinct.

**10 distinct new businesses published and live-verified.** 12 placements belong to new businesses and 3 belong to businesses already listed. The shortfall is **990 new businesses**. Committed and deployed 15 placements. Live-verified 15 rendered cards, profiles and official website destinations. 0 placements await live verification.

- `18375100c377` · [Production READY](https://vercel.com/restless-faith-media/who-knows-a-pro/7cPVxLZZRWa3EhtJ3XEShV86pF3G) · [CI success](https://github.com/gitMark80/who-knows-a-pro/actions/runs/51900321680)
- `b158e2155467` · [Production READY](https://vercel.com/restless-faith-media/who-knows-a-pro/77jhXoJTdTXBkyEDraALzccvg63r) · [CI success](https://github.com/gitMark80/who-knows-a-pro/actions/runs/51900860639)
- `f4d93cf73635` · [Production READY](https://vercel.com/restless-faith-media/who-knows-a-pro/6RbjYNeBtLVLWMbmmD2m5mpjX92a) · [CI success](https://github.com/gitMark80/who-knows-a-pro/actions/runs/51901222587)

| Coverage measure | Baseline | Current |
| --- | ---: | ---: |
| Active public city/category pages | 1,120 | 1,120 |
| Pages displaying 20 or more | 362 | 364 |
| Pages displaying fewer than 20 | 758 | 756 |
| Pages displaying zero | 0 | 0 |
| Displayed record deficit | 4,940 | 4,934 |
| Pages verified at 20 or more | 0 | 0 |
| Pages confirmed below 20 qualifying businesses | 815 | 815 |
| Pages confirmed empty of qualifying businesses | 1 | 1 |
| Pages with unknown exact qualifying counts | 1,112 | 1,112 |
| Minimum qualifying placement deficit | 5,404 | 5,397 |

The page audit counts rendered listings. Documented exclusions reduce the upper bound on qualifying businesses. The resulting deficit is a minimum and exact historical coverage remains unknown on the pages indicated.

| City | Category | New-business placements | Existing-business placements | National placements suppressed | Minimum qualifying gap |
| --- | --- | ---: | ---: | ---: | ---: |
| Baton Rouge, LA | Appliance repair | 1 | 0 | 0 | 9 |
| Clearwater, FL | Garage door repair | 0 | 0 | 1 | 8 |
| Crestview, FL | Marine services | 1 | 0 | 0 | 12 |
| Daphne, AL | Auto body & collision | 1 | 0 | 0 | 15 |
| Fairhope, AL | Auto body & collision | 1 | 0 | 0 | 16 |
| Foley, AL | Marine services | 0 | 1 | 0 | 7 |
| Fort Myers, FL | Electrical | 3 | 0 | 0 | 0 |
| Fort Myers, FL | Garage door repair | 0 | 0 | 1 | 6 |
| Fort Walton Beach, FL | Garage door repair | 0 | 1 | 0 | 3 |
| Fort Walton Beach, FL | Marine services | 1 | 0 | 0 | 0 |
| Jacksonville, FL | Garage door repair | 0 | 0 | 1 | 1 |
| Jacksonville, FL | Water damage & mold remediation | 1 | 0 | 0 | 1 |
| Milton, FL | Marine services | 0 | 1 | 0 | 2 |
| Naples, FL | Garage door repair | 0 | 0 | 1 | 5 |
| Orlando, FL | Garage door repair | 0 | 0 | 1 | 1 |
| Sarasota, FL | Garage door repair | 1 | 0 | 1 | 2 |
| St. Petersburg, FL | Garage door repair | 0 | 0 | 1 | 10 |
| Tampa, FL | Garage door repair | 2 | 0 | 1 | 2 |

| Priority city | Largest confirmed minimum gaps |
| --- | --- |
| Destin, FL | Auto body & collision (15), Appliance repair (6), Septic services (4), Garage door repair (3) |
| Fort Walton Beach, FL | Auto body & collision (9), Appliance repair (8), Septic services (4), Garage door repair (3) |
| Crestview, FL | Auto body & collision (15), Appliance repair (14), Marine services (12), Garage door repair (6) |
| Panama City, FL | Auto body & collision (14), Septic services (9), Appliance repair (7), Pest control (7) |

The remaining priority-city gaps yielded repeat identities and candidates with unavailable websites or insufficient first-party evidence. The confirmed gaps are targets for continued research. Local shortages remain provisional where screening is incomplete.

Screened 250 domains and made 42 placement decisions about 39 named businesses. 17 decisions remain pending in this run and 437 in the merged ledger. 64 additional screened domains await a named decision.

Refreshed 5 historical flags and separately verified 3 existing placements. The two R&R Backhoe profiles in Dothan share a service contact and operating identity. The coverage bound already deducts one duplicate. Hometown Garage Doors’ alternate Crestview website matches the existing company.

The merged historical ledger contains 155 unsupported residential service, 121 incorrect category, 349 unsupported geography, 6 intermediary, 31 duplicate identity, 39 invalid website flags. Flags can overlap.

Retail Fix It and Command7 describe commercial maintenance networks. Their named public profiles returned 404 and exact searches returned no matches. The existing national rule also blocked Current Electrical, whose official ownership evidence connects it to a national service network. Two garage-door brands belonging to national On Track Partners were suppressed on eight city/category pages. Both direct public profiles and exact searches were checked after deployment. The existing domain filter preserves the underlying records, claims and billing.

The generated-seed comparison preserved every baseline row outside the two new public exclusions. The qualification policy, 521 national domain rules, public approval and non-test gates, claim and billing preservation tests, and TypeScript checks passed.

Resume from current main, reconcile all live page counts against the committed CSV, and upsert the named evidence and pending ledgers. Start further screening with the priority-city gaps above.

- [Placement evidence](placement-evidence-fill1000ie-2026-12-25.json)
- [Live coverage](live-coverage-fill1000ie-2026-12-25.csv)
- [Historical flags](historical-flags-fill1000ie-2026-12-25.json)
- [National visibility checks](national-visibility-fill1000ie-2026-12-25.json)
- [Pending candidates](pending-candidates-fill1000ie-2026-12-25.json)
- [Run evidence](evidence-fill1000ie-2026-12-25.json)
