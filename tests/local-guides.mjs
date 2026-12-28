import assert from 'node:assert/strict';
import { activeRegions, visibleTrades } from '../data/catalog.ts';
import { categoryIntro, categoryFaqs } from '../data/seo-content.ts';
const cities = ['pensacola-fl','perdido-key-fl','gulf-breeze-fl','milton-fl','navarre-fl','pace-fl'];
const trades = ['hvac','roofing','electrical','plumbing','pool-service','pool-installation','marine-services'];
const unique=new Set();
for(const region of activeRegions) for(const {slug} of visibleTrades) {
  const faqs=categoryFaqs(slug,region);
  if(!cities.includes(region.slug)||!trades.includes(slug)) {
    assert.ok(faqs.every(q=>!q.sources));
    continue;
  }
  unique.add(categoryIntro(slug,region,10));
  assert.ok(faqs.every(q=>q.sources?.length>=2 && q.sources.every(([,url])=>new URL(url).protocol==='https:')));
  assert.ok(faqs[0].sources.some(([,url])=>url.includes('VerifyLicensee')));
  assert.match(faqs[2].answer,/salt spray/);
}
assert.equal(unique.size,42);
