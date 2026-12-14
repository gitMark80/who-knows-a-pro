// Admin-only aggregates. Absence of a review is not evidence of website health.
import { validEmail, priority } from "./model.mjs";
function sourced(c) {
  try {
    return (
      c.source &&
      Date.parse(c.verified) <= Date.now() &&
      new URL(c.source).hostname.replace(/^www\./, "") ===
        new URL(c.website).hostname.replace(/^www\./, "")
    );
  } catch {
    return false;
  }
}
export function audit(contacts, hasCRM = true) {
  const groups = new Map();
  function add(scope, city, trade, c) {
    const key = JSON.stringify([scope, city, trade]);
    if (!groups.has(key)) groups.set(key, new Map());
    groups.get(key).set(c.id, c);
  }
  for (const c of contacts) {
    add("All", "", "", c);
    for (const p of c.places) {
      const city = p.city + ", " + p.state;
      if (priority(p)) add("Priority", "", "", c);
      add("City", city, "", c);
      add("Trade", "", p.category, c);
      add("Placement", city, p.category, c);
    }
  }
  const rows = [
    [
      "Scope",
      "City",
      "Service",
      "Unique businesses",
      "Businesses with email",
      "Unique emails",
      "Dated website sources",
      "Documented opt-in",
      "Unsuppressed opt-in",
      "Missing website",
      "Broken flags",
      "Outdated flags",
      "Broken or outdated",
      "Suppressed businesses",
    ],
  ];
  for (const [key, g] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const cs = [...g.values()],
      m = cs.filter((c) => validEmail(c.email));
    const documented = m.filter(
      (c) => c.consent?.length && c.proof?.trim() && c.bound === c.email,
    );
    const metric = (n) => (hasCRM ? n : "Unknown");
    rows.push([
      ...JSON.parse(key),
      g.size,
      m.length,
      new Set(m.map((c) => c.email)).size,
      new Set(m.filter(sourced).map((c) => c.email)).size,
      metric(documented.length),
      metric(documented.filter((c) => !c.block).length),
      cs.filter((c) => !c.website?.trim()).length,
      metric(cs.filter((c) => c.issues?.includes("Broken website")).length),
      metric(cs.filter((c) => c.issues?.includes("Outdated design")).length),
      metric(
        cs.filter((c) =>
          c.issues?.some(
            (x) => x === "Broken website" || x === "Outdated design",
          ),
        ).length,
      ),
      metric(cs.filter((c) => c.block).length),
    ]);
  }
  return rows
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
