export const brand = "Mark | WhoKnowsAPro.com",
  home = "https://whoknowsapro.com",
  day = 86400000;
export const stages = [
  "New Prospect",
  "Ready for Outreach",
  "Contacted",
  "Responded",
  "Interested",
  "Profile Claimed",
  "Enhanced Trial",
  "Paying Customer",
  "Not Interested",
];
export const prices = {
  Basic: 995,
  Professional: 1995,
  Premium: 2995,
  "Hosting monthly": 59,
  Logo: 350,
  Video: 350,
};
export const subject = "[Business Name] + WhoKnowsAPro.com";
export const focusCities = [
  "Pensacola",
  "Pace",
  "Milton",
  "Gulf Breeze",
  "Navarre",
  "Cantonment",
];
export const focusCategories = [
  "Roofing",
  "HVAC",
  "Plumbing",
  "Electrical",
  "Fence builders",
  "Landscaping",
  "Pool service",
  "General contractors",
];
export const priority = (p) =>
  p.state === "FL" &&
  focusCities.includes(p.city) &&
  focusCategories.includes(p.category);
export function priorityRank(c, f) {
  const ranks = c.places
    .filter(
      (p) =>
        priority(p) &&
        (!f.city || p.city === f.city) &&
        (!f.category || p.category === f.category),
    )
    .map(
      (p) =>
        focusCities.indexOf(p.city) * focusCategories.length +
        focusCategories.indexOf(p.category),
    );
  return Math.min(999, ...ranks);
}
export const defaults = {
  limit: 20,
  paused: true,
  slots: 50,
  days: 30,
  offer: false,
  prices,
  cost: null,
  templates: {
    prospecting: [
      [
        0,
        subject,
        "Hi [Business Name] Team,\n\nI’m Mark with WhoKnowsAPro.com. We’ve listed [Business Name] in our [City] directory for [Service Category]. Would you like to check the listing and claim it for free?\n\n[Direct Business Profile URL]\n\nThank you,\nMark\nWhoKnowsAPro.com",
      ],
    ],
    updates: [
      [
        0,
        subject,
        "Hi [Business Name] Team,\n\nThanks for requesting membership news from Who Knows a Pro. You can review your listing and membership options here.\n\n[Direct Business Profile URL]\n[Membership Upgrade URL]\n\nMark",
      ],
    ],
    membership: [
      [
        0,
        subject,
        `Hi [Business Name] Team,

I’m Mark with WhoKnowsAPro.com, a locally developed business directory designed to help customers discover local professionals and independent businesses.

We’ve included your company in our [City] directory for [Service Category], and I’d like to invite you to claim your business profile at no cost.

You can view your existing listing here:

[Direct Business Profile URL]

[Promotional Offer]

Thank you for supporting our local business community!

Mark
WhoKnowsAPro.com
https://whoknowsapro.com`,
      ],
      [
        5,
        "Your [City] business profile",
        "Hi [Business Name] Team,\n\nYou can claim your listing for free and keep your business details current.\n[Business Claim URL]\n\nMark",
      ],
      [
        10,
        "Listing options for [Business Name]",
        "Hi [Business Name] Team,\n\nEnhanced ($29/month) adds priority placement, your logo and photos. Featured ($99/month) adds an exclusive city and category position when available and routes quote requests to you. Your free listing remains available.\n[Membership Upgrade URL]\n\nMark",
      ],
      [
        21,
        "A final note about [Business Name]",
        "Hi [Business Name] Team,\n\nHere’s one last invitation to claim your free profile. No pressure and no need to reply.\n[Business Claim URL]\n\nMark",
      ],
    ],
    website: [
      [
        0,
        subject,
        "Hi [Business Name] Team,\n\nI’m Mark from Who Knows a Pro. Would you like to discuss a website for your [Service Category] business in [City]?\n\n[Proposal]\n\nMark",
      ],
    ],
    reminder: [
      [
        0,
        "Your Enhanced membership end date",
        "Hi [Business Name] Team,\n\nYour complimentary Enhanced membership ends on [Expiration]. Unless you choose a paid plan, your profile will return to Free. There is no automatic charge.\n[Membership Upgrade URL]\n\nMark",
      ],
    ],
  },
};
export const manual = [
  "Broken website",
  "Outdated design",
  "Poor mobile usability",
  "No quote request",
  "Missing contact information",
];
export function score(c) {
  const auto = !c.website
    ? ["No website listed"]
    : /^(https?:\/\/)?(www\.)?(facebook\.com|instagram\.com|tiktok\.com|linkedin\.com|x\.com)(\/|$)/i.test(
          c.website,
        )
      ? ["Social only"]
      : [];
  if (!c.email && !c.phone) auto.push("No listed contact");
  return {
    auto,
    score: Math.min(
      100,
      (auto.some((a) => a !== "No listed contact") ? 50 : 0) +
        (auto.includes("No listed contact") ? 15 : 0) +
        (c.issues || []).reduce((n, k) => n + (k === manual[0] ? 50 : 15), 0),
    ),
  };
}
export const validEmail = (e) =>
  /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e);
