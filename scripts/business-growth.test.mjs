import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend, questions, answerDetails, offers, results } from '../app/business-growth/model.ts';

test('budget guardrails and all recommendation paths', () => {
  assert.equal(recommend('leads', 'free', 'quotes'), 'free');
  assert.equal(recommend('leads', 'unsure', 'quotes'), 'free');
  assert.equal(recommend('leads', 'enhanced', 'quotes'), 'enhanced');
  assert.equal(recommend('leads', 'featured', 'quotes'), 'featured');
  assert.equal(recommend('leads', 'featured', 'quotes', true), 'enhanced');
  assert.equal(recommend('visibility', 'featured', 'top', true), 'enhanced');
  assert.equal(recommend('visibility', 'featured', 'photos'), 'enhanced');
  assert.equal(recommend('visibility', 'featured', 'basics'), 'free');
  assert.equal(recommend('claim', 'featured', 'edit'), 'free');
  assert.equal(recommend('website', 'free', 'none'), 'website');
  assert.equal(recommend('website', 'featured', 'not-now'), 'free');
});
test('answer allowlist accepts only defined fixed choices', () => {
  assert.equal(answerDetails.size, questions.reduce((sum, q) => sum + q.options.length, 0));
  assert.ok(answerDetails.has('goal:website'));
  assert.ok(!answerDetails.has('email:test@example.com'));
  assert.ok(!answerDetails.has('budget:1000'));
  for (const result of results) assert.ok(offers[result].price);
});
