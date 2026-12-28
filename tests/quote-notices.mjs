import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { sqlRun, sqlAll, sqlBatch } from '../db/runtime.ts';
import { ddl } from '../lib/outreach/schema.mjs';
import { inboxForOwner, notifyListings, trackClaimVisit } from '../lib/quote-notices.ts';
import { unsubscribe } from '../lib/outreach/delivery.mjs';
const outbox = (await mkdtemp(tmpdir()+'/quotes-'))+'/outbox';
Object.assign(process.env,{TURSO_DATABASE_URL:'file::memory:',TURSO_AUTH_TOKEN:'',VERCEL:'',VERCEL_ENV:'',
  EMAIL_OUTBOX_FILE:outbox, OUTREACH_SECRET:'x'.repeat(40)});
await sqlBatch(ddl.map(sql=>({sql})));
await sqlRun("INSERT INTO crm_block VALUES ('blocked@example.org','unsubscribe',0)");
const b={id:'1',name:'Example',region:'pace-fl',trade:'plumbing',slug:'example-pace',main_slug:'example',approved:1,
  website:'https://example.org',public_email:'inbox@example.org',email_verified_at:'2026-09-01',email_source_url:'https://www.example.org/contact'};
const owner={...b,owner_email:'owner@example.org'};
await sqlRun(`INSERT INTO leads (id,name,email,phone,zip,job_description,preferred_contact_method,region,trade,page_url,ip_address,
 routed,owner_notification_status,business_notification_status,created_at) VALUES
 ('lead','Private Person','private@test.example','5550123','12345','Private job','email','pace-fl','plumbing','page','ip',0,'sent','not_applicable',1)`);
const send=()=>notifyListings('lead','Pace, FL','Plumbing',[b,b,
  {...b,main_slug:'two',public_email:'blocked@example.org'},
  {...b,main_slug:'three',public_email:'other@example.org',email_verified_at:null},
  {...b,main_slug:'four',public_email:'other@example.org',email_source_url:'https://not-official.example'},
  {...b,main_slug:'five',public_email:'test@example.org',is_test:1}]);
await send();await send();
const msg=JSON.parse(await readFile(outbox,'utf8'));
assert.equal(msg.to,b.public_email);
assert.match(msg.html,/claim\?business=example-pace/);
assert.doesNotMatch(msg.html,/Private|5550123|12345|private@/i);
const [row]=await sqlAll('SELECT * FROM quote_notices');
await trackClaimVisit(row.id,'other');
assert.equal((await sqlAll('SELECT * FROM quote_notices'))[0].clicked_at,null);
await trackClaimVisit(row.id,b.slug);
assert.ok((await sqlAll('SELECT * FROM quote_notices'))[0].clicked_at);
assert.deepEqual(await inboxForOwner(b),[]);
assert.deepEqual(await inboxForOwner({...owner,main_slug:'different'}),[]);
assert.equal((await inboxForOwner(owner))[0].email,'private@test.example');
assert.ok(await unsubscribe(msg.html.match(/unsubscribe\?t=([^"]+)/)[1]));
await sqlRun("UPDATE leads SET routed=1,routed_business_slug='different'");
assert.deepEqual(await inboxForOwner(owner),[]);
assert.equal((await inboxForOwner({...owner,main_slug:'different'})).length,1);
