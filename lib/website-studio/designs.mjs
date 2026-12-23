import { createHash } from "node:crypto";
import { heroMarkup } from "./images.mjs";

// Self-contained original visual systems. Colors and markup are trusted constants;
// directory fields are escaped as text. No external assets, scripts, or AI calls.
const families = {
  industrial: {
    label:"Bold & industrial", match:/roof|concrete|construction|general contractor|gutters|shutters|insulation|garage door|auto body|junk removal/i,
    palettes:[["#172d3a","#f6b844","#eef1ef"],["#292b2d","#ff9c61","#f5f1ed"],["#263b32","#d2e49b","#f1f3eb"]],
    headings:["Built around your next project.","Make the next project count."],
    intro:"A project-focused presentation with a clear service overview and a straightforward path to an estimate.",
    about:"The people behind the work", services:"Explore the work", contact:"Plan your project",
    fonts:["Arial,Helvetica,sans-serif","system-ui,-apple-system,sans-serif"],
    nav:["Services","Our approach","Project inquiry"],
  },
  professional: {
    label:"Clean & professional", match:/hvac|plumb|electric|appliance|pest|cleaning|mechanic|generator|inspection|septic|water damage|locksmith|movers|towing/i,
    palettes:[["#18344d","#a8deec","#eff6f8"],["#233d54","#f3c783","#f5f7f9"],["#263e3e","#a8e0cb","#edf5f2"]],
    headings:["Make home service simpler.","The right service starts here."],
    intro:"An easy-to-navigate service website concept for customers who need to find information and know what to do next.",
    about:"Get to know the team", services:"Find the right service", contact:"How can we help?",
    fonts:["system-ui,-apple-system,sans-serif","Arial,Helvetica,sans-serif"],
    nav:["Find services","About the team","Contact"],
  },
  elegant: {
    label:"Upscale & elegant", match:/custom home|remodel|kitchen|bath|interior|cabinet|architect/i,
    palettes:[["#38332e","#e6c8a3","#f9f6ef"],["#333a34","#c9d9b1","#f6f5ed"],["#392e35","#edc4bc","#faf4f2"]],
    headings:["A space worth imagining.","Thoughtfully designed for what comes next."],
    intro:"An editorial website concept with room for approved project photography, design details, and a personal introduction.",
    about:"A more personal approach", services:"Consider the possibilities", contact:"Start a conversation",
    fonts:["Georgia,'Times New Roman',serif","'Palatino Linotype',Georgia,serif"],
    nav:["Possibilities","Our story","Consultation"],
  },
  organic: {
    label:"Natural & organic", match:/landscap|lawn|tree|irrigation|sprinkler|garden/i,
    palettes:[["#244635","#cde5a9","#f4f3e6"],["#42452b","#e1d39b","#f6f2e8"],["#25433e","#abdcd0","#eff6ef"]],
    headings:["Make room for something greener.","A fresh perspective on outdoor living."],
    intro:"A welcoming, nature-inspired website concept with room for your approved outdoor projects and seasonal service information.",
    about:"Rooted in the local community", services:"Explore the outdoors", contact:"Let's talk about your space",
    fonts:["Georgia,'Times New Roman',serif","system-ui,-apple-system,sans-serif"],
    nav:["Outdoor services","About","Get in touch"],
  },
  minimal: {
    label:"Modern & minimal", match:/paint|floor|fence|handyman|pressure washing|window tint|detailing|card store/i,
    palettes:[["#242b2d","#d7e8e9","#f6f6f3"],["#313650","#dfc7f3","#f7f4fa"],["#39332c","#eccc99","#faf6ef"]],
    headings:["A cleaner approach to your next project.","Simple details. A clearer direction."],
    intro:"A streamlined website concept that puts your business, service categories and approved finished work front and center.",
    about:"Meet the business", services:"What to explore", contact:"Make the next move",
    fonts:["Arial,Helvetica,sans-serif","system-ui,-apple-system,sans-serif"],
    nav:["Services","About","Inquiries"],
  },
  premium: {
    label:"Premium & visual", match:/pool|patio|outdoor kitchen|marine|deck|pergola|screen enclosure/i,
    palettes:[["#173e47","#bde4db","#f2f8f4"],["#253f55","#f1cf9e","#f4f6f6"],["#2e4547","#c3d9f2","#f4f8fa"]],
    headings:["Picture the possibilities.","Your next favorite space starts with an idea."],
    intro:"A visual-first website concept designed around approved project photography, service options and consultation details.",
    about:"A closer look at the business", services:"Discover the possibilities", contact:"Bring your idea to life",
    fonts:["Georgia,'Times New Roman',serif","system-ui,-apple-system,sans-serif"],
    nav:["Explore","Our story","Plan a project"],
  },
};
export const designOptions = Object.entries(families).map(([id,{label}])=>({id,label}));
export const variationCount = 24;
export function recommendedFamily(category) {
  // Specific categories take precedence over broad construction terms.
  for (const id of ["premium","elegant","organic","minimal","professional","industrial"])
    if (families[id].match.test(String(category || ""))) return id;
  return "professional";
}
export function chooseDesign(snapshot, seed, family="auto", next=false) {
  if (family !== "auto" && !Object.hasOwn(families,family)) throw new RangeError("Choose one of the six design styles.");
  const saved = validDesign(snapshot.design) ? snapshot.design : null;
  const selected = next && saved ? saved.family : family === "auto" ? recommendedFamily(snapshot.category) : family;
  const hash = createHash("sha256").update(String(seed)+"|"+selected).digest("hex");
  const initial = parseInt(hash.slice(0,8),16)%variationCount;
  return {family:selected,variant:next && saved ? (saved.variant+1)%variationCount : saved?.family===selected ? saved.variant : initial};
}
export function validDesign(d) {
  return Boolean(d && typeof d.family==="string" && Object.hasOwn(families,d.family) && Number.isInteger(d.variant) && d.variant>=0 && d.variant<variationCount);
}
export function designInfo(s) {
  const d=s.version===2&&validDesign(s.design)?s.design:null;
  return {designFamily:d?.family||"",designLabel:d?families[d.family].label:"Original design",designVariant:d?d.variant+1:null,recommended:recommendedFamily(s.category)};
}
const html = (v) => String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[x]);
const suggestions = [
  [/roof/i,["Roof assessments","Roof repairs","Roof replacement"]],
  [/hvac/i,["Heating","Cooling","System maintenance"]],
  [/plumb/i,["Plumbing repairs","Fixtures","Drain service"]],
  [/electric/i,["Electrical projects","Lighting","Electrical repairs"]],
  [/landscap/i,["Landscape planning","Planting","Outdoor improvements"]],
  [/lawn/i,["Lawn maintenance","Seasonal care","Yard improvements"]],
  [/tree/i,["Tree care","Pruning","Tree removal"]],
  [/irrigation|sprinkler/i,["Irrigation planning","Sprinkler repairs","System maintenance"]],
  [/fence/i,["Fence installation","Fence repairs","Material options"]],
  [/paint/i,["Interior painting","Exterior painting","Surface preparation"]],
  [/floor/i,["Flooring options","Installation","Project planning"]],
  [/pool installation/i,["Pool design","Installation planning","Outdoor features"]],
  [/pool service/i,["Pool maintenance","Water care","Equipment service"]],
  [/screen enclosure|pool cage/i,["Enclosure options","Screen repairs","Project planning"]],
  [/remodel|kitchen|bath/i,["Design planning","Material selections","Renovation projects"]],
  [/concrete/i,["Driveways","Patios","Concrete projects"]],
  [/garage door/i,["Garage door options","Repairs","Maintenance"]],
  [/cleaning/i,["Cleaning options","Routine care","Special projects"]],
  [/pest/i,["Pest assessments","Treatment options","Prevention"]],
  [/auto mechanics|auto body|detailing/i,["Service options","Vehicle care","Project estimates"]],
  [/marine/i,["Marine service options","Maintenance","Project planning"]],
];
function serviceCards(s) {
  const cats=Array.isArray(s.categories)&&s.categories.length?s.categories:[s.category];
  const ideas=cats.length===1?suggestions.find(([pattern])=>pattern.test(s.category))?.[1]:null;
  const entries=ideas||cats;
  return {example:!!ideas,markup:entries.map((name,i)=>
    '<article><span class="number">'+(i+1)+'</span><div><h3>'+html(name)+'</h3><p>'+ (ideas?"Illustrative service idea — confirm availability.":"Directory category — add approved details before launch.")+'</p></div></article>').join("")};
}
// Original vector motifs, not photographs of the prospect or its work.
const art = {
  industrial:'<path d="M65 218 230 80 400 218" fill="none" stroke-width="20"/><path d="M106 210v126h245V210M145 187l85-70 91 76M155 265h150M155 296h150" fill="none" stroke-width="7"/><path d="M35 350h400" stroke-width="3" opacity=".5"/>',
  professional:'<rect x="103" y="73" width="260" height="250" rx="24" fill="none" stroke-width="7"/><circle cx="233" cy="168" r="66" fill="none" stroke-width="7"/><path d="M233 112v56l47 25M156 273h154M177 299h112" fill="none" stroke-width="8"/><circle cx="233" cy="168" r="9" stroke="none"/>',
  elegant:'<path d="M90 330V166a140 140 0 0 1 280 0v164M130 330V172a100 100 0 0 1 200 0v158" fill="none" stroke-width="5"/><path d="M230 72v258M130 212h200M45 332h370" fill="none" stroke-width="4"/><path d="M192 330v-68h76v68" fill="none" stroke-width="5"/>',
  organic:'<path d="M237 343V120M237 245c-103-8-146-78-152-129 89-7 147 35 152 129ZM237 197c86-7 130-61 143-124-86 0-131 47-143 124ZM237 302c90-3 130-39 158-95-85-18-148 37-158 95Z" fill="none" stroke-width="7"/><path d="M90 345q140-33 290 0" fill="none" stroke-width="4"/>',
  minimal:'<path d="M72 282 234 120l160 162M98 307 234 171l135 136M124 332 234 222l110 110" fill="none" stroke-width="16" stroke-linecap="square"/><rect x="75" y="53" width="307" height="307" rx="8" fill="none" stroke-width="2" opacity=".6"/>',
  premium:'<circle cx="338" cy="115" r="43" fill="none" stroke-width="5"/><path d="M45 262q61-68 123 0t123 0 123 0M45 304q61-68 123 0t123 0 123 0M45 346q61-68 123 0t123 0 123 0" fill="none" stroke-width="8"/><path d="M79 220h303M127 220V117l98-67 100 67v103" fill="none" stroke-width="5"/>',
};
function illustration(family, caption, extra="") {
  return '<figure class="art '+extra+'"><svg aria-hidden="true" viewBox="0 0 460 400" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+art[family]+'</svg><figcaption>'+html(caption)+'</figcaption></figure>';
}
const baseCss=[
  '*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,-apple-system,sans-serif;overflow-wrap:anywhere}a{color:inherit}a:focus-visible,button:focus-visible{outline:3px solid currentColor;outline-offset:5px}.wrap{width:min(1180px,100%);margin:0 auto;padding:0 32px}h1,h2,h3,p,figure{margin:0}h1,h2{font-family:var(--heading);line-height:1.06;letter-spacing:-.045em}h1{font-size:clamp(2.65rem,6vw,5.65rem);margin:16px 0 22px}h2{font-size:clamp(2rem,4vw,3.5rem);margin:8px 0 18px}h3{font-size:1.3rem;line-height:1.2;margin:0 0 7px}p{max-width:65ch}.kicker{font-size:.72rem;text-transform:uppercase;letter-spacing:.15em;font-weight:800}.lede{font-size:1.08rem;margin:0 0 24px}.proposal{background:#15222b;color:#fff;font-size:13px;padding:13px 0}.proposal .wrap,.site-header .wrap{display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap}.proposal strong{display:block;text-transform:uppercase;font-size:11px;letter-spacing:.09em;color:#f7d5a4}.proposal a{padding:7px 12px;border:1px solid #fff9;border-radius:5px;text-decoration:none;font-weight:700}.site-header{padding:24px 0;background:var(--paper);border-bottom:1px solid #18272b20}.brand{font-size:1.25rem;font-weight:850;max-width:50%;line-height:1.2;letter-spacing:-.035em}.brand small{display:block;font-size:11px;font-weight:650;letter-spacing:.06em;margin-top:5px;text-transform:uppercase}.site-header nav{display:flex;flex-wrap:wrap;gap:20px;font-size:14px;font-weight:700}.site-header nav a{text-decoration:none}.section{padding:70px 0}.btn{display:inline-block;text-decoration:none;background:var(--accent);color:var(--ink);padding:14px 21px;font:700 .94rem/1.3 system-ui,sans-serif;border:0;border-radius:var(--radius,7px)}button.btn:disabled{opacity:.82;cursor:not-allowed}.hero{overflow:hidden}.hero .wrap{padding-top:64px;padding-bottom:64px}.split,.about-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:48px;align-items:center}.split>*{min-width:0}.art{position:relative;display:grid;place-items:center;min-height:280px;padding:26px;background:var(--accent);color:var(--ink);border-radius:var(--radius,7px);overflow:hidden}.art svg{width:100%;max-height:360px;max-width:460px;opacity:.87}.art figcaption{align-self:end;font-size:10px;letter-spacing:.12em;text-transform:uppercase;padding-top:12px;text-align:center;font-weight:750}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:15px;margin-top:24px}.cards article{display:flex;gap:16px;align-items:flex-start;min-width:0;background:#fff;border:1px solid #19252b16;border-radius:var(--radius,7px);padding:24px}.cards article p{font-size:.88rem;opacity:.8}.number{font-size:1rem;font-weight:850;line-height:1.25;flex-shrink:0}.small-note{font-size:.83rem;margin-top:15px;opacity:.78}.about{background:#fff}.about .lede{margin:0}.contact .wrap{display:grid;grid-template-columns:1fr auto;align-items:center;gap:24px}.contact p{margin-bottom:10px}.foot{padding:30px 0;border-top:1px solid #18272b25;font-size:13px}.foot .wrap{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}.foot a{font-weight:700}.flip .split>.art{order:-1}.mirror .art svg{transform:scaleX(-1)}',
  '.industrial{--radius:2px}.industrial .hero,.industrial .contact{background:var(--ink);color:var(--paper)}.industrial .hero h1{text-transform:uppercase;font-weight:900;font-size:clamp(2.5rem,5.8vw,5rem)}.industrial .hero .kicker,.industrial .contact .kicker{color:var(--accent)}.industrial .art{min-height:360px}.industrial .cards article{border-top:5px solid var(--ink);flex-direction:column}.industrial .number{font-size:2.5rem;letter-spacing:-.07em}.industrial .about-grid{grid-template-columns:.9fr 1.1fr}',
  '.professional{--radius:14px}.professional .hero{background:#fff}.professional .hero h1{font-weight:850}.professional .art{min-height:330px}.professional .quick-nav{padding:18px 0;background:var(--ink);color:var(--paper)}.quick-nav .wrap{display:flex;align-items:center;gap:16px;justify-content:space-between;flex-wrap:wrap}.quick-nav a{font-weight:700}.professional .cards article{align-items:center}.professional .number{display:grid;place-items:center;min-width:38px;height:38px;background:var(--accent);border-radius:50%}.professional .contact{background:var(--accent)}.professional .contact .btn{background:var(--ink);color:var(--paper)}',
  '.elegant{--radius:0px}.elegant h1,.elegant h2{font-weight:400}.elegant .hero{text-align:center}.elegant .hero .lede{margin:0 auto 24px}.elegant .hero .wrap{padding-top:68px;padding-bottom:28px}.elegant .hero .art{margin-top:38px;min-height:220px;max-height:340px}.elegant .hero .art svg{max-height:245px}.elegant.flip .hero .art{margin-top:0;margin-bottom:35px}.elegant .cards{display:block;border-top:1px solid #19252b40}.elegant .cards article{background:transparent;border:0;border-bottom:1px solid #19252b40;display:grid;grid-template-columns:64px 1fr;padding:22px 4px}.elegant .cards h3{font:1.6rem/1.2 var(--heading)}.elegant .number{font-size:1.45rem;font-family:var(--heading);font-weight:400}.elegant .about{border-top:1px solid #19252b20}.elegant .contact{background:var(--ink);color:var(--paper)}',
  '.organic{--radius:24px}.organic .hero .art{border-radius:50% 50% 22px 22px;min-height:360px}.organic .hero .kicker{letter-spacing:.12em}.organic .btn{border-radius:999px}.organic .cards article{flex-direction:column;border-radius:22px;background:#fff}.organic .number{background:var(--accent);padding:10px 16px;border-radius:99px}.organic .about{background:var(--accent);border-radius:40px 40px 0 0}.organic .contact{background:var(--ink);color:var(--paper)}',
  '.minimal{--radius:0px}.minimal .site-header{background:#fff}.minimal .hero .wrap{padding-top:92px;padding-bottom:84px}.minimal .hero .art{min-height:300px;background:transparent;border:1px solid var(--ink);box-shadow:14px 14px 0 var(--accent)}.minimal h1{font-weight:650;font-size:clamp(2.5rem,5.5vw,5rem)}.minimal .cards{grid-template-columns:1fr;gap:0;border-top:1px solid var(--ink)}.minimal .cards article{background:transparent;border:0;border-bottom:1px solid #19252b35;padding:20px 0;display:grid;grid-template-columns:52px 1fr}.minimal .number{font-size:1.45rem}.minimal .contact{border-top:1px solid var(--ink);background:#fff}.minimal .about{border-top:1px solid #19252b20}',
  '.premium{--radius:12px}.premium .hero{background:var(--ink);color:var(--paper)}.premium .hero .kicker{color:var(--accent)}.premium .hero .wrap{padding-bottom:34px}.premium .hero h1{font-weight:500}.premium .mosaic{display:grid;grid-template-columns:1.25fr .75fr;gap:14px;margin-top:40px;align-items:stretch}.premium .mosaic>.art{min-height:295px;grid-row:span 2}.premium .mosaic .tile{background:var(--paper);color:var(--ink);border-radius:12px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;min-height:130px}.premium .mosaic .tile:last-child{background:var(--accent)}.premium.flip .mosaic{grid-template-columns:.75fr 1.25fr}.premium.flip .mosaic>.art{grid-column:2;grid-row:1/span 2}.premium .cards article{flex-direction:column;border-radius:12px;border-bottom:4px solid var(--accent)}.premium .number{font-size:1.6rem}.premium .about{background:var(--accent)}.premium .contact{background:#fff}',
  '@media(max-width:740px){.wrap{padding-left:20px;padding-right:20px}.brand{max-width:100%}.site-header nav{gap:12px}.section{padding:48px 0}.hero .wrap,.minimal .hero .wrap{padding-top:48px;padding-bottom:48px}.split,.about-grid,.industrial .about-grid,.contact .wrap{grid-template-columns:1fr;gap:24px}.flip .split>.art{order:0}.art,.industrial .art,.professional .art,.organic .hero .art,.minimal .hero .art{min-height:180px}.art svg{max-height:230px}.premium .mosaic,.premium.flip .mosaic{grid-template-columns:1fr;gap:10px}.premium .mosaic>.art,.premium.flip .mosaic>.art{grid-row:auto;grid-column:auto;min-height:200px}.elegant .hero .art{max-height:none}.proposal .wrap{gap:8px}.contact .wrap>div:last-child{justify-self:start}.foot .wrap{gap:10px}.minimal .hero .art{box-shadow:7px 7px 0 var(--accent)}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}',
  '.art.ai-hero{padding:0;display:flex;flex-direction:column;align-items:stretch;justify-content:center;max-height:none}.art.ai-hero img{display:block;width:100%;height:auto;min-height:200px;aspect-ratio:3/2;object-fit:cover}.art.ai-hero figcaption{padding:9px 12px;align-self:stretch;background:var(--accent);color:var(--ink);font-size:10px;letter-spacing:.07em;text-align:center}.elegant .hero .art.ai-hero{max-height:none}.elegant .hero .art.ai-hero img{max-height:370px}.organic .hero .art.ai-hero{border-radius:24px}.minimal .hero .art.ai-hero{box-shadow:8px 8px 0 var(--accent)}@media(max-width:740px){.art.ai-hero img{min-height:0;max-height:280px}}',
].join("\n");
export function renderModern(s,heroImage="") {
  const {family,variant}=s.design;
  const f=families[family], [ink,accent,paper]=f.palettes[variant%3];
  const flip=Math.floor(variant/3)%2===1, font=f.fonts[Math.floor(variant/6)%2], mirror=variant>=12;
  const name=html(s.name), category=html(s.category), city=html(s.city), state=html(s.state);
  const place=city+", "+state;
  const email=html("mailto:hello@whoknowsapro.com?subject="+encodeURIComponent(("Website preview for "+s.name).toWellFormed()));
  const cls=family+(flip?" flip":"")+(mirror?" mirror":"");
  const service=serviceCards(s);
  const intro='<div class="hero-copy"><span class="kicker">'+category+' · '+place+'</span><h1>'+f.headings[flip?1:0]+'</h1><p class="lede">'+f.intro+'</p><a class="btn" href="#services">Explore '+category+'</a></div>';
  const picture=heroMarkup(heroImage)||illustration(family,"Original illustration · approved photography to be added");
  let heroBody;
  if(family==="elegant"){
    heroBody=flip?picture+intro:intro+picture;
  }else if(family==="premium"){
    heroBody=intro+'<div class="mosaic">'+picture+'<div class="tile"><span class="kicker">Project showcase concept</span><h3>Imagine a finished-project gallery</h3></div><div class="tile"><span class="kicker">Local business</span><h3>'+place+'</h3></div></div>';
  }else{
    heroBody='<div class="split">'+intro+picture+'</div>';
  }
  const hero='<section class="hero"><div class="wrap">'+heroBody+'</div></section>';
  const quick=family==="professional"?'<div class="quick-nav"><div class="wrap"><strong>'+name+' · '+place+'</strong><a href="#contact">See the contact concept</a></div></div>':"";
  const services='<section id="services" class="section"><div class="wrap"><span class="kicker">Service concept</span><h2>'+f.services+'</h2><p>'+ (service.example?"Illustrative service ideas for this trade. Confirm which services the business actually offers before launch.":"A proposed presentation of the business’s directory categories. Confirm details before launch.")+'</p><div class="cards">'+service.markup+'</div></div></section>';
  const story='<section id="about" class="section about"><div class="wrap about-grid"><div><span class="kicker">About '+name+'</span><h2>'+f.about+'</h2></div><div><p class="lede">Introduce '+name+' to customers in '+place+'. This section can feature the business’s approved story, team, service area and real project highlights.</p><p class="small-note">No licenses, years of experience, guarantees or customer reviews have been assumed.</p></div></div></section>';
  const contact='<section id="contact" class="section contact"><div class="wrap"><div><span class="kicker">Contact concept</span><h2>'+f.contact+'</h2><p>Verified business contact information and a quote request form can be added with the owner’s approval.</p><p class="small-note">Customer contact and payment features are inactive.</p></div><div><button type="button" disabled class="btn">Request a quote — demo only</button></div></div></section>';
  const order=(family==="elegant"||family==="organic"||family==="premium")&&flip?[story,services]:[services,story];
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><title>Unofficial website concept — '+name+'</title><style>:root{--ink:'+ink+';--accent:'+accent+';--paper:'+paper+';--heading:'+font+'}'+baseCss+'</style></head><body class="'+cls+'"><div class="proposal"><div class="wrap"><div><strong>WhoKnowsAPro.com · Private design proposal</strong>Unofficial concept; not commissioned or operated by '+name+'.</div><a href="'+email+'">Discuss this design</a></div></div><header class="site-header"><div class="wrap"><div class="brand">'+name+'<small>'+place+'</small></div><nav aria-label="Concept navigation"><a href="#services">'+f.nav[0]+'</a><a href="#about">'+f.nav[1]+'</a><a href="#contact">'+f.nav[2]+'</a></nav></div></header><main>'+hero+quick+order.join("")+contact+'</main><footer class="foot"><div class="wrap"><div>Private, unofficial design proposal by WhoKnowsAPro.com.<br>Not the official business website. No customer inquiries or payments are accepted.</div><a href="'+email+'">Contact Mark about this proposal</a></div></footer></body></html>';
}
