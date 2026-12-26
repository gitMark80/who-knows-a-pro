import test from "node:test";
import assert from "node:assert/strict";
import { heroPrompt, heroMarkup, validHero, imagePeriod, requestHero, imageModel, ImageFailure } from "../lib/website-studio/images.mjs";
import { recommendedFamily, chooseDesign, designOptions, variationCount, designInfo } from "../lib/website-studio/designs.mjs";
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

test("six families choose appropriate trade layouts and use deterministic variations",()=>{
 const trades=[["Roofing","industrial"],["HVAC","professional"],["Kitchen & bath remodeling","elegant"],["Landscaping","organic"],["Fence builders","minimal"],["Pool installation","premium"]];
 const renders=new Set();
 for(const [category,family] of trades){
   assert.equal(recommendedFamily(category),family);
   const contact=c("test-"+family,"Pensacola",{places:[{city:"Pensacola",state:"FL",category}]});
   const snapshot=makeSnapshot(contact);
   assert.equal(snapshot.version,2);
   assert.equal(snapshot.design.family,family);
   assert.deepEqual(makeSnapshot(contact),snapshot);
   assert.equal(designInfo(snapshot).designFamily,family);
   const h=renderPreview(snapshot);
   assert(h.includes('<body class="'+family));
   assert(h.includes("<svg")&&h.includes("Original illustration")&&h.includes("Unofficial concept"));
   assert(!h.includes("<script")&&!h.includes("<form")&&!h.includes("https://"));
   assert.deepEqual([...h.matchAll(/<span class="number">(\d+)<\/span>/g)].map(m=>m[1]),["1","2","3"]);
   renders.add(h);
   const versions=new Set();
   for(let v=0;v<variationCount;v++)versions.add(renderPreview({...snapshot,design:{family,variant:v}}));
   assert.equal(versions.size,variationCount);
   const next=chooseDesign(snapshot,contact.id,"auto",true);
   assert.equal(next.family,family);
   assert.equal(next.variant,(snapshot.design.variant+1)%variationCount);
 }
 assert.equal(renders.size,6);
 assert.equal(designOptions.length,6);
 assert.throws(()=>chooseDesign({category:"Roofing"},"x","__proto__"));
 assert.equal(recommendedFamily("Screen enclosures & pool cages"),"premium");
 assert.equal(recommendedFamily("Hurricane shutters & impact windows"),"industrial");
});
test("legacy drafts retain their original renderer and can be upgraded",()=>{
 const legacy={version:1,name:"Example Co",city:"Pensacola",state:"FL",category:"Roofing",categories:["Roofing","Repairs","Inspections"],theme:0};
 assert.equal(designInfo(legacy).designLabel,"Original design");
 const h=renderPreview(legacy);
 assert(h.includes("A fresh online presence for"));
 assert.deepEqual([...h.matchAll(/<span class="number">(\d+)<\/span>/g)].map(m=>m[1]),["1","2","3"]);
 assert.equal(chooseDesign(legacy,"example").family,"industrial");
});
test("malicious fields never become executable in any modern design",()=>{
 const snapshot={version:2,name:'<script>alert("name")</script>',city:'<img src=x onerror=x>',state:"FL",category:'<script>bad()</script>',categories:['<svg onload="alert(1)">']};
 for(const {id:family} of designOptions){
  const h=renderPreview({...snapshot,design:{family,variant:0}});
  assert(!h.includes("<script")&&!h.includes("<img")&&!h.includes('<svg onload'));
  assert(h.includes("&lt;script&gt;")&&h.includes("&lt;svg onload="));
 }
});

test("OpenAI image request is single, bounded, private and uses the configured project key",async()=>{
 const s=makeSnapshot(c("id","Pensacola",{name:"PRIVATE COMPANY",email:"private@example.invalid"}));
 const fake=Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(64),Buffer.from([255,217])]).toString("base64");
 assert(validHero(fake));
 assert(!validHero("javascript:alert(1)"));
 assert(!validHero(Buffer.from("<svg onload=x>").toString("base64")));
 assert(!heroPrompt(s).includes("PRIVATE COMPANY"));
 assert(!heroPrompt(s).includes("private@example.invalid"));
 const got=await requestHero(s,"test-key",async(url,opts)=>{
  assert.equal(url,"https://api.openai.com/v1/images/generations");
  assert.equal(opts.headers.Authorization,"Bearer test-key");
  assert.equal(opts.redirect,"error");
  const b=JSON.parse(opts.body);
  assert.equal(b.model,imageModel);assert.equal(b.n,1);assert.equal(b.output_format,"jpeg");assert.equal(b.quality,"medium");
  return Response.json({data:[{b64_json:fake}],usage:{input_tokens:30,output_tokens:100}});
 });
 assert.equal(got.b64,fake);assert.equal(got.outputTokens,100);
 const h=renderPreview(s,fake);
 assert(h.includes("data:image/jpeg;base64,")&&h.includes("AI-generated concept image"));
 assert(!h.includes("https://")&&!h.includes("<script"));
 assert.equal(heroMarkup("bad"),"");
 await assert.rejects(requestHero(s,"test",async()=>new Response("",{status:429})),ImageFailure);
 await assert.rejects(requestHero(s,"test",async()=>{throw Error("secret");}),e=>e.uncertain&&!e.message.includes("secret"));
 assert.equal(imagePeriod(Date.parse("2026-12-23T14:00:00Z")).automatic,true);
 assert.equal(imagePeriod(Date.parse("2026-12-27T14:00:00Z")).automatic,false);
});
