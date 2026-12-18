import { createHash } from "node:crypto";
import { day, introductionNote, match, priorityRank, reason } from "./model.mjs";
import { site, inspectSite } from "./site-check.mjs";

export const siteEvent = "Prospect website check";
export const stamp = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

const identity = (c) => stamp([c.id, c.name, c.website, c.email, c.revision]);
const eligibleReason = "US business review required";

export function prospects(d, f, history, queued, now = Date.now()) {
  if (f?.type !== "prospecting") throw new RangeError("Choose prospecting first.");
  const latest = new Map(), domains = new Map(), owners = new Map();
  const blocks = new Set(d.blocked.map((r) => r.email.toLowerCase()));
  const occupied = new Set(queued.flatMap((r) => [r.business, r.email]));
  for (const row of history) {
    const item = JSON.parse(row.detail);
    if (row.at > now - 14 * day && row.at <= now &&
        (!latest.has(item.key) || latest.get(item.key).at < row.at))
      latest.set(item.key, { ...item, at: row.at });
  }
  for (const c of d.contacts) {
    const host = site(c.website);
    if (host) domains.set(host, (domains.get(host) || 0) + 1);
    if (c.email) owners.set(c.email, (owners.get(c.email) || 0) + 1);
  }
  const pending = [], ready = [], holds = [];
  let excluded = 0;
  for (const c of d.contacts) {
    const p = match(c, f);
    if (!p) continue;
    const host = site(c.website);
    const saved = d.overlay.get(c.id);
    // A missing mailbox can be researched. An intentional removal or an
    // undeliverable/changed contact requires a fresh manual review.
    if (p.state !== "FL" || c.stage > 1 || c.trial || c.block ||
        c.contactedAddress || c.claimed || c.paid || c.tier !== "free" ||
        c.last || c.responded || c.permissionWithdrawn || c.consent?.length ||
        occupied.has(c.id) || occupied.has(c.email) ||
        (saved && Object.hasOwn(saved,"email") && !saved.email) ||
        (c.email && !reason(c, "prospecting"))) {
      excluded++;
      continue;
    }
    const hold = (issue) => holds.push({ id: c.id, name: c.name, issue });
    if (!host) { hold("No supported official website"); continue; }
    if (domains.get(host) > 1) { hold("Website shared by multiple listings"); continue; }
    if (c.email && owners.get(c.email) !== 1) { hold("Shared email"); continue; }
    const key = identity(c);
    const found = latest.get(key);
    if (!found) {
      pending.push({ c, key, rank: priorityRank(c, f) });
      continue;
    }
    if (found.issue) { hold(found.issue); continue; }
    const { email, source, at } = found;
    if (site(source) !== host || !source.startsWith("https://") ||
        email?.split("@")[1] !== host || (c.email && c.email !== email) ||
        (!c.email && owners.has(email)) || occupied.has(email) ||
        blocks.has(email) || d.contacted.has(email)) {
      hold("Address unavailable or already in use");
      continue;
    }
    const verified = new Date(at).toISOString().slice(0,10);
    const candidate = { ...c, email, source, verified };
    if (reason(candidate, "prospecting") !== eligibleReason) {
      hold("Contact needs an individual check");
      continue;
    }
    ready.push({
      id: c.id, name: c.name, email, source, verified, city: p.city,
      category: p.category, profile: c.profile, owner: c.owner, slug: p.slug,
      proposal: c.proposal, key, at, basis: introductionNote(candidate, p),
    });
  }
  pending.sort((a,b) => a.rank - b.rank || Number(!a.c.email) - Number(!b.c.email)
    || a.c.name.localeCompare(b.c.name));
  return { pending, ready, holds, excluded };
}

export async function checkSites(entries, inspect = inspectSite, limit = 10) {
  const checks = [];
  for (let i = 0; i < Math.min(entries.length, limit); i += 5) {
    const group = entries.slice(i, Math.min(i + 5, limit));
    checks.push(...await Promise.all(group.map(async ({ c, key }) => ({
      id: c.id, detail: JSON.stringify({ key, ...await inspect(c) }),
    }))));
  }
  return checks;
}

// One expiry, one private contact update and one actor-attributed review per
// selected address. Aborting any statement rolls the entire write batch back.
export function reviewedContacts(d, candidates, ids, now) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 10 ||
      new Set(ids).size !== ids.length)
    throw new RangeError("Choose 1–10 different businesses.");
  const rows = ids.map((id) => {
    const item = candidates.find((p) => p.id === id);
    const original = d.groups.get(id);
    if (!item || !original || item.key !== identity(original))
      throw new RangeError("Contact changed. Refresh the proposed list.");
    const { email, source, verified, basis } = item;
    const old = d.overlay.get(id) || {};
    const edited = { ...old, email, source, verified };
    const b2b = { address: email, basis, country: "US", reviewed: now, expires: now + 30 * day };
    const c = { ...original, ...edited, b2b };
    if (original.reviewInvalidatedAt >= now || reason(c, "prospecting"))
      throw new RangeError("Contact is no longer eligible.");
    return { c, edited, old, item };
  });
  if (new Set(rows.map(({ c }) => c.email)).size !== rows.length)
    throw new RangeError("Duplicate email in proposed list.");
  return rows;
}