export function reason(c, type) {
  if (
    !validEmail(c.email) ||
    !c.source ||
    !(Date.parse(c.verified) <= Date.now())
  )
    return "Unverified";
  if (c.block) return c.block;
  if (c.stage === 8) return "Declined";
  if (type === "prospecting") {
    if (c.permissionWithdrawn) return "Permission withdrawn";
    if (
      c.claimed ||
      c.paid ||
      c.tier !== "free" ||
      c.last ||
      c.responded ||
      c.contactedAddress
    )
      return "Existing relationship or prior outreach";
    if (c.consent?.length) return "Use opted-in marketing";
    if (
      !c.b2b ||
      c.b2b.address !== c.email ||
      !c.b2b.basis ||
      !(c.b2b.expires > Date.now()) ||
      !(c.b2b.reviewed > (c.reviewInvalidatedAt || 0)) ||
      c.b2b.reviewed > Date.now() ||
      !c.b2b.reviewed ||
      c.b2b.country !== "US"
    )
      return "US business review required";
    return "";
  }
  if (!c.proof?.trim() || !c.consent?.includes(type) || c.bound !== c.email)
    return "No documented opt-in";
  if (c.stage === 8) return "Declined";
  if (type === "updates")
    return c.claimed && c.ownerVerified ? "" : "Verified owner opt-in required";
  if (type === "reminder")
    return c.trial > Date.now() && !c.paid ? "" : "No active trial";
  if (c.paid || c.tier !== "free") return "Member";
  if (type === "membership" && c.claimed) return "Claimed";
  return "";
}
export function match(c, f) {
  return (
    (!f.search ||
      [c.name, c.email, c.owner, c.phone, c.id]
        .join(" ")
        .toLowerCase()
        .includes(f.search.toLowerCase())) &&
    (!f.id || c.id === f.id) &&
    (!f.ids || (Array.isArray(f.ids) && f.ids.includes(c.id))) &&
    (!f.level || c.tier === f.level) &&
    (!f.claim || c.claimed === (f.claim === "yes")) &&
    (!f.site || !!c.website === (f.site === "yes")) &&
    (!f.history || !!c.last === (f.history === "yes")) &&
    (!f.eligible || !reason(c, f.type) === (f.eligible === "yes")) &&
    (!f.stage || String(c.stage) === f.stage) &&
    (f.type === "prospecting"
      ? [...c.places].sort(
          (a, b) =>
            priorityRank({ places: [a] }, f) - priorityRank({ places: [b] }, f),
        )
      : c.places
    ).find(
      (p) =>
        (!f.priority || priority(p)) &&
        (!f.city || p.city === f.city) &&
        (!f.state || p.state === f.state) &&
        (!f.category || p.category === f.category),
    )
  );
}
export function audience(rows, f) {
  let skipped = 0,
    duplicates = 0;
  const seen = new Set(),
    list = [];
  for (const c of rows) {
    const p = match(c, f);
    if (!p) continue;
    if (reason(c, f.type)) {
      skipped++;
      continue;
    }
    if (seen.has(c.email)) {
      duplicates++;
      continue;
    }
    seen.add(c.email);
    list.push({ ...c, ...p });
  }
  return { list, skipped, duplicates };
}
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function render(step, c, url, address, offer, variant = "A") {
  const values = {
    "Business Name": c.name,
    "Owner Name": c.owner || c.name + " Team",
    City: c.city,
    "Service Category": c.category,
    "Direct Business Profile URL": c.profile,
    "Business Claim URL":
      home + "/claim?business=" + encodeURIComponent(c.slug),
    "Membership Upgrade URL": home + "/pricing",
    "Sender Name": brand,
    "Unsubscribe Link": url,
    "Business Mailing Address": address,
    Proposal: c.proposal || "",
    Expiration: c.trial ? new Date(c.trial).toISOString().slice(0, 10) : "",
    "Promotional Offer": offer
      ? `We’re also offering our first ${offer.slots} participating businesses a complimentary ${offer.days}-day Enhanced membership, which includes priority placement, company photos, your logo and engagement analytics. Free profile setup is included.\n\nThere is no obligation to purchase anything.`
      : "",
  };
  const sub = (s, html = false) =>
    s.replace(/\[([^\]]+)\]/g, (m, k) =>
      Object.hasOwn(values, k) ? (html ? escape(values[k]) : values[k]) : m,
    );
  const title = sub((variant === "B" && step[4]) || step[1]);
  const footer =
    "Advertisement · " + brand + "\n" + address + "\nUnsubscribe: " + url;
  const body = sub(step[2]).replace(/\n{3,}/g, "\n\n");
  const html = step[3]
    ? sub(step[3], true)
    : escape(body)
        .replace(
          /https:\/\/whoknowsapro\.com[^\s<]*/g,
          (m) => '<a href="' + m + '">' + m + "</a>",
        )
        .replaceAll("\n", "<br>");
  return {
    subject: title,
    text: body + "\n\n" + footer,
    html:
      html +
      "<hr>Advertisement · " +
      escape(brand) +
      "<br>" +
      escape(address) +
      '<br><a href="' +
      escape(url) +
      '">Unsubscribe</a>',
  };
}
export function validate(steps) {
  return (
    Array.isArray(steps) &&
    steps.length > 0 &&
    steps.length <= 8 &&
    steps.every(
      ([d, a, t, h, b], i) =>
        Number.isInteger(d) &&
        d >= 0 &&
        d <= 365 &&
        (!i || d > steps[i - 1][0]) &&
        a?.trim() &&
        t?.trim() &&
        [a, b || ""].every(
          (s) =>
            s.length < 150 &&
            !/[!\r\n\p{Extended_Pictographic}]|\b(sale|discount|promotion|offer|free|buy|deal|save|trial|upgrade)\b/iu.test(
              s,
            ),
        ) &&
        !(h || "")
          .replace(
            /<\/?(p|br|strong|em|b|ul|li|h2)>|<a href="\[(Direct Business Profile URL|Business Claim URL|Membership Upgrade URL|Unsubscribe Link)\]">|<\/a>/gi,
            "",
          )
          .includes("<"),
    )
  );
}


export const firstMarket = {
  type: "prospecting", priority: true, city: "Pensacola", state: "FL",
  category: "Roofing", claim: "no", history: "no",
};

export function introductionNote(c, place) {
  if (place?.state !== "FL" || !c.email || !c.source || !c.verified) return "";
  return [
    c.name + " has a " + place.category + " listing in " + place.city + ", " + place.state + ".",
    "One invitation to review and claim the free listing.",
    "Business contact " + c.email + " from " + c.source + " (checked " + c.verified.slice(0, 10) + ").",
    "US commercial introduction under CAN-SPAM and provider outreach rules. Honor opt-outs. No marketing subscription.",
  ].join(" ");
}
