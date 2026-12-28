import assert from 'node:assert/strict';
import { reserveFeaturedSlot, releaseFeaturedReservation, featuredAvailability, firstFeaturedOnPage,
  upsertSubscription, syncFeaturedSlot, getActiveFeaturedSlot } from '../db/revenue.ts';
process.env.TURSO_DATABASE_URL = 'file::memory:';
delete process.env.TURSO_AUTH_TOKEN;
const page = ['pace-fl', 'plumbing'];
const request = { region:page[0], trade:page[1], businessId:'1', businessSlug:'fixture' };
const subscription = { ...request, id:'sub', customerId:'cus', plan:'featured', featuredRegion:page[0], featuredTrade:page[1] };
assert.equal(await featuredAvailability(...page),'founding');
const slots = await Promise.all([reserveFeaturedSlot(request), reserveFeaturedSlot({...request,businessId:'2',businessSlug:'other'})]);
assert.equal(slots.filter(Boolean).length,1);
assert.equal(await featuredAvailability(...page),'taken');
await releaseFeaturedReservation(slots.find(Boolean).id);
assert.equal(await featuredAvailability(...page),'founding');
await reserveFeaturedSlot(request);
assert.equal(await firstFeaturedOnPage(...page),true);
for(const status of ['trialing','active','canceled']) {
  await upsertSubscription({...subscription,status});
  await syncFeaturedSlot({...request,subscriptionId:subscription.id,status});
  assert.equal(Boolean(await getActiveFeaturedSlot(...page)),status!=='canceled');
  assert.equal(await firstFeaturedOnPage(...page),false);
}
assert.equal(await featuredAvailability(...page),'standard');
assert.equal(await featuredAvailability('pace-fl','roofing'),'founding');
assert.equal(await featuredAvailability('milton-fl','plumbing'),'founding');
