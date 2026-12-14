import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { ddl } from "../lib/outreach/schema.mjs";
import {
  brand,
  render,
  defaults,
  validate,
  reason,
  audience,
  score,
} from "../lib/outreach/model.mjs";
const c = {
  name: "A & B <Roofing>",
  tier: "free",
  email: "test@example.invalid",
  verified: "2026-01-01",
  source: "test",
  city: "Pensacola",
  category: "Roofing",
  places: [
    { city: "Pensacola", category: "Roofing" },
    { city: "Pace", category: "Roofing" },
  ],
};
test("brand, A/B, injection safety and promotion gate", () => {
  assert.equal(brand, "Mark | WhoKnowsAPro.com");
  for (const steps of Object.values(defaults.templates))
    assert.ok(validate(steps));
  const step = defaults.templates.membership[0];
  const m = render(step, c, "https://example.invalid", "test");
  assert.equal(m.subject, c.name + " + WhoKnowsAPro.com");
  assert.ok(
    m.html.includes("&lt;Roofing&gt;") && !m.html.includes("<Roofing>"),
  );
  assert.ok(
    !m.text.includes("complimentary") && m.text.includes("Unsubscribe"),
  );
  assert.ok(
    render(step, c, "url", "address", defaults).text.includes("30-day"),
  );
  assert.equal(
    render([...step, "", "B"], c, "url", "test", null, "B").subject,
    "B",
  );
  assert.ok(
    !validate([[0, "Sale!", "copy"]]) &&
      !validate([[0, "Hi", "copy", "<img>"]]),
  );
  assert.deepEqual(
    defaults.templates.membership.map((s) => s[0]),
    [0, 5, 10, 21],
  );
});
test("consent, one address, city and membership rules", () => {
  const f = { type: "membership", city: "Pensacola", category: "Roofing" };
  assert.ok(reason(c, f.type));
  const a = { ...c, proof: "record", bound: c.email, consent: ["membership"] };
  assert.equal(audience([a, a], f).list.length, 1);
  assert.equal(audience([a, a], f).duplicates, 1);
  for (const x of [
    { claimed: true },
    { block: "complaint" },
    { paid: true },
    { email: "changed@example.invalid" },
    { stage: 8 },
  ])
    assert.ok(reason({ ...a, ...x }, f.type));
  assert.ok(reason(a, "website"));
  assert.equal(score({ ...a, issues: ["Broken website"] }).score, 100);
});
test("additive repeatable migration, duplicate constraint, append-only history", async () => {
  const db = createClient({ url: "file::memory:" });
  await db.batch([...ddl, ...ddl], "write");
  const q =
    "INSERT INTO crm_job(id,campaign,email,step) VALUES(?, 'test','test@example.invalid',0)";
  await db.execute({ sql: q, args: ["1"] });
  await assert.rejects(db.execute({ sql: q, args: ["2"] }));
  await db.execute("INSERT INTO crm_log(id,at) VALUES('1',1)");
  await assert.rejects(db.execute("DELETE FROM crm_log"));
  db.close();
});
