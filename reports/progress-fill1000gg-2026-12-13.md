# Directory fill checkpoint · December 13, 2026

Baseline main commit `226348aba8dc1722bae46e74578f8f321ea6ad4e`. This run used the current live catalog of 40 cities, 28 visible categories and 12 hidden categories. Grayton Beach is active. Pensacola Beach is outside the active catalog.

## Published changes

- 8 distinct new businesses live-verified. The shortfall against 1,000 is 992.
- 30 live-verified placements. 21 are for newly added businesses and 9 are for businesses present at the start.
- 1 national placement removed from public display. The Auburn septic page and both public profile URLs were checked. The domain filter preserves the underlying source, approval, claims and billing records.
- Production data commit `3f45e9c3dbd209e40ecc3d267927040476269e83`, Vercel deployment `dpl_EHVVi5xVVy8FYGLGCbsYtLouyFx3`, CI `49139238286`. 0 deployed placements await live verification.

## Coverage

| Metric | Live count |
| --- | ---: |
| Active pages | 1,120 |
| Pages displaying 20+ / fewer than 20 / empty | 307 / 813 / 0 |
| Sum of displayed gaps | 5,516 |
| Pages verified at 20+ qualifying businesses | 0 |
| Fully audited below 20 / empty | 11 / 1 |
| Pages with a proven qualifying shortfall | 885 |
| Pages without an exact qualifying count | 1,109 |
| Minimum qualifying shortfall | 5,971 |

The exact qualifying deficit remains unknown. The coverage CSV includes additions and deficit bounds for all active city and category pairs. The audited counts carry forward qualifying evidence from the prior checkpoint and incorporate this run’s placements and historical findings.

| City | Category | Added businesses’ placements | Existing businesses’ placements | Minimum remaining qualifying deficit |
| --- | --- | ---: | ---: | ---: |
| Auburn, AL | Gutters | 1 | 0 | 6 |
| Auburn, AL | Marine services | 0 | 0 | 17 |
| Auburn, AL | Septic services | 0 | 0 | 14 |
| Biloxi, MS | Gutters | 0 | 0 | 12 |
| Biloxi, MS | Tree service | 0 | 1 | 8 |
| Birmingham, AL | Marine services | 2 | 0 | 15 |
| Daphne, AL | Concrete & driveways | 1 | 0 | 8 |
| Daphne, AL | Roofing | 2 | 1 | 4 |
| Daphne, AL | Tree service | 1 | 0 | 2 |
| Destin, FL | Pool service | 0 | 1 | 0 |
| Fairhope, AL | Concrete & driveways | 1 | 0 | 9 |
| Fairhope, AL | Roofing | 3 | 1 | 6 |
| Fairhope, AL | Tree service | 1 | 0 | 3 |
| Foley, AL | Concrete & driveways | 1 | 0 | 5 |
| Foley, AL | Roofing | 1 | 0 | 7 |
| Foley, AL | Tree service | 1 | 0 | 5 |
| Gulf Breeze, FL | Gutters | 0 | 1 | 0 |
| Gulf Shores, AL | Roofing | 1 | 0 | 8 |
| Gulfport, MS | Gutters | 0 | 0 | 12 |
| Mobile, AL | Appliance repair | 0 | 1 | 6 |
| Mobile, AL | Concrete & driveways | 1 | 0 | 0 |
| Mobile, AL | Roofing | 2 | 1 | 0 |
| Mobile, AL | Tree service | 1 | 0 | 0 |
| Navarre, FL | Gutters | 0 | 1 | 0 |
| Panama City Beach, FL | Pool service | 0 | 1 | 0 |
| Sarasota, FL | Marine services | 1 | 0 | 1 |

## Evidence and remaining work

- 230 public URLs checked and 46 distinct candidates recorded in the detailed decisions and qualification ledger. 24 candidate placements reviewed this run remain pending. The carried-forward ledger contains 971 unresolved candidate placements.
- 9 historical placement findings reviewed, including 6 additions to the historical ledger. Auburn Sports & Marine’s site identifies Auburn, Washington. Alabama Trolling Motors and Rainbow Rain Gutters lead to hosting notices. Aqua Oasis Pool Construction and ScreenIT lack official support for the listed pool-maintenance category. Alphatec’s Sarasota service area remains unsupported.
- Retail Fix It and Command7 were checked as commercial networks with previously excluded public profiles. Total Building Solutions remains a historical flag for commercial work. Its public listing was observed.
- Research in Destin, Fort Walton Beach, Crestview and Panama City surfaced existing profiles, failed official website checks, and unresolved category and geographic evidence. Continue from the lowest verified counts and leave incomplete pages below target when evidence is limited.
- [All public pages and deficits](live-coverage-fill1000gg-2026-12-13.csv)
- [Publication status and baseline](evidence-fill1000gg-2026-12-13.json)
- [Placement evidence](placement-evidence-fill1000gg-2026-12-13.json)
- [Pending candidate decisions](pending-candidates-fill1000gg-2026-12-13.json)
- [Historical audit](historical-flags-fill1000gg-2026-12-13.json)
- [National exclusion evidence](national-brand-fill1000gg-2026-12-13.json)
