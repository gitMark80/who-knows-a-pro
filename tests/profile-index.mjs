import assert from 'node:assert/strict';
import { isBusinessProfileIndexable as eligible, businessStructuredJsonLd as schema } from '../lib/business-profile.ts';
import { sqlRun, listIndexableBusinessSlugs, getBusinessProfile } from '../db/runtime.ts';
process.env.TURSO_DATABASE_URL = 'file::memory:';
delete process.env.TURSO_AUTH_TOKEN;
const summary = 'We repair copper water lines and install outdoor faucets.';
const row = { name:'Example', approved:1, phone:'850-555-0100', service_area:'Pace', summary };
for (const change of [{phone:null},{service_area:' '},{summary:'Coming soon'},{is_test:1},{approved:0},{summary:'https://example.com/a/b/c/d'}]) {
  assert.equal(eligible({...row,...change}),false);
}
assert.ok(eligible(row));
assert.ok(eligible({...row,service_area:null,address:'123 Example St'}));
assert.equal(schema(row)['@type'],'LocalBusiness');
assert.equal(schema(row).areaServed,'Pace');
assert.equal(schema(row).address,undefined);
await sqlRun("INSERT INTO businesses (id,slug,name,region,trade,location,website,approved,updated_at,phone,summary) VALUES ('fixture','fixture','Example','pace-fl','plumbing','Pace','https://fixture.test',1,1,?,?)",[row.phone,summary]);
for(const expected of [false,true]) {
  if(expected) await sqlRun("UPDATE businesses SET service_area='Pace' WHERE id='fixture'");
  assert.equal(eligible((await getBusinessProfile('fixture')).profile),expected);
  assert.equal((await listIndexableBusinessSlugs()).some(r=>r.slug==='fixture'),expected);
}
