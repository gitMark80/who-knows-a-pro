import { createHash, randomBytes } from "node:crypto";
import { focusCities } from "../outreach/model.mjs";
import { chooseDesign, validDesign, renderModern, recommendedFamily } from "./designs.mjs";

export const maxBatch = 10;
export const lifetime = 30 * 86400000;
export const tokenPattern = /^[a-f0-9]{64}$/;
export const newToken = () => randomBytes(32).toString("hex");
export const digest = (value) => createHash("sha256").update(value).digest("hex");
const clean = (value, max = 160) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
export const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]);
export function eligible(c) {
  return Boolean(c?.id && c.name && c.places?.length && !c.block && c.stage !== 8 && !c.permissionWithdrawn);
}
export function hasOpportunity(c) {
  return eligible(c) && (c.auto?.some((x) => x === "No website listed" || x === "Social only") || c.issues?.some((x) => ["Broken website","Outdated design","Poor mobile usability","No quote request","Missing contact information"].includes(x)));
}
const locationRank = (p) => p.state === "FL" ? (focusCities.includes(p.city) ? focusCities.indexOf(p.city) : 100) : 200;
const place = (c) => [...c.places].sort((a,b) => locationRank(a)-locationRank(b) || a.city.localeCompare(b.city) || a.category.localeCompare(b.category))[0];
export function candidates(contacts, existing, search = "", automatic = false) {
  const q = clean(search).toLowerCase();
  return contacts.filter((c) => eligible(c) && !existing.has(c.id) &&
    (!automatic || (hasOpportunity(c) && c.places.some((p) => p.state === "FL"))) &&
    (q ? [c.name,c.id,...c.places.map((p) => p.city+" "+p.category)].some((s) => s.toLowerCase().includes(q)) : hasOpportunity(c)))
    .sort((a,b) => locationRank(place(a))-locationRank(place(b)) || b.score-a.score || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
export function makeSnapshot(c) {
  if (!eligible(c)) throw new RangeError("This business is not available for a proposal.");
  const p = place(c);
  const categories = [...new Set(c.places.filter((x) => x.city === p.city && x.state === p.state).map((x) => clean(x.category,80)))].filter(Boolean).slice(0,5);
  const snapshot = { version: 2, name: clean(c.name,120), city: clean(p.city,80), state: clean(p.state,20), category: clean(p.category,80), categories };
  return { ...snapshot, design: chooseDesign(snapshot,c.id) };
}
export function candidateSummary(c) {
  const p = place(c);
  return { id: c.id, name: c.name, city: p.city, state: p.state, category: p.category, score: c.score, recommended: recommendedFamily(p.category), flags: [...(c.auto || []),...(c.issues || [])], website: c.website || "" };
}
export const privateHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const palettes = [
  ["#122a35","#e5ad5c","#f4f5ef"],
  ["#203b30","#bce2a4","#f6f4eb"],
  ["#24304c","#edb7a5","#f5f3f7"],
];
export function renderPreview(s,hero="") {
  if (s.version === 2 && validDesign(s.design)) return renderModern(s,hero);
  // Existing links retain their original design until the operator changes it.
  const [ink,accent,paper] = palettes[s.theme] || palettes[0];
  const name=escape(s.name), city=escape(s.city), state=escape(s.state), category=escape(s.category);
  const cards = (s.categories?.length ? s.categories : [s.category]).map((x,i) =>
    '<article><span class="number">'+(i+1)+'</span><h3>'+escape(x)+'</h3><p>Proposed service section. Add your approved service descriptions, photos and details before launch.</p></article>').join("");
  const email = "mailto:hello@whoknowsapro.com?subject="+encodeURIComponent("Website preview for "+s.name);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><title>Unofficial website concept — '+name+'</title><style>'+
    '*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:'+ink+';background:'+paper+';line-height:1.55}a{color:inherit}button{font:inherit}.wrap{max-width:1180px;margin:auto;padding:0 28px}.proposal{background:#131c27;color:white;padding:14px 0;font-size:13px}.proposal .wrap{display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap}.proposal strong{display:block;letter-spacing:.08em;font-size:11px;text-transform:uppercase;color:#e6c38a}.proposal a{border:1px solid #fff;border-radius:8px;padding:8px 14px;text-decoration:none;font-weight:700;white-space:nowrap}header{background:white;padding:22px 0}header .wrap{display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap}.brand{font-weight:850;font-size:21px;line-height:1.2;letter-spacing:-.035em;overflow-wrap:anywhere}nav{display:flex;gap:22px;font-size:14px;font-weight:650}nav a{text-decoration:none}.hero{background:'+ink+';color:white;overflow:hidden}.hero .wrap{display:grid;grid-template-columns:1.2fr 1fr;min-height:480px;align-items:center;gap:40px;padding-top:70px;padding-bottom:70px}.eyebrow{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;color:'+accent+'}h1{font-size:clamp(2.5rem,5.4vw,5rem);line-height:1.01;margin:20px 0;letter-spacing:-.055em;overflow-wrap:anywhere}h2{font-size:clamp(2rem,3.5vw,3rem);line-height:1.1;letter-spacing:-.04em;margin:12px 0 24px}p{max-width:62ch}.hero p{color:#e6e9ed;font-size:18px}.btn{display:inline-block;padding:14px 20px;border:0;border-radius:6px;background:'+accent+';color:'+ink+';font-weight:800;text-decoration:none}.art{position:relative;height:310px;border:1px solid #ffffff42;border-radius:24px;overflow:hidden;background:linear-gradient(145deg,#ffffff12,#ffffff04)}.art:before,.art:after{content:"";position:absolute;border:1px solid '+accent+';width:70%;aspect-ratio:1;transform:rotate(42deg);right:-8%;top:4%;border-radius:30px}.art:after{right:14%;top:25%;opacity:.4}.art .caption{position:absolute;bottom:26px;left:26px;right:26px;font-size:12px;letter-spacing:.13em;text-transform:uppercase}.section{padding:74px 0}.section .eyebrow{color:'+ink+'}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.cards article{background:#fff;border:1px solid #00000012;border-radius:14px;padding:26px}.number{font-size:13px;font-weight:800;opacity:.6}.cards h3{font-size:24px;line-height:1.15;margin:16px 0 8px}.cards p{font-size:15px;opacity:.8}.about{background:white}.foot{padding:32px 0;font-size:13px;border-top:1px solid #00000017}.foot p{margin:4px 0}.notice{font-size:13px;opacity:.75;margin-top:12px}@media(max-width:700px){.wrap{padding-left:20px;padding-right:20px}.hero .wrap{grid-template-columns:1fr;min-height:auto;gap:24px;padding-top:48px;padding-bottom:42px}.art{height:180px}.section{padding:48px 0}nav{gap:12px;flex-wrap:wrap}.proposal .wrap{gap:8px}}'+
    '</style></head><body><div class="proposal"><div class="wrap"><div><strong>WhoKnowsAPro.com · Private design proposal</strong>Unofficial concept; not commissioned or operated by '+name+'.</div><a href="'+escape(email)+'">Discuss this design</a></div></div><header><div class="wrap"><span class="brand">'+name+'</span><nav aria-label="Concept navigation"><a href="#services">Services</a><a href="#about">About</a><a href="#contact">Contact</a></nav></div></header><main><section class="hero"><div class="wrap"><div><span class="eyebrow">'+category+' · '+city+', '+state+'</span><h1>A fresh online presence for '+name+'.</h1><p>A proposed website designed to help local customers learn about your business and find the services they need.</p><a class="btn" href="#services">Explore the design</a></div><div class="art" aria-hidden="true"><div class="caption">Design concept · Photography to be supplied</div></div></div></section><section class="section" id="services"><div class="wrap"><span class="eyebrow">What we could showcase</span><h2>Make your services easy to find.</h2><div class="cards">'+cards+'</div></div></section><section class="section about" id="about"><div class="wrap"><span class="eyebrow">Your story</span><h2>Introduce '+name+'.</h2><p>This proposed section would feature your approved business history, team, service area and customer testimonials. No credentials, guarantees or reviews have been assumed.</p></div></section><section class="section" id="contact"><div class="wrap"><span class="eyebrow">Contact concept</span><h2>Turn website visits into inquiries.</h2><p>Your verified phone number, business hours and quote form can be added after your approval.</p><button class="btn" type="button" disabled>Request a quote — demo only</button><p class="notice">Customer contact and payment features are inactive in this concept.</p></div></section></main><footer class="foot"><div class="wrap"><p>Private, unofficial design proposal by WhoKnowsAPro.com.</p><p>Not the official business website. No customer inquiries or payments are accepted.</p><a href="'+escape(email)+'">Contact Mark about this proposal</a></div></footer></body></html>';
}
export function centralDay(now = Date.now()) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23" });
  const p = Object.fromEntries(f.formatToParts(now).map(({type,value}) => [type,value]));
  return { date: [p.year,p.month,p.day].join("-"), allowed: p.weekday !== "Sun" && p.hour === "08" };
}
export function unavailable() {
  return new Response("Preview unavailable.", { status: 404, headers: privateHeaders });
}
