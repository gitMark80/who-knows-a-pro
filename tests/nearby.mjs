import assert from 'node:assert/strict';
import { activeRegions } from '../data/catalog.ts';
import { nearbyRegionSlugs } from '../data/nearby-regions.ts';
for (const r of activeRegions) {
  const cities = nearbyRegionSlugs(r.slug);
  assert.ok(cities.length <= 6);
  assert.equal(new Set(cities).size,cities.length);
  assert.ok(cities.every(c => c!==r.slug && activeRegions.some(a=>a.slug===c)));
}
assert.ok(nearbyRegionSlugs('pensacola-fl').includes('pace-fl'));
assert.ok(nearbyRegionSlugs('perdido-key-fl').includes('orange-beach-al'));
assert.deepEqual(nearbyRegionSlugs('tallahassee-fl'),[]);
assert.ok(!nearbyRegionSlugs('tampa-fl').includes('miami-fl'));
