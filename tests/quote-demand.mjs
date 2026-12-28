import assert from 'node:assert/strict';
import {sqlRun} from '../db/runtime.ts';
import {listLeadPageCountsLast30Days} from '../db/revenue.ts';
process.env.TURSO_DATABASE_URL='file::memory:';
delete process.env.TURSO_AUTH_TOKEN;
const now=Date.now();
assert.deepEqual(await listLeadPageCountsLast30Days(now),[]);
for(const [id,trade,age,routed] of [['a','hvac',0,0],['b','hvac',30,0],['c','hvac',31,0],['d','plumbing',1,1],['e','roofing',1,0]]) {
  await sqlRun(`INSERT INTO leads(id,name,email,phone,zip,job_description,preferred_contact_method,region,trade,page_url,ip_address,routed,created_at)
    VALUES(?,'Test','test@example.org','0','0','Job','phone','pace-fl',?,'url','ip',?,?)`,[id,trade,routed,now-age*86400000]);
}
for(const [id,lead,kind,sent,click] of [['1','a','claim',1,1],['2','a','claim',1,null],['3','b','claim',null,null],['4','c','claim',1,1],['5','b','dashboard',1,1]]) {
  await sqlRun('INSERT INTO quote_notices VALUES(?,?,?,?,?,?,?)',[id,lead,id,id,kind,sent,click]);
}
for(const [trade,status] of [['plumbing','active'],['roofing','pending']]) {
  await sqlRun(`INSERT INTO featured_slots(id,region,trade,business_id,business_slug,status,reserved_until,updated_at)
    VALUES(?,'pace-fl',?,'test','test',?,?,?)`,[trade,trade,status,now+1000,now]);
}
const rows=await listLeadPageCountsLast30Days(now);
assert.deepEqual(rows.map(r=>[r.trade,r.count,r.unsold_count,r.featured,r.sent,r.clicked]),[
  ['hvac',2,2,'Open',2,1],['plumbing',1,0,'Active',0,0],['roofing',1,1,'Held',0,0],
]);
