# Who Knows a Pro directory fill on December 7, 2026

**10 distinct new businesses and 17 placements are live-verified.** Previously listed businesses account for 2 placements. The new-business shortfall is **990**.

The fixed run-start baseline is `c51670acba8db9029e6b934c57d8d45f385d6288`. The catalog and live counts agree on 40 active cities, including Grayton Beach, and 28 public categories. Twelve categories remain hidden.

| Coverage metric | At start | Current confirmed |
| --- | ---: | ---: |
| City/category pages | 1,120 | 1,120 |
| Displayed listings | 17,007 | 17,024 |
| Pages displaying 20 or more | 303 | 304 |
| Pages displaying fewer than 20 | 817 | 816 |
| Empty pages | 0 | 0 |
| Displayed deficit | 5,700 | 5,686 |

The qualifying deficit is **at least 5,895 placements across 850 pages**. Exact qualifying counts are unknown on 1,117 pages. Previous complete audits carried forward cover 0 pages with at least 20 qualifying businesses and 3 below 20. The lower bound excludes historical placements flagged as unsupported and uses the displayed count as the ceiling for the number of qualifying businesses a page can currently contain.

| City and category | Placements for new businesses | Placements for existing businesses | Minimum qualifying deficit |
| --- | ---: | ---: | ---: |
| biloxi-ms / marine-services | 2 | 0 | 13 |
| crestview-fl / marine-services | 1 | 0 | 4 |
| daphne-al / marine-services | 1 | 0 | 4 |
| grayton-beach-fl / marine-services | 1 | 0 | 4 |
| gulf-breeze-fl / auto-mechanics | 0 | 0 | 7 |
| gulf-shores-al / marine-services | 1 | 0 | 2 |
| gulfport-ms / marine-services | 1 | 0 | 13 |
| huntsville-al / septic-services | 1 | 0 | 6 |
| milton-fl / auto-mechanics | 0 | 1 | 6 |
| milton-fl / marine-services | 1 | 0 | 2 |
| navarre-fl / marine-services | 1 | 0 | 0 |
| new-orleans-la / marine-services | 2 | 0 | 6 |
| pace-fl / auto-mechanics | 0 | 1 | 8 |
| panama-city-fl / marine-services | 2 | 0 | 0 |
| pensacola-fl / auto-mechanics | 0 | 0 | 1 |
| pensacola-fl / generator-installation | 1 | 0 | 0 |
| perdido-key-fl / auto-mechanics | 0 | 0 | 9 |

| Priority city | Minimum qualifying deficit |
| --- | ---: |
| destin-fl | 28 |
| fort-walton-beach-fl | 25 |
| crestview-fl | 47 |
| panama-city-fl | 49 |
| panama-city-beach-fl | 116 |
| grayton-beach-fl | 138 |

Research reviewed 391 first-party or corroborating URLs across 246 domains and logged decisions for 55 named businesses. 26 reviewed candidate placements remain pending. The carry-forward ledger contains 610 pending entries. Missing first-party websites, blocked or incomplete pages, existing identities, and unsupported service or city evidence limited additions. Search results did not establish that unaudited markets had exhausted qualifying providers.

The ledger carries 295 historical flags. This run added 3 flags for Navarre Auto Repair placements outside the city of its documented fixed shop. Retail Fix It and Command7 public profiles returned 404. Total Building Solutions remains visible with its existing qualification flags. The review found zero additional confirmed national listings to remove. The 466 existing public suppression rules passed regression checks.

Commit `26e728b3ebff2272bf185036b7556b6a8e4a6514` reached production. 17 placements were committed and deployed, 17 passed category, contextual profile and official-destination checks, and 0 await live confirmation. 0 page counts differed from the expected result. CI conclusion is success. [Production deployment](https://vercel.com/gitmark80s-projects/who-knows-a-pro/BW3AiPoNG53C62ztnyUUkJ93JmGd) · [GitHub CI](https://github.com/gitMark80/who-knows-a-pro/actions/runs/47939875506)

The fixed seed and baseline category pages established new identity and placement status. The run-start live name search was unavailable and the postdeployment search found the expected profiles and placements. Gill’s Crane Service uses one shared public profile with an official site link to its Biloxi page, and the Gulfport and New Orleans cards link to their own service pages. Two Panama City marine placements and one Pensacola generator placement went on pages displaying 20 at the baseline because historical qualification flags established those gaps. Schema, catalog, identity, placement, production build, lint, approval and non-test checks passed. The import and discovery workflow already distinguishes candidate output from qualifying listings. The public page query limit is 200. The seed comparison preserved all 18,591 baseline records.

[Evidence ledger](evidence-fill1000fg-2026-12-07.json) · [Per-page coverage and additions](live-coverage-fill1000fg-2026-12-07.csv)
