import test from "node:test";
import assert from "node:assert/strict";
import { candidates, makeSnapshot, renderPreview, eligible, newToken, digest, tokenPattern, centralDay, privateHeaders } from "../lib/website-studio/core.mjs";
const c = (id, city="Pensacola", extra={})=>({id,name:"Test "+id,places:[{city,state:"FL",category:"Roofing"}],score:50,auto:["No website listed"],...extra});
test("rank local opportunities, exclude opt-outs and duplicates, search other businesses",()=>{
 const contacts=[c("far","Tampa"),c("old","Pensacola",{score:15,auto:[],issues:["Outdated design"]}),c("blocked","Pensacola",{block:"opt out"}),c("done"),c("clean","Pensacola",{auto:[]}),c("near","Pace")];
 assert.deepEqual(candidates(contacts,new Set(["done"]),"",true).map(x=>x.id),["old","near","far"]);
 assert.deepEqual(candidates(contacts,new Set(),"clean").map(x=>x.id),["clean"]);
 assert.equal(eligible(c("x","Pace",{permissionWithdrawn:true})),false);
});
test("private snapshot has no CRM contact details, markup is escaped and no customer forms or trackers",()=>{
 const snapshot=makeSnapshot(c("id","Pensacola",{name:'<script>alert("x")</script>',email:"private@example.test",phone:"5551234",notes:"secret",website:"https://example.test"}));
 const h=renderPreview(snapshot);
 assert(!h.includes("<script>"));
 assert(h.includes("&lt;script&gt;"));
 assert(!h.includes("private@example.test")&&!h.includes("5551234")&&!h.includes("secret"));
 assert(!h.includes("<form")&&!h.includes("<img")&&!h.includes("https://"));
 assert(h.includes("Unofficial concept")&&h.includes("demo only"));
 assert.match(privateHeaders["X-Robots-Tag"],/noindex/);
 assert.match(privateHeaders["Cache-Control"],/no-store/);
 assert.match(privateHeaders["Content-Security-Policy"],/form-action 'none'/);
});
test("opaque 256-bit tokens, distinct hashes, local scheduling across DST and Sunday",()=>{
 const a=newToken(), b=newToken();
 assert(tokenPattern.test(a)&&tokenPattern.test(b)&&a!==b&&digest(a)!==a);
 assert.equal(centralDay(Date.parse("2026-12-23T14:00:00Z")).allowed,true);
 assert.equal(centralDay(Date.parse("2026-07-08T13:00:00Z")).allowed,true);
 assert.equal(centralDay(Date.parse("2026-12-27T14:00:00Z")).allowed,false);
 assert.equal(centralDay(Date.parse("2026-12-23T13:00:00Z")).allowed,false);
});

test("service cards use plain integers without leading zeros",()=>{
 const snapshot=makeSnapshot(c("id","Pensacola"));
 const html=renderPreview({...snapshot,categories:["Roofing","Repairs","Inspections"]});
 assert.deepEqual([...html.matchAll(/<span class="number">(\d+)<\/span>/g)].map(m=>m[1]),["1","2","3"]);
});
