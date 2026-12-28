import { activeRegions, type RegionSlug } from './catalog';

// A city may belong to two overlapping local groups. Never pad a short
// list with distant cities just because they share a state.
const groups: readonly (readonly RegionSlug[])[] = [
  ['pensacola-fl', 'gulf-breeze-fl', 'pace-fl', 'milton-fl', 'navarre-fl', 'perdido-key-fl'],
  ['perdido-key-fl', 'orange-beach-al', 'gulf-shores-al', 'foley-al'],
  ['navarre-fl', 'fort-walton-beach-fl', 'destin-fl', 'crestview-fl'],
  ['destin-fl', 'grayton-beach-fl', 'panama-city-beach-fl'],
  ['grayton-beach-fl', 'panama-city-beach-fl', 'panama-city-fl'],
  ['foley-al', 'fairhope-al', 'daphne-al', 'mobile-al'],
  ['biloxi-ms', 'gulfport-ms'],
  ['tampa-fl', 'st-petersburg-fl', 'clearwater-fl', 'sarasota-fl'],
  ['fort-myers-fl', 'naples-fl'],
  ['miami-fl', 'fort-lauderdale-fl'],
  ['fort-lauderdale-fl', 'west-palm-beach-fl'],
];

export function nearbyRegionSlugs(regionSlug: RegionSlug, limit = 6) {
  const active = new Set<string>(activeRegions.map(r => r.slug));
  if (!active.has(regionSlug)) return [];
  const nearby = groups.filter(group => group.includes(regionSlug)).flat();
  return [...new Set(nearby)].filter(slug => slug !== regionSlug && active.has(slug)).slice(0, limit);
}
