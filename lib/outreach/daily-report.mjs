import { central, maximum, deliveryEndHour } from "./schedule.mjs";

// Allow in-flight work to settle after the Central delivery window closes.
export function reportClock(now = Date.now()) {
  const clock = central(now);
  const minutes = Math.floor((now - clock.midnight) / 60000);
  const close = deliveryEndHour * 60;
  return clock.allowed && minutes >= close + 15 && minutes < close + 60 ? clock : null;
}

export function shortfallReport(s) {
  if (s.accepted >= maximum) return null;
  const reasons = new Set(s.gates || []);
  if (s.paused) reasons.add(s.pauseReason
    ? "Delivery is paused. Latest recorded safety pause: " + s.pauseReason
    : "Delivery is currently paused.");
  if (!s.automatic) reasons.add("Automatic introductions are not currently enabled.");
  if (!s.live) reasons.add("Live release or provider settings are not currently ready.");
  if (!s.policy) reasons.add("The approved automation policy does not currently match the configuration.");
  if (!s.researchEnabled) reasons.add("Automatic website research is currently paused.");
  if (s.limit < maximum) reasons.add("The configured daily limit is " + s.limit + ", below the 20-email target.");
  if (s.noEligible) reasons.add("The worker recorded no eligible introductions when it tried to build a batch.");
  if (s.planned !== null && s.planned < maximum)
    reasons.add("The automatic batch enrolled " + s.planned + " recipients (separate from any remaining pilot sends).");
  for (const stop of s.stops || []) reasons.add(stop.n + " job(s) stopped: " + (stop.detail || "reason not recorded"));
  if (s.incomplete) reasons.add(s.incomplete + " job(s) still pending or sending at report time; reconcile before retrying.");
  if (!s.windows && !(s.gates || []).length)
    reasons.add("No delivery-window entry was recorded today. Check scheduler invocation, authentication and runtime logs.");
  if (!reasons.size) reasons.add("The CRM did not record a specific blocking reason. Check the job and provider histories.");
  return {
    target: maximum,
    accepted: s.accepted,
    missing: maximum - s.accepted,
    reasons: [...reasons],
  };
}
