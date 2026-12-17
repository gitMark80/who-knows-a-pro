import { test } from "node:test";
import assert from "node:assert/strict";
import { site, publicV4, inspectSite, inspectPages, policy } from "../lib/outreach/site-check.mjs";
import { prospects, checkSites, reviewedContacts } from "../lib/outreach/prospects.mjs";
import { day, firstMarket, reason, audience } from "../lib/outreach/model.mjs";

const base = {
  name: "Example Roofing", id: "roofer", website: "https://www.roofer.com/",
  profile: "https://whoknowsapro.com/business/roofer", tier: "free", stage: 0, claimed: false,
  email: "", revision: "saved", places: [
    { city: "Pensacola", state: "FL", category: "Roofing", slug: "roofer-fl" },
    { city: "Pace", state: "FL", category: "Roofing", slug: "roofer-pace" },
  ],
};
const source = base.website + "contact";
const email = "office@roofer.com";
const time = Date.now() - 100;
const fixture = (...contacts) => ({
  contacts, groups: new Map(contacts.map((c) => [c.id,c])),
  blocked: [], overlay: new Map(), contacted: new Set(),
});
const check = async (d) => (await checkSites(prospects(d, firstMarket, [], []).pending,
  async () => ({ email, source }))).map((r) => ({ ...r, at: time }));
test("website checks use only public hosts and respect restrictions", async () => {
  for (const addr of ["localhost","192.168.1.1","[::1]","0x7f000001","foo.internal","admin@roofer.com","roofer.com:8000"])
    assert.equal(site("https://" + addr), "");
  for (const ip of ["127.0.0.1","0.0.0.0","100.64.1.2","169.254.169.254","10.1.2.3","192.168.0.1","172.31.0.3","::ffff:10.0.0.1","198.18.1.2"])
    assert.equal(publicV4(ip), false);
  assert(publicV4("8.8.8.8"));
  assert(!policy("User-agent: *\nDisallow: /cont*").allows("/contact"));
  assert(!policy("User-agent: *\nCrawl-delay: 30").allows("/"));
  const seen = [];
  const result = await inspectSite(base, async (url) => {
    seen.push(url.pathname);
    if (url.pathname === "/robots.txt") return { status: 404 };
    if (url.pathname === "/") return { status: 302, location: "https://outside.com/" };
    assert.fail("left website");
  }, async () => {});
  assert(result.issue);
  assert.deepEqual(seen, ["/robots.txt","/"]);
});
test("public email discovery, identity and address conflicts", async () => {
  const html = "Example Roofing LLC, Pensacola, FL 32501";
  const page = (more) => inspectPages(base, [{ url: source, html: html + more }]);
  assert(page("").issue);
  assert(page(" office@other.com").issue);
  assert(page(" noreply@roofer.com").issue);
  assert(page(" no solicitations " + email).issue);
  assert(page(' <a href="mailto:offices@roofer.com">' + email + '</a>').issue);
  assert(inspectPages(base, [{url:source, html:"Different Name in Florida " + email}]).issue);
  assert(inspectPages({ ...base, email: "another@roofer.com" }, [{url:source,html:html+" "+email}]).issue);
  const result = await inspectSite(base, async (url) => {
    if (url.pathname === "/robots.txt") return { status: 200, body: "User-agent: *\nAllow: /" };
    return { status: 200, type: "text/html", body: url.pathname === "/"
      ? html + '<a href="/contact">Contact</a>' : '<a href="mailto:Office@roofer.com">Office</a>' };
  }, async () => {});
  assert.deepEqual(result, {email, source});
});
test("checks never opt in a recipient, invent a review or expand the audience", async () => {
  const d = fixture(base);
  const history = await check(d);
  const {ready} = prospects(d,firstMarket,history,[]);
  assert.equal(ready.length,1);
  assert.equal(reason(base,"prospecting"),"Unverified");
  assert(ready[0].basis.includes(source));
  assert.throws(() => reviewedContacts(d, ready, ["roofer","roofer"],time));
  assert.throws(() => reviewedContacts(d, ready, ["unknown"],time));
  const [{c}] = reviewedContacts(d,ready,["roofer"],time);
  assert.equal(reason(c, "prospecting"), "");
  assert(reason(c, "membership"));
  assert.equal(c.b2b.expires,time+30*day);
  const other = {...c, id:"other",email:"owner@other.com",b2b:{...c.b2b,address:"owner@other.com"}};
  assert.deepEqual(audience([c,other],{...firstMarket, ids:["roofer"]}).list.map((r)=>r.id),["roofer"]);
  assert.equal(prospects(d,firstMarket,history,[],time+15*day).ready.length,0);
  assert.equal(prospects(d,firstMarket,history,[{email}]).ready.length,0);
  d.contacted.add(email);
  assert.equal(prospects(d,firstMarket,history,[]).ready.length,0);
  d.contacted.clear();
  d.blocked.push({email});
  assert.equal(prospects(d,firstMarket,history,[]).ready.length,0);
});
test("no batch pass for changed, claimed, suppressed, duplicate or prior contacts", async () => {
  const history = await check(fixture(base));
  for (const change of [{claimed:true},{last:time},{paid:true},{block:"unsubscribe"},
    {responded:true},{consent:["updates"]},{tier:"enhanced"},{contactedAddress:true},
    {stage:8},{permissionWithdrawn:true},{trial:time},{stage:2}]) {
    const x = prospects(fixture({...base,...change}),firstMarket,history,[]);
    assert.equal(x.ready.length+x.pending.length,0);
  }
  for (const other of [{ ...base,id:"copy" },{ ...base, id:"copy", website:"https://different.com",email }])
    assert.equal(prospects(fixture(base,other),firstMarket,history,[]).ready.length,0);
  assert.equal(prospects(fixture({...base,revision:"new"}),firstMarket,history,[]).ready.length,0);
  const result = await checkSites(Array.from({length:15},(_,i)=>({c:{...base,id:String(i)},key:"key"})),
    async () => ({ issue: "Hold" }));
  assert.equal(result.length,10);
});
