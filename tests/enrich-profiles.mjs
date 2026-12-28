import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extract } from '../scripts/enrich-profiles.mjs';
import { directorySeed } from '../data/directory.ts';
import { inProfilePilot } from '../data/profile-pilot.ts';
import { site } from '../lib/outreach/site-check.mjs';
import { listBusinesses, sqlRun } from '../db/runtime.ts';
process.env.TURSO_DATABASE_URL='file::memory:';
delete process.env.TURSO_AUTH_TOKEN;
const name='Sample Plumbing', website='https://sample-plumbing.com/';
const entity={'@type':'Plumber',name,telephone:'(850) 555-0123',areaServed:[{name:'Pace'}],
  address:{streetAddress:'10 Example St',addressLocality:'Pace',addressRegion:'FL',postalCode:'32571'}};
function page(change={}) {
  return {url:website,html:'(850) 555-0123 (850) 555-0124<script type="application/ld+json">'+JSON.stringify({'@graph':[{...entity,...change}]})+'</script>'};
}
const read=(...pages)=>extract({name,website},pages);
assert.equal(read(page()).phone.url,website);
assert.equal(read(page()).address.value,'10 Example St, Pace, FL 32571');
assert.equal(read(page()).service_area.value,'Pace');
assert.deepEqual(read(page({name:'Other'})),{});
assert.deepEqual(read({...page(),url:'https://other.example.org'}),{});
assert.deepEqual(read(page({areaServed:'Seattle'})),{});
assert.equal(read(page(),page({telephone:'850-555-0124'})).phone,undefined);
assert.equal(read(page({address:{addressLocality:'Pace'}})).address,undefined);
assert.equal(read(page({areaServed:null})).service_area,undefined);
const records=JSON.parse(readFileSync('data/profile-evidence.json','utf8'));
for(const [slug,{website,...fields}] of Object.entries(records)) {
  assert.ok(directorySeed.some(b=>b.mainSlug===slug && b.website===website && inProfilePilot(b)));
  for(const {url,value} of Object.values(fields)) assert.ok(value && site(url)===site(website));
}
const cards=await listBusinesses('pensacola-fl','plumbing');
const sample=cards.find(b=>b.main_slug==='barberi-plumbing');
assert.ok(sample.address && sample.phone);
await sqlRun(`INSERT INTO businesses(id,slug,main_slug,name,website,region,trade,location,phone,owner_email,approved,updated_at)
 VALUES(?,?,?,?,?,?,?,?,?,?,1,1)`,[sample.id,sample.slug,sample.main_slug,sample.name,sample.website,sample.region,sample.trade,sample.location,'Owner phone','owner@example.org']);
const updated=(await listBusinesses('pensacola-fl','plumbing')).find(b=>b.id===sample.id);
assert.equal(updated.phone,'Owner phone');
assert.equal(updated.address,null);
console.log('Validated',Object.keys(records).length,'profile records across',directorySeed.filter(b=>inProfilePilot(b)&&records[b.mainSlug]?.website===b.website).length,'placements');
