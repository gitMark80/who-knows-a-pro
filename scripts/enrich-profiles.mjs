// node --import tsx scripts/enrich-profiles.mjs > candidate.json
// Review the diff before replacing data/profile-evidence.json. Never writes owner data.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { directorySeed } from '../data/directory.ts';
import { inProfilePilot } from '../data/profile-pilot.ts';
import { inspectSite, site } from '../lib/outreach/site-check.mjs';

const clean = value => typeof value === 'string' && !/[<>]/.test(value)
  ? value.replace(/&amp;/gi,'&').replace(/&#0?39;/g,"'").replace(/\s+/g,' ').trim() : '';
const key = name => clean(name).toLowerCase().replace(/&/g,' and ').replace(/\b(llc|inc|corp|ltd)\b/g,'').replace(/[^a-z0-9]/g,'');
const array = v => Array.isArray(v) ? v : [v];

function postal(a) {
  if (!a || Array.isArray(a)) return '';
  const street = clean(a.streetAddress), city = clean(a.addressLocality);
  const region = clean(a.addressRegion), zip = clean(a.postalCode);
  if (!/^\d+\s+\S+/.test(street) || !city || /^(?:suite|ste|unit)\b/i.test(city) || !/^(fl|florida)$/i.test(region) || !/^\d{5}(-\d{4})?$/.test(zip)) return '';
  return street + ', ' + city + ', ' + region + ' ' + zip;
}

function area(values) {
  const names = array(values).map(v => clean(typeof v === 'string' ? v : v?.name));
  if (names.some(n => !n || n.length > 100 || /https?:|^#|^\d/i.test(n))) return '';
  const result = [...new Set(names)].join(', ');
  return result.length <= 320 ? result : '';
}

export function extract(b, pages) {
  const host = site(b.website);
  if (!host || !key(b.name) || pages.some(p => site(p.url)!==host || !p.url.startsWith('https://'))) return {};
  const visible = pages.map(p => p.html.replace(/<!--[\s\S]*?-->|<(script|style|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<[^>]*>/g,' ')).join(' ');
  const digits = visible.replace(/\D/g,'');
  const found = new Map();
  function add(field,value,url) {
    if (!value) return;
    const candidates = found.get(field) || new Map();
    const normalized = field==='phone' ? value.replace(/\D/g,'').replace(/^1/,'') : value.toLowerCase();
    if (field==='phone' && !digits.includes(normalized)) return;
    candidates.set(normalized,{value,url});
    found.set(field,candidates);
  }
  for (const {url,html} of pages) {
    const source = html.replace(/<!--[\s\S]*?-->/g,'');
    for (const m of source.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      let data;
      try { data=JSON.parse(m[1]); } catch { continue; }
      for (const entity of array(data).flatMap(d=>array(d?.['@graph'] ?? d))) {
        if (!entity || key(entity.name)!==key(b.name) || !array(entity['@type']).some(t =>
          /^(?:LocalBusiness|Organization|Corporation|HomeAndConstructionBusiness|HVACBusiness|Plumber|Electrician|RoofingContractor|GeneralContractor|ProfessionalService|Store|AutoRepair|AutomotiveBusiness|SportsActivityLocation)$/i.test(t))) continue;
        if (entity.url && site(entity.url)!==host) continue;
        const phone=clean(entity.telephone);
        if (/^\+?[\d() .-]+$/.test(phone) && /^1?[2-9]\d{2}[2-9]\d{6}$/.test(phone.replace(/\D/g,''))) add('phone',phone,url);
        for (const address of array(entity.address)) add('address',postal(address),url);
        add('service_area',area(entity.areaServed),url);
      }
    }
  }
  // A different service territory or distant branch requires manual review.
  const territory = [...(found.get('service_area')?.keys() || [])].join(' ');
  const location = [...(found.get('address')?.keys() || [])].join(' ');
  if (territory && !/pensacola|navarre|milton|gulf breeze|perdido|\bpace\b|escambia|santa rosa/i.test(territory)) return {};
  if (location && !/\b32[45]\d{2}\b/.test(location)) return {};
  // No inference from category placements, ZIP, domain, map center or mailing address.
  return Object.fromEntries([...found].filter(([,values])=>values.size===1)
    .map(([field,values])=>[field,values.values().next().value]));
}

export async function collect(load = b => inspectSite(b,undefined,undefined,extract)) {
  const targets = new Map(directorySeed.filter(inProfilePilot).map(b=>[b.mainSlug,b]));
  const pending=[...targets.values()], records=[];
  async function worker() {
    while (pending.length) {
      const b=pending.shift();
      const fields=await load(b);
      if (!fields?.issue && Object.keys(fields).length) records.push([b.mainSlug,{website:b.website,...fields}]);
    }
  }
  await Promise.all(Array.from({length:4},worker));
  console.error('Businesses checked:',targets.size,'with unambiguous fields:',records.length);
  return Object.fromEntries(records.sort(([a],[b])=>a.localeCompare(b)));
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const json=JSON.stringify(await collect(),null,2)+'\n';
  if (process.argv.includes('--write')) await writeFile(new URL('../data/profile-evidence.json',import.meta.url),json);
  else process.stdout.write(json);
}
