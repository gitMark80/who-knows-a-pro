// Wake across both possible UTC offsets. Always decide in Pensacola local time.
const local = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", weekday: "short", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});
export const automaticPolicy = "fl-introductions-mon-sat-v1";
export const maximum = 20;
export const deliveryStartHour = 9;
export const deliveryEndHour = 17;
export function central(now = Date.now()) {
  const p = Object.fromEntries(local.formatToParts(now).map(({type,value}) => [type,value]));
  const date = [p.year,p.month,p.day].join("-");
  const hour = Number(p.hour);
  const allowed = p.weekday !== "Sun";
  // Derive midnight from local wall time for the same offset. Never dispatch on
  // a DST transition day (always Sunday in America/Chicago).
  const midnight = Math.floor(now / 60000) * 60000 - (hour * 60 + Number(p.minute)) * 60000;
  return {
    date, midnight, allowed, campaign: "fl-daily-" + date,
    slot: date + "-" + p.hour + "-" + Math.floor(Number(p.minute)/10),
    research: allowed && hour >= 6 && hour < 9,
    dispatch: allowed && hour >= deliveryStartHour && hour < deliveryEndHour,
  };
}
export function nextMorning(now = Date.now()) {
  let hour = Math.floor(now / 3600000) * 3600000;
  for (let i=0; i<72; i++) {
    hour += 3600000;
    // Find the next window opening, not another hour in an open window.
    if (central(hour).dispatch && !central(hour - 3600000).dispatch) return hour;
  }
  throw new RangeError("No delivery window available");
}
