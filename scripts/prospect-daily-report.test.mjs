import { test } from "node:test";
import assert from "node:assert/strict";
import { reportClock, shortfallReport } from "../lib/outreach/daily-report.mjs";
const base = { accepted: 0, paused: false, automatic: true, live: true, policy: true,
  researchEnabled: true, limit: 20, gates: [], stops: [], noEligible: false,
  planned: null, incomplete: 0, windows: 6 };
test("report runs after dispatch, Monday through Saturday, in Central standard and daylight time", () => {
  assert.equal(reportClock(Date.parse("2026-12-22T16:15:00Z")), null);
  assert.equal(reportClock(Date.parse("2026-12-22T22:50:00Z")), null);
  assert.equal(reportClock(Date.parse("2026-12-22T23:14:00Z")), null);
  assert.equal(reportClock(Date.parse("2026-12-22T23:15:00Z")).date, "2026-12-22");
  assert.equal(reportClock(Date.parse("2026-07-14T22:15:00Z")).date, "2026-07-14");
  assert.equal(reportClock(Date.parse("2026-12-26T23:35:00Z")).date, "2026-12-26");
  assert.equal(reportClock(Date.parse("2026-12-27T23:15:00Z")), null);
  assert.equal(reportClock(Date.parse("2026-12-23T00:00:00Z")), null);
});
test("reports only shortfalls and does not claim delivered equals accepted", () => {
  assert.equal(shortfallReport({ ...base, accepted: 20 }), null);
  const r = shortfallReport({ ...base, accepted: 7, noEligible: true, planned: 7 });
  assert.equal(r.missing, 13);
  assert.match(r.reasons.join(" "), /no eligible introductions/);
  assert.match(r.reasons.join(" "), /enrolled 7 recipients/);
});
test("reports recorded blocks and current settings without assuming a cause", () => {
  const r = shortfallReport({ ...base, paused: true, pauseReason: "Two bounces in 24 hours",
    limit: 10, gates: ["Delivery was paused"], stops: [{n: 2, detail: "Eligibility changed"}] });
  assert.match(r.reasons.join(" "), /Two bounces/);
  assert.match(r.reasons.join(" "), /daily limit is 10/);
  assert.match(r.reasons.join(" "), /2 job\(s\) stopped/);
  assert.match(shortfallReport({ ...base, windows: 0 }).reasons.join(" "), /No delivery-window entry/);
  assert.match(shortfallReport(base).reasons.join(" "), /did not record a specific blocking reason/);
});
