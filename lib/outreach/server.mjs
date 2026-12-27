import { automatic, summary, research, matchesPolicy, enrollment, policyDigest, resumeBlock, unresolvedDelivery } from "./automation.mjs";
import { automaticPolicy, central, maximum, nextMorning } from "./schedule.mjs";
import { prospects, checkSites, siteEvent, reviewedContacts } from "./prospects.mjs";
import {
  bavimailMailbox,
  bavimailSetup,
  bavimailSender,
  canConnectBavimail,
} from "./bavimail.mjs";
import { sendSelfTest, testStatus } from "./self-test.mjs";
import { channel } from "./provider.mjs";
import { randomUUID, createHash } from "node:crypto";
import {
  outreachDirectory,
  sqlAll as all,
  sqlOne as one,
  sqlBatch as batch,
  config,
} from "@/db/runtime";
import { activeRegions, visibleTrades } from "@/data/catalog";
import { stripe } from "@/lib/stripe";
import {
  defaults,
  firstMarket,
  home,
  score,
  reason,
  audience,
  match,
  validate,
  day,
  render,
  stages,
  validEmail,
  manual,
  priorityRank,
  focusCities,
  focusCategories,
  subject,
} from "./model.mjs";
export const stmt = (sql, ...args) => ({ sql, args });
export const log = (
  actor,
  event,
  business = "",
  detail = "",
  campaign = "",
  job = "",
  id = randomUUID(),
) =>
  stmt(
    "INSERT OR IGNORE INTO crm_log VALUES(?,?,?,?,?,?,?,?)",
    id,
    Date.now(),
    actor,
    business,
    campaign,
    job,
    event,
    detail,
  );
export function check(ok, msg = "Invalid request") {
  if (!ok) throw new RangeError(msg);
}
const originals = new WeakMap();
export async function settings() {
  const row = await one("SELECT value FROM crm_config WHERE id=1");
  if (!row) return defaults;
  const persisted = JSON.parse(row.value);
  const parsed = {
    ...persisted,
    templates: { ...defaults.templates, ...persisted.templates },
  };
  originals.set(parsed, row.value);
  return parsed;
}
// A restricted release only enables the designated fresh campaign. All ordinary
// drafts (including future research batches) stay in test mode.
export function releaseId() {
  const pin = config("B2B_PILOT");
  return pin ? "first-" + pin : "";
}
export function live(type = "membership", campaign = "") {
  const scope = releaseId();
  if (config("B2B_AUTOMATION") && (!automatic() || !scope)) return false;
  const scheduled = automatic() && campaign === central().campaign;
  if (scope && ((!scheduled && scope !== campaign) || !/^first-[0-9a-f]{64}$/.test(scope) ||
      type !== "prospecting" || config("B2B_PROVIDER") !== "bavimail")) return false;
  return (
    config("CRM_ENABLED") === "true" &&
    config("VERCEL_ENV") === "production" &&
    config("OUTREACH_LIVE") === "approved" &&
    (type !== "prospecting" || config("B2B_LIVE") === "approved") &&
    channel(type).ready &&
    config("CRON_SECRET").length >= 32 &&
    config("CRON_SECRET") !== config("OUTREACH_SECRET") &&
    config("OUTREACH_SECRET").length >= 32 &&
    config("OUTREACH_ADDRESS").length >= 12
  );
}
export function promo(cfg, count) {
  return cfg.offer && config("CRM_TRIALS") === "tested" && count < cfg.slots
    ? { slots: cfg.slots, days: cfg.days }
    : null;
}
const cities = new Map(activeRegions.map((r) => [r.slug, r])),
  categories = new Map(visibleTrades.map((t) => [t.slug, t.name]));
export async function data(readOnly = false, source = {}) {
  const query = source.all || all;
  const [rows, edits, blocked, subs, trials, activity, money] =
    await Promise.all([
      (source.directory || outreachDirectory)(),
      readOnly ? [] : query("SELECT * FROM crm_contact"),
      readOnly ? [] : query("SELECT * FROM crm_block"),
      query(
        "SELECT id,business_slug,status,plan,featured_region,featured_trade,created_at FROM subscriptions",
      ),
      readOnly ? [] : query("SELECT * FROM crm_trial"),
      readOnly
        ? []
        : query(
            "SELECT business,max(sent) last,max(CASE WHEN state='reply' THEN 1 ELSE 0 END) responded FROM crm_job GROUP BY business",
          ),
      readOnly ? [] : query("SELECT * FROM crm_payment ORDER BY at"),
    ]);
  const [grants, checks, previous] = readOnly
    ? [[], [], []]
    : await Promise.all([
        query(
          "SELECT p.* FROM crm_permission p JOIN businesses b ON b.id=(SELECT business_id FROM claims WHERE id=p.claim AND status='verified') AND lower(b.owner_email)=p.email ORDER BY p.at",
        ),
        query("SELECT * FROM crm_b2b"),
        query(
          "SELECT DISTINCT lower(email) email FROM crm_job WHERE sent IS NOT NULL OR state='reply'",
        ),
      ]);
  const contacted = new Set(previous.map((x) => x.email));
  const permissions = new Map(grants.map((x) => [x.business, x])),
    reviews = new Map(checks.map((x) => [x.business, x]));
  const groups = new Map(),
    overlay = new Map(edits.map((x) => [x.id, JSON.parse(x.value)])),
    blocks = new Map(blocked.map((x) => [x.email, x.reason]));
  for (const b of rows) {
    const r = cities.get(b.region),
      category = categories.get(b.trade);
    if (!r || !category) continue;
    const id = b.main_slug || b.slug;
    if (!groups.has(id))
      groups.set(id, {
        id,
        name: b.name,
        website: b.website,
        phone: b.phone,
        email: b.public_email || "",
        source: b.email_source_url,
        verified: b.email_verified_at,
        profile: home + "/business/" + encodeURIComponent(id),
        tier: b.tier,
        claimed: false,
        places: [],
        revenue: 0,
      });
    const c = groups.get(id);
    if (b.owner_email) c.claimed = true;
    if (b.tier !== "free") c.tier = b.tier;
    if (!c.places.some((p) => p.slug === b.slug))
      c.places.push({
        slug: b.slug,
        city: r.name.split(",")[0],
        state: r.state,
        category,
        region: b.region,
        trade: b.trade,
      });
  }
  for (const p of money) {
    const c = groups.get(p.business);
    if (c) c.revenue += p.cents;
  }
  for (const x of activity) {
    const c = groups.get(x.business);
    if (c) Object.assign(c, x);
  }
  for (const t of trials) {
    const c = groups.get(t.id);
    if (c) c.trial = t.expiry;
  }
  for (const s of subs) {
    const c = groups.get(s.business_slug);
    if (
      c &&
      ["active", "trialing", "past_due", "incomplete"].includes(s.status)
    )
      c.paid = true;
  }
  const contacts = [...groups.values()]
    .map((c) => {
      const grant = permissions.get(c.id);
      if (grant)
        Object.assign(c, {
          email: grant.email,
          source: "Verified claim",
          verified: new Date(grant.at).toISOString(),
          bound: grant.email,
          proof: "Verified claim " + grant.claim + " · " + grant.version,
          consent: ["updates"],
          permissionAt: grant.at,
        });
      const saved = overlay.get(c.id);
      Object.assign(c, saved);
      if (
        grant &&
        saved?.email === grant.email &&
        (!saved.permissionEditedAt || saved.permissionEditedAt < grant.at)
      ) {
        c.consent = [
          ...new Set([
            ...(saved.bound === grant.email ? saved.consent || [] : []),
            "updates",
          ]),
        ];
        c.bound = grant.email;
        c.proof =
          "Verified claim " +
          grant.claim +
          " · " +
          grant.version +
          " " +
          (saved.proof || "");
        c.source = "Verified claim";
        c.verified = new Date(grant.at).toISOString();
      }
      c.b2b = reviews.get(c.id);
      c.revision = hash(saved || {});
      if (grant && c.email !== grant.email && c.consent?.includes("updates"))
        c.consent = c.consent.filter((s) => s !== "updates");

      c.email = c.email.trim().toLowerCase();
      c.block = blocks.get(c.email);
      c.contactedAddress = contacted.has(c.email);
      // The account holder must still control the exact address for updates.
      c.ownerVerified = !!grant && grant.email === c.email;
      if (!c.ownerVerified && c.consent?.includes("updates"))
        c.consent = c.consent.filter((k) => k !== "updates");
      if (
        c.trial > Date.now() &&
        config("CRM_TRIALS") === "tested" &&
        c.tier === "free"
      )
        c.tier = "enhanced";
      c.stage =
        c.stage === 8
          ? 8
          : c.paid
            ? 7
            : c.trial > Date.now()
              ? 6
              : c.claimed
                ? 5
                : Math.max(c.stage || 0, c.responded ? 3 : c.last ? 2 : 0);
      return Object.assign(c, score(c));
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  return { contacts, groups, subs, trials, money, blocked, contacted, overlay };
}
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
export function review(d, cfg, f) {
  const { list, duplicates, skipped } = audience(d.contacts, f);
  const steps = cfg.templates[f.type],
    offer = f.type === "membership" ? promo(cfg, d.trials.length) : null;
  const digest = hash([
    channel(f.type).fingerprint,
    f,
    list.map((c) => [
      c.id,
      c.email,
      c.name,
      c.owner,
      c.proposal,
      c.slug,
      c.trial,
      c.claimed,
      c.proof,
      c.city,
      c.category,
      c.b2b?.reviewed,
      c.permissionEditedAt,
      c.source,
      c.verified,
    ]),
    steps,
    offer,
    config("OUTREACH_ADDRESS"),
    config("OUTREACH_FROM"),
  ]);
  return { list, duplicates, skipped, steps, offer, digest };
}
async function saveDraft(b, actor, d, cfg, edits = [], first = "") {
  const { f, start, name } = b;
  check(
    Number.isSafeInteger(start) &&
      typeof name === "string" &&
      name.trim().length <= 140,
  );
  check(
    name.trim() &&
      start >= Date.now() &&
      Object.hasOwn(cfg.templates, f.type),
  );
  check(["membership", "website", "updates", "prospecting"].includes(f.type));
  check(
    f.type !== "prospecting" || cfg.templates.prospecting.length === 1,
    "One introduction only",
  );
  const { list, steps, digest, offer, duplicates, skipped } = review(
    d,
    cfg,
    f,
  );
  check(
    list.length && digest === b.digest && list.length <= 200,
    "Refresh audience. Select 1–200 eligible businesses.",
  );
  const key = first || randomUUID(),
    spec = {
      f,
      ...(first ? { firstBatch: true } : {}),
      sandbox: !live(f.type, key),
      route: channel(f.type).label,
      provider: channel(f.type).fingerprint,
      start,
      name,
      steps,
      digest,
      offer,
      duplicates,
      skipped,
      count: list.length,
      address: config("OUTREACH_ADDRESS"),
      from: channel(f.type).sender,
    };
  check(
    !(await one(
      "SELECT 1 FROM crm_campaign WHERE state IN ('draft','running','paused') AND json_extract(value,'$.digest')=?",
      [digest],
    )),
    "An identical audience and sequence already exists",
  );
  const jobs = list.flatMap((x, i) =>
    steps.map(([offset], j) =>
      stmt(
        "INSERT INTO crm_job(id,campaign,business,email,step,variant,due,state,snapshot) VALUES(?,?,?,?,?,?,?,?,?)",
        randomUUID(),
        key,
        x.id,
        x.email,
        j,
        steps.some((s) => s[4]) && i % 2 ? "B" : "A",
        start + offset * day,
        "pending",
        JSON.stringify({
          id: x.id,
          reviewed: x.b2b?.reviewed,
          name: x.name,
          owner: x.owner,
          city: x.city,
          category: x.category,
          slug: x.slug,
          profile: x.profile,
          claimed: x.claimed,
          proposal: x.proposal,
          trial: x.trial,
        }),
      ),
    ),
  );
  await batch([
    ...edits,
    stmt(
      "INSERT INTO crm_campaign VALUES(?,?,?,?)",
      key,
      "draft",
      JSON.stringify(spec),
      Date.now(),
    ),
    ...jobs,
    log(actor, "draft", "", JSON.stringify(spec), key),
  ]);
  return { id: key, count: list.length, sandbox: spec.sandbox };
}

export async function action(b, actor) {
  const cfg = await settings(),
    { op, id } = b;
  if (op === "previewFirst" || op === "approveFirst")
    return firstBatchAction(b, actor, cfg);
  if (op === "selfTestStatus") return testStatus(actor);
  if (op === "sendSelfTest") return sendSelfTest(b, actor, cfg);
  if (op === "bavimailCheck" || op === "bavimailConnect") {
    const connect = op === "bavimailConnect";
    const result = await bavimailSetup(connect);
    if (connect)
      await batch([
        log(
          actor,
          "Bavimail connection",
          "",
          "Reply status — " + result.status,
        ),
      ]);
    return result;
  }
  if (op === "stop") {
    await batch([
      stmt(
        "INSERT INTO crm_config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=json_set(value,'$.paused',json('true'))",
        JSON.stringify({ ...cfg, paused: true }),
      ),
      log(actor, "Emergency stop"),
    ]);
    return;
  }
  if (op === "checkAutomaticHealth") {
    if (!automatic()) return {ok:false,message:"Automatic sending setup is not complete."};
    const policy=await enrollment();
    if (!live("prospecting",central().campaign) || !matchesPolicy(cfg,policy))
      return {ok:false,message:"The saved sending approval or email configuration needs attention."};
    try { await bavimailMailbox(); }
    catch { return {ok:false,message:"The sending connection or reply verification is not ready. Open Email settings to review it."}; }
    if (cfg.paused) {
      const blocked=await resumeBlock(policy);
      return {ok:!blocked,message:blocked || "Email connection checked successfully. You can resume your manually paused automatic sending."};
    }
    return {ok:true,message:"Email connection checked successfully. Automatic sending is configured; delivery confirmations are tracked separately."};
  }
  if (op === "resumeAutomatic") {
    check(cfg.paused && automatic() && b.confirm === true, "Automatic sending is not paused or configured.");
    const policy = await enrollment();
    check(live("prospecting",central().campaign) && matchesPolicy(cfg,policy),
      "Complete email setup before resuming.");
    const blocked = await resumeBlock(policy);
    check(!blocked, blocked);
    // Check the already verified sender again. This never sends an email.
    try { await bavimailMailbox(); }
    catch { throw new RangeError("The email connection needs attention. Check it in Advanced settings."); }
    const [saved] = await batch([
      stmt(`UPDATE crm_config SET value=json_set(value,'$.paused',json('false'))
        WHERE id=1 AND value=?
        AND EXISTS(SELECT 1 FROM crm_config WHERE id=4 AND json_extract(value,'$.digest')=?)
        AND NOT EXISTS(SELECT 1 FROM crm_log WHERE event='Delivery safety pause' AND at>=?)
        AND NOT (${unresolvedDelivery})`,
        originals.get(cfg) ?? JSON.stringify(cfg),policy.digest,policy.at),
      log(actor,"Simple resume requested"),
    ]);
    check(saved.rowsAffected, "Status changed. Refresh and review before resuming.");
    return {ok:true};
  }
  if (op === "dailyPrep") {
    check(typeof b.enabled === "boolean" && scheduleAvailable(), "Daily preparation unavailable");
    await batch([
      stmt("INSERT OR REPLACE INTO crm_config(id,value) VALUES(3,?)", JSON.stringify({ enabled: b.enabled })),
      log(actor, b.enabled ? "Daily preparation enabled" : "Daily preparation paused"),
    ]);
    return;
  }
  if (op === "research") {
    check(
      focusCities.includes(b.city) &&
        focusCategories.includes(b.category) &&
        typeof b.business === "string" &&
        b.business.trim() &&
        b.business.length <= 150 &&
        typeof b.note === "string" &&
        b.note.trim() &&
        b.note.length <= 1500,
      "Choose a priority area and enter a business and research note.",
    );
    // Internal leads without verified directory placements cannot enter an audience.
    await batch([
      log(
        actor,
        "Market research",
        "",
        JSON.stringify({
          city: b.city,
          category: b.category,
          business: b.business.trim(),
          note: b.note.trim(),
        }),
      ),
    ]);
    return;
  }
  if (op === "settings") {
    const next = b.cfg;
    if (automatic()) check(next.limit <= maximum, "Automatic introductions are capped at 20 per day.");
    check(
      [next.limit, next.days, next.slots].every(
        (n) => Number.isInteger(n) && n > 0 && n <= 1000,
      ) &&
        Object.keys(defaults.templates).every((k) =>
          validate(next.templates[k]),
        ) &&
        next.templates.prospecting.length === 1 &&
        next.templates.prospecting[0][1] === subject &&
        !next.templates.prospecting[0][4] &&
        typeof next.paused === "boolean" &&
        typeof next.offer === "boolean",
      "Check sequence order, subject and HTML tags or limits",
    );
    check(
      !next.offer || config("CRM_TRIALS") === "tested",
      "Trial testing is not confirmed",
    );

    check(hash(cfg) === b.version, "Settings changed. Refresh before saving.");
    const [saved] = await batch([
      stmt(
        "INSERT INTO crm_config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE crm_config.value=?",
        JSON.stringify(next),
        originals.get(cfg) ?? JSON.stringify(cfg),
      ),
      log(actor, op, "", JSON.stringify(next)),
    ]);
    check(saved.rowsAffected, "Settings changed. Refresh before saving.");
    return;
  }
  if (op === "review") {
    const row = await one(
      "SELECT value FROM crm_campaign WHERE id=? AND state='draft'",
      [id],
    );
    check(row);
    const spec = JSON.parse(row.value);
    const jobs = await all(
      "SELECT id,email,snapshot,step,variant,due FROM crm_job WHERE campaign=? ORDER BY email,step",
      [id],
    );
    const recipients = jobs
      .filter((j) => j.step === 0)
      .map((j) => ({
        id: j.id,
        name: JSON.parse(j.snapshot).name,
        email: j.email,
      }));
    const target = recipients.find((j) => j.id === b.job) || recipients[0];
    check(target);
    const messages = jobs
      .filter((j) => j.email === target.email)
      .map((j) => ({
        ...render(
          spec.steps[j.step],
          JSON.parse(j.snapshot),
          home + "/api/outreach/unsubscribe?t=PREVIEW",
          spec.address || "[Business Mailing Address]",
          spec.offer,
          j.variant,
        ),
        due: j.due,
        variant: j.variant,
      }));
    await batch([
      stmt(
        "INSERT OR REPLACE INTO crm_review VALUES(?,?,?,?)",
        id,
        actor,
        spec.digest,
        Date.now(),
      ),
      log(actor, "Recipient preview", "", target.id, id),
    ]);
    return { recipients, target, messages, from: spec.from };
  }
  if (["pause", "resume", "cancel", "approve"].includes(op)) {
    const row = await one("SELECT * FROM crm_campaign WHERE id=?", [id]);
    check(row);
    const prev = {
      approve: ["draft"],
      pause: ["running"],
      resume: ["paused"],
      cancel: ["draft", "running", "paused"],
    }[op];
    check(prev.includes(row.state));
    const spec = JSON.parse(row.value);
    if (op === "approve") {
      check(!spec.firstBatch, "Open the three introductions for final approval.");
      check(
        await one(
          "SELECT 1 FROM crm_review WHERE campaign=? AND actor=? AND digest=?",
          [id, actor, spec.digest],
        ),
        "Preview a saved recipient before approval",
      );

      check(
        spec.sandbox === !live(spec.f.type) &&
          spec.digest === review(await data(), cfg, spec.f).digest,
        "Audience or copy changed. Create a new draft.",
      );
      check(
        spec.start >= Date.now() - 60000,
        "Start time passed. Create a new draft.",
      );
    }
    await batch([
      stmt(
        "UPDATE crm_campaign SET state=? WHERE id=? AND state=?",
        {
          pause: "paused",
          resume: "running",
          cancel: "cancelled",
          approve: "running",
        }[op],
        id,
        row.state,
      ),
      log(actor, op, "", spec.digest, id),
    ]);
    return;
  }
  const d = await data(),
    c = d.groups.get(id);
  if (op === "sync") {
    const map = new Map(d.subs.map((s) => [s.id, s.business_slug]));
    let count = 0;
    for await (const inv of stripe().invoices.list({
      status: "paid",
      limit: 100,
    })) {
      const sub = inv.parent?.subscription_details?.subscription,
        slug = map.get(typeof sub === "string" ? sub : sub?.id);
      if (
        slug &&
        inv.currency === "usd" &&
        inv.amount_paid > 0 &&
        inv.status_transitions.paid_at
      ) {
        await batch([
          stmt(
            "INSERT OR IGNORE INTO crm_payment VALUES(?,?,?,?,?)",
            inv.id,
            slug,
            inv.status_transitions.paid_at * 1000,
            inv.amount_paid,
            "membership",
          ),
        ]);
        count++;
      }
    }
    await batch([log(actor, "Stripe sync", "", String(count))]);
    return;
  }
  if (op === "draft") return saveDraft(b, actor, d, cfg);
  if (op === "prepareProspects") return prepareProspects(d, b.f, actor);
  if (op === "prospectDraft") return prospectDraft(b, actor, d, cfg);
  check(c, "Select a business");
  if (op === "contact" || op === "stage") {
    const old = JSON.parse(
      (await one("SELECT value FROM crm_contact WHERE id=?", [id]))?.value ||
        "{}",
    );
    if (op === "contact")
      check(
        (b.value.revision || hash({})) === hash(old),
        "This contact changed. Reopen it before saving.",
      );
    const v =
      op === "stage"
        ? { stage: b.stage }
        : Object.fromEntries(
            [
              "owner",
              "phone",
              "email",
              "source",
              "verified",
              "proof",
              "consent",
              "issues",
              "stage",
              "next",
              "proposal",
              "quote",
              "potential",
              "notes",
            ]
              .filter((k) => Object.hasOwn(b.value, k))
              .map((k) => [k, b.value[k]]),
          );
    if (v.stage != null) check(Number.isInteger(v.stage) && stages[v.stage]);
    if (op === "contact") {
      check(
        [
          "owner",
          "phone",
          "source",
          "verified",
          "email",
          "proof",
          "next",
          "proposal",
          "notes",
        ].every((k) => v[k] == null || typeof v[k] === "string") &&
          (!v.issues || Array.isArray(v.issues)) &&
          (!v.consent || Array.isArray(v.consent)),
      );
      v.email = v.email.trim().toLowerCase();
      v.permissionEditedAt = Date.now();
      check(!v.issues || v.issues.every((x) => manual.includes(x)));
      check(
        !v.consent?.includes("updates") ||
          (c.ownerVerified && c.email === v.email),
        "Updates require a verified account opt-in",
      );
      if (
        v.email === c.email &&
        c.consent?.length &&
        c.consent.some((k) => !v.consent?.includes(k))
      )
        v.permissionWithdrawn = true;
      if (
        v.email !== c.email ||
        v.source !== c.source ||
        v.verified !== c.verified
      ) {
        v.reviewInvalidatedAt = Date.now();
      }
      if (v.consent?.some((k) => !c.consent?.includes(k)))
        check(
          !c.proof || v.proof?.trim() !== c.proof.trim(),
          "Record new evidence for additional permissions",
        );
      check(
        (v.consent || []).every((s) =>
          ["updates", "membership", "website", "reminder"].includes(s),
        ),
      );
      if (v.email !== c.email)
        check(
          !v.consent?.length || v.proof !== c.proof,
          "An address change requires new consent evidence",
        );

      check(!v.email || validEmail(v.email));
      if (v.consent?.length) {
        check(
          v.proof?.trim() &&
            v.source?.trim() &&
            Date.parse(v.verified) <= Date.now() &&
            v.email &&
            Array.isArray(v.consent),
          "Enter source, verification date and consent evidence",
        );
        check(
          v.email === c.email || v.proof !== old.proof,
          "Record fresh consent for a changed address",
        );
        v.bound = v.email;
      } else v.bound = "";
    }
    const [updated] = await batch([
      stmt(
        "INSERT INTO crm_contact VALUES(?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE crm_contact.value=?",
        id,
        JSON.stringify({ ...old, ...v }),
        JSON.stringify(old),
      ),
      stmt(
        "INSERT INTO crm_log SELECT ?,?,?,?,?,?,?,? WHERE changes()=1",
        randomUUID(),
        Date.now(),
        actor,
        id,
        "",
        "",
        op,
        op === "contact"
          ? JSON.stringify({
              consent: v.consent || [],
              proof: v.proof,
              verified: v.verified,
              source: v.source,
              addressHash: hash(v.email),
            })
          : JSON.stringify(v),
      ),
    ]);
    check(
      updated.rowsAffected === 1,
      "Another edit was saved. Refresh this contact.",
    );
    return;
  }
  if (op === "call") {
    check(
      typeof b.note === "string" && b.note.trim() && b.note.length <= 3000,
      "Add a phone conversation note",
    );
    await batch([log(actor, "Phone call", id, b.note.trim())]);
    return;
  }
  if (op === "businessReview") {
    check(
      !b.revision || b.revision === c.revision,
      "Reopen the current contact before reviewing",
    );
    check(
      validEmail(c.email) &&
        !!c.source &&
        Date.parse(c.verified) <= Date.now() &&
        !c.block &&
        !c.last &&
        !c.contactedAddress &&
        !c.responded &&
        !c.claimed &&
        !c.paid &&
        c.tier === "free" &&
        !c.consent?.length &&
        !c.permissionWithdrawn &&
        c.stage !== 8 &&
        b.email === c.email &&
        typeof b.basis === "string" &&
        b.basis.trim().length >= 20 &&
        b.us === true,
      "Verify the saved US business address and document relevance, authority and source",
    );
    const now = Date.now();
    await batch([
      stmt(
        "INSERT OR REPLACE INTO crm_b2b VALUES(?,?,?,'US',?,?)",
        id,
        c.email,
        b.basis,
        now,
        now + 30 * day,
      ),
      log(
        actor,
        "US B2B review",
        id,
        JSON.stringify({ address: c.email, basis: b.basis }),
      ),
    ]);
    return;
  }
  if (op === "receipt") {
    check(Number.isInteger(b.cents) && b.cents > 0 && b.ref.trim());
    await batch([
      stmt(
        "INSERT INTO crm_payment VALUES(?,?,?,?,?)",
        "web:" + b.ref.trim(),
        id,
        Date.now(),
        b.cents,
        "website",
      ),
      log(actor, "Website payment", id, b.ref + " · " + b.cents + " cents"),
    ]);
    return;
  }
  if (op === "trial") {
    check(
      c.claimed &&
        !c.paid &&
        c.tier === "free" &&
        promo(cfg, d.trials.length) &&
        !c.trial,
      "Requires a claimed free listing and an available slot",
    );
    const now = Date.now(),
      expiry = now + cfg.days * day,
      key = randomUUID(),
      steps = cfg.templates.reminder;
    const jobs = [];
    if (b.remind && !reason({ ...c, trial: expiry }, "reminder")) {
      const spec = {
        sandbox: !live("reminder"),
        provider: channel("reminder").fingerprint,
        name: "Trial reminder · " + c.name,
        start: Math.max(now, expiry - 3 * day),
        steps: steps.slice(0, 1),
        f: { type: "reminder" },
        count: 1,
        address: config("OUTREACH_ADDRESS"),
        from: config("OUTREACH_FROM"),
      };
      jobs.push(
        stmt(
          "INSERT INTO crm_campaign VALUES(?,?,?,?)",
          key,
          "running",
          JSON.stringify(spec),
          now,
        ),
        stmt(
          "INSERT INTO crm_job(id,campaign,business,email,step,variant,due,state,snapshot) VALUES(?,?,?,?,?,?,?,?,?)",
          randomUUID(),
          key,
          id,
          c.email,
          0,
          "A",
          spec.start,
          "pending",
          JSON.stringify({
            ...c.places[0],
            name: c.name,
            profile: c.profile,
            owner: c.owner,
            trial: expiry,
            claimed: true,
          }),
        ),
        log(actor, "approve", id, JSON.stringify(spec), key),
      );
    }
    await batch([
      stmt(
        "INSERT INTO crm_trial VALUES(?,?,CASE WHEN (SELECT count(*) FROM crm_trial)< ? THEN ? ELSE NULL END)",
        id,
        now,
        cfg.slots,
        expiry,
      ),
      log(actor, "Trial enrollment requested", id, String(expiry)),
      ...jobs,
    ]);
    return;
  }
  if (op === "reply") {
    const j = await one(
      "SELECT * FROM crm_job WHERE business=? AND sent IS NOT NULL ORDER BY sent DESC LIMIT 1",
      [id],
    );
    check(j, "No message on record");
    await batch([
      stmt("UPDATE crm_job SET state='reply' WHERE id=?", j.id),
      stmt(
        "UPDATE crm_job SET state='stopped' WHERE business=? AND campaign=? AND state='pending'",
        id,
        j.campaign,
      ),
      log(actor, "reply", id, "Manual reply", j.campaign, j.id),
    ]);
    return;
  }
  if (op === "suppress") {
    check(c.email);
    await batch([
      stmt(
        "INSERT OR IGNORE INTO crm_block VALUES(?,?,?)",
        c.email,
        "manual",
        Date.now(),
      ),
      log(actor, "Suppressed", id),
    ]);
    return;
  }
  if (op === "test") {
    const p = match(c, b.f) || c.places[0];
    const sample = render(
      b.step,
      { ...c, ...p },
      home + "/test-only",
      config("OUTREACH_ADDRESS") || "[Business Mailing Address]",
      b.f.type === "membership" && promo(cfg, d.trials.length),
      b.variant,
    );
    await batch([log(actor, "Sandbox email", id, sample.subject)]);
    return sample;
  }
  check(false);
}
export async function dashboard(b, readOnly = false) {
  const [d, cfg, campaigns, jobs, events, traffic, sync] = await Promise.all([
    data(readOnly),
    readOnly ? defaults : settings(),
    readOnly ? [] : all("SELECT * FROM crm_campaign ORDER BY at DESC"),
    readOnly
      ? []
      : all(
          "SELECT id,business,campaign,sent,variant,step,state,due FROM crm_job ORDER BY sent",
        ),
    readOnly ? [] : all("SELECT event,job FROM crm_log WHERE job<>''"),
    all(
      "SELECT event,count(*) n FROM analytics_events WHERE automation=0 GROUP BY event ORDER BY n DESC LIMIT 12",
    ),
    readOnly
      ? { at: null }
      : one("SELECT max(at) at FROM crm_log WHERE event='Stripe sync'"),
  ]);
  const { contacts: cs, money, subs, trials } = d,
    f = b.f || { type: "membership" },
    reviewed = review(d, cfg, f);
  const rows = cs
    .filter((c) => match(c, f))
    .sort((a, b) =>
      f.sort === "score"
        ? b.score - a.score
        : f.sort === "revenue"
          ? b.revenue - a.revenue
          : f.sort === "next"
            ? (a.next || "z").localeCompare(b.next || "z")
            : f.type === "prospecting" && !f.sort
              ? priorityRank(a, f) - priorityRank(b, f) ||
                a.name.localeCompare(b.name)
              : a.name.localeCompare(b.name),
    );
  const active = subs.filter(
    (s) => s.status === "active" && ["enhanced", "featured"].includes(s.plan),
  );
  const byCity = {},
    byCategory = {};
  let mrr = 0;
  for (const s of active) {
    const pp = d.groups.get(s.business_slug)?.places || [];
    const p =
      pp.find(
        (x) => x.region === s.featured_region && x.trade === s.featured_trade,
      ) || pp[0];
    const price = s.plan === "featured" ? 99 : 29;
    mrr += price;
    for (const [obj, k] of [
      [byCity, p?.city || "Unassigned"],
      [byCategory, p?.category || "Unassigned"],
    ])
      obj[k] = (obj[k] || 0) + price;
  }
  const pay = money.filter((x) => x.kind === "membership"),
    payers = new Set(pay.map((x) => x.business)),
    sum = (xs) => xs.reduce((n, x) => n + x.cents, 0) / 100;
  const ratio = (n, total) =>
    total ? ((100 * n) / total).toFixed(1) + "%" : "—";
  const attributed = new Map(),
    history = new Map();
  for (const j of jobs)
    if (j.sent) {
      if (!history.has(j.business)) history.set(j.business, []);
      history.get(j.business).push(j);
    }
  for (const p of money) {
    const j = history
      .get(p.business)
      ?.findLast(
        (j) =>
          j.sent <= p.at &&
          p.at - j.sent <= 30 * day &&
          campaigns.some(
            (k) => k.id === j.campaign && JSON.parse(k.value).f.type === p.kind,
          ),
      );
    if (j) attributed.set(p.id, j.id);
  }
  const count = (e) =>
    new Set(events.filter((x) => x.event === e).map((x) => x.job)).size;
  const converted = trials.filter((t) =>
    pay.some((p) => p.business === t.id && p.at >= t.start),
  );
  const stats = {
    "Unique businesses": cs.length,
    "With email": cs.filter((c) => c.email).length,
    "Unique addresses": new Set(
      cs.filter((c) => validEmail(c.email)).map((c) => c.email),
    ).size,
    "Documented opt-in": readOnly
      ? "—"
      : cs.filter(
          (c) =>
            c.proof && c.bound === c.email && c.consent?.length && !c.block,
        ).length,
    "No website": cs.filter((c) => !c.website).length,
    "Broken · flagged": readOnly
      ? "—"
      : cs.filter((c) => c.issues?.includes("Broken website")).length,
    "Outdated · flagged": readOnly
      ? "—"
      : cs.filter((c) => c.issues?.includes("Outdated design")).length,
    Verified: cs.filter(
      (c) =>
        validEmail(c.email) && c.source && Date.parse(c.verified) <= Date.now(),
    ).length,
    "Eligible · directory": cs.filter((c) => !reason(c, "membership")).length,
    Unclaimed: cs.filter((c) => !c.claimed).length,
    Claimed: cs.filter((c) => c.claimed).length,
    Sent: jobs.filter((j) => j.sent).length,
    Delivered: count("delivered"),
    Bounced: count("bounced"),
    Replies: count("reply"),
    Unsubscribed: d.blocked.filter((x) => x.reason === "unsubscribe").length,
    "Active trials": trials.filter(
      (t) => t.expiry > Date.now() && !d.groups.get(t.id)?.paid,
    ).length,
    Enhanced: active.filter((s) => s.plan === "enhanced").length,
    Featured: active.filter((s) => s.plan === "featured").length,
    "MRR · list price": "$" + mrr,
    "ARR · projected": "$" + mrr * 12,
  };
  if (readOnly)
    for (const k of [
      "Eligible · directory",
      "Sent",
      "Delivered",
      "Bounced",
      "Replies",
      "Unsubscribed",
      "Active trials",
    ])
      stats[k] = "—";
  const metrics = {
    "Paid invoices · gross": sync.at
      ? "$" + sum(pay).toFixed(2)
      : "Sync required",
    "Website receipts":
      "$" + sum(money.filter((p) => p.kind === "website")).toFixed(2),
    Cancellations: subs.filter((s) => s.status === "canceled").length,
    "Directory → paid": sync.at
      ? ratio(cs.filter((c) => payers.has(c.id)).length, cs.length)
      : "—",
    "Trial → paid": sync.at ? ratio(converted.length, trials.length) : "—",
    "CAC · recorded spend":
      cfg.cost != null && payers.size
        ? "$" + (cfg.cost / payers.size).toFixed(2)
        : "—",
    "Lifetime gross / payer": payers.size
      ? "$" + (sum(pay) / payers.size).toFixed(2)
      : "—",
  };
  if (readOnly) metrics["Website receipts"] = "—";
  const reports = campaigns.map((k) => {
    const spec = JSON.parse(k.value),
      set = jobs.filter((j) => j.campaign === k.id);
    const report = (arr) => {
      const ids = new Set(arr.map((j) => j.id)),
        sent = new Set(arr.filter((j) => j.sent).map((j) => j.business));
      const payments = money.filter((p) => ids.has(attributed.get(p.id)));
      return {
        recipients: sent.size,
        replies: events.filter((e) => ids.has(e.job) && e.event === "reply")
          .length,
        conversion: ratio(
          new Set(payments.map((p) => p.business)).size,
          sent.size,
        ),
        gross: sum(payments),
      };
    };
    return {
      ...spec,
      state: k.state,
      id: k.id,
      ...report(set),
      A: report(set.filter((j) => j.variant === "A")),
      B: report(set.filter((j) => j.variant === "B")),
      pending: set.filter((j) => ["pending", "sending"].includes(j.state))
        .length,
      failed: set.filter((j) => j.state === "failed").length,
    };
  });
  const pick = (c) =>
    c && {
      ...c,
      revenue: readOnly ? null : c.revenue,
      reason: readOnly ? "Read only" : reason(c, f.type),
    };
  const start = b.page * 40 || 0;
  const selected = d.groups.get(b.selected);
  const timeline =
    !readOnly && b.selected
      ? await all(
          "SELECT at,event,detail,actor FROM crm_log WHERE business=? ORDER BY at DESC LIMIT 100",
          [b.selected],
        )
      : [];
  return {
    cfg,
    readOnly,
    version: hash(cfg),
    stats,
    metrics,
    traffic,
    sync: sync.at,
    byCity,
    byCategory,
    reports,
    series: money.map(({ at, cents }) => [at, cents]),
    trials: trials.map((t) => ({
      ...t,
      converted: converted.includes(t),
      name: d.groups.get(t.id)?.name,
    })),
    bavimail: {
      sender: bavimailSender,
      available: !readOnly && canConnectBavimail(),
    },
    provider: channel(f.type).label,
    providerReady: channel(f.type).ready,
    live: !!live(f.type),
    automation: readOnly ? null : await summary(cfg,live("prospecting",central().campaign),d),
    restricted: !!releaseId(),
    releaseReady: !!releaseId() && live("prospecting", releaseId()),
    address: config("OUTREACH_ADDRESS"),
    tested: config("CRM_TRIALS") === "tested",
    offer: reviewed.offer,
    preparation: !readOnly && f.type === "prospecting"
      ? await prospectView(d, cfg, f) : null,
    rows: rows.slice(start, start + 40).map(pick),
    total: rows.length,
    selected: pick(selected),
    timeline,
    research:
      !readOnly && f.type === "prospecting"
        ? (
            await all(
              "SELECT at,detail FROM crm_log WHERE event='Market research' ORDER BY at DESC LIMIT 100",
            )
          ).map((r) => ({ at: r.at, ...JSON.parse(r.detail) }))
        : [],
    audience: {
      count: reviewed.list.length,
      skipped: reviewed.skipped,
      duplicates: reviewed.duplicates,
      digest: reviewed.digest,
      sample: reviewed.list.slice(0, 200).map((x) => ({
        id: x.id,
        name: x.name,
        owner: x.owner,
        slug: x.slug,
        city: x.city,
        category: x.category,
        profile: x.profile,
        proposal: x.proposal,
        trial: x.trial,
      })),
    },
    options: {
      city: [...new Set(cs.flatMap((c) => c.places.map((p) => p.city)))].sort(),
      state: [
        ...new Set(cs.flatMap((c) => c.places.map((p) => p.state))),
      ].sort(),
      category: [...categories.values()].sort(),
    },
  };
}

function scheduleAvailable() {
  return config("CRM_ENABLED") === "true" && config("VERCEL_ENV") === "production" &&
    config("CRON_SECRET").length >= 32;
}
async function dailyEnabled() {
  if (!scheduleAvailable()) return false;
  const row = await one("SELECT value FROM crm_config WHERE id=3");
  return !row || JSON.parse(row.value).enabled === true;
}

async function pipeline(d, f) {
  check(f?.type === "prospecting" && !f.ids && !f.id, "Choose a prospecting market");
  const [history, queued] = await Promise.all([
    all("SELECT at,detail FROM crm_log WHERE event=? AND at>?", [siteEvent, Date.now() - 14 * day]),
    all(`SELECT j.business,j.email FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id
      WHERE c.state IN ('draft','running','paused') AND j.state IN ('pending','sending')`),
  ]);
  return prospects(d, f, history, queued);
}

async function prospectView(d, cfg, f) {
  const { ready, pending, holds, excluded } = await pipeline(d, f);
  const ch = channel("prospecting");
  return {
    filters: f, ready, pending: pending.length, holds: holds.slice(0, 40), holdCount: holds.length,
    excluded, scheduled: scheduleAvailable(), enabled: await dailyEnabled(),
    digest: hash([f, ready, cfg.templates.prospecting, config("OUTREACH_ADDRESS"),
      ch.fingerprint, live("prospecting")]),
  };
}

async function prepareProspects(d, f, actor) {
  const { pending } = await pipeline(d, f);
  const results = await checkSites(pending);
  if (results.length)
    await batch(results.map((r) => log(actor, siteEvent, r.id, r.detail)));
  return { checked: results.length };
}

// This scheduler only researches public sites. It cannot record reviews,
// create jobs, approve campaigns, or call a delivery provider.
export async function dailyPreparation() {
  if (!(await dailyEnabled())) return { checked: 0 };
  if (automatic()) {
    if (!central().research) return {checked:0};
    const cfg = await settings();
    if (!matchesPolicy(cfg,await enrollment()) || !live("prospecting",central().campaign)) return {checked:0};
    return research(await data(),log);
  }
  const id = "prospecting-daily-" + new Date().toISOString().slice(0, 10);
  const [lock] = await batch([log("scheduler", "Daily preparation", "", "", "", "", id)]);
  if (!lock.rowsAffected) return { checked: 0 };
  return prepareProspects(await data(), firstMarket, "scheduler");
}

async function prospectDraft(b, actor, d, cfg) {
  check(b.confirmed === true, "Confirm each selected business and mailbox first.");
  const view = await prospectView(d, cfg, b.f);
  check(view.digest === b.digest, "Details changed. Refresh and review the updated list.");
  const now = Date.now();
  const rows = reviewedContacts(d, view.ready, b.ids, now);
  const changes = new Map(rows.map(({ c }) => [c.id, c]));
  const selected = { ...d, contacts: d.contacts.map((c) => changes.get(c.id) || c) };
  const f = { type: "prospecting", state: "FL", priority: !!b.f.priority,
    city: b.f.city || "", category: b.f.category || "", ids: b.ids };
  const plan = review(selected, cfg, f);
  check(plan.list.length === rows.length, "Check for duplicate or excluded addresses.");
  const edits = rows.flatMap(({ c, edited, old, item }) => [
    // A changed overlay violates the non-null constraint, rolling back the
    // entire batch, including reviews, jobs and the draft.
    stmt(`INSERT INTO crm_contact(id,value) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET
      value=CASE WHEN crm_contact.value=? THEN excluded.value ELSE NULL END`,
      c.id, JSON.stringify(edited), JSON.stringify(old)),
    stmt(`INSERT OR REPLACE INTO crm_b2b VALUES(?,?,?,'US',?,?)`,
      c.id, c.email, c.b2b.basis, now, c.b2b.expires),
    stmt("INSERT INTO crm_log VALUES(?,?,?,?,?,?,?,?)",
      "batch-review-" + hash([item.key, item.at]), now, actor, c.id, "", "", "US B2B review",
      JSON.stringify({ address: c.email, source: c.source, verified: c.verified,
        basis: c.b2b.basis, method: "Confirmed batch", evidenceAt: item.at })),
  ]);
  const name = [f.city || "Florida", f.category || "businesses", "introductions",
    new Date(now).toISOString().slice(0, 10)].join(" · ");
  return saveDraft({ f, start: now + day, name, digest: plan.digest }, actor, selected, cfg, edits);
}

// The next scheduled run is 15:00 UTC. No interval or date is a substitute
// for approval. A late approval simply targets the following run.
function nextRun(now = Date.now()) {
  if (automatic()) return nextMorning(now);
  const today = Math.floor(now / day) * day + 15 * 3600000;
  return today > now ? today : today + day;
}
async function checkSender() {
  const { events } = await testStatus(config("ADMIN_EMAIL"));
  check(["accepted","delivered","reply","unsubscribe","stopped"].every(k=>events[k]) &&
    !["bounced","failed","complained","suppressed","unknown"].some(k=>events[k]),
    "Check your latest private inbox test.");
  try {
    await bavimailMailbox();
  } catch {
    throw new RangeError("Check the Bavimail inbox and reply connection before approval.");
  }
}

async function validateThree(row, d, cfg) {
  const s = JSON.parse(row.value);
  check(s.f.type === "prospecting" && s.count === 3 && s.steps.length === 1 &&
    s.f.ids?.length === 3 && new Set(s.f.ids).size === 3 &&
    +s.steps[0][0] === 0 && s.steps[0][1] === subject && !s.steps[0][4] &&
    s.address === config("OUTREACH_ADDRESS") && s.from === bavimailSender &&
    s.provider === channel("prospecting").fingerprint &&
    hash(s.steps) === hash(cfg.templates.prospecting), "Check the saved sender, mailing address and copy.");
  const plan = review(d, cfg, s.f);
  check(plan.digest === s.digest && plan.list.length === 3 &&
    new Set(plan.list.map(c=>c.email)).size === 3, "One or more reviewed contacts changed.");
  const jobs = await all("SELECT * FROM crm_job WHERE campaign=? ORDER BY email", [row.id]);
  check(jobs.length === 3 && jobs.every(j => {
    const c = plan.list.find(x=>x.id===j.business);
    const saved = JSON.parse(j.snapshot);
    return c && c.email === j.email && c.state === "FL" && c.b2b.reviewed === saved.reviewed &&
      c.b2b.expires > nextRun() && j.step === 0 && j.state === "pending" && !j.attempts &&
      !j.sent && !j.provider && j.variant === "A" &&
      ["name","id","owner","profile","city","category","slug","proposal","claimed","trial"]
        .every(k => c[k] === saved[k]);
  }), "Review the three original recipients again. The saved details or eligibility changed.");
  return jobs;
}

// Invoked only by the operator's explicit release command. No web action can
// select its audience, create a live copy, approve it, or unpause it here.
export async function stageFirstBatch() {
  const id = releaseId();
  check(id && live("prospecting", id), "Delivery setup is incomplete.");
  const cfg = await settings();
  check(cfg.paused === true, "Pause delivery before staging.");
  const existing = await one("SELECT * FROM crm_campaign WHERE id=?", [id]);
  if (existing) {
    const copy = JSON.parse(existing.value);
    check(existing.state === "draft" && copy.firstBatch && copy.sandbox === false,
      "Release already used. No additional copy created.");
    await validateThree(existing, await data(), cfg);
    return { count: 3, sandbox: false };
  }
  const sources = await all(`SELECT id,value FROM crm_campaign WHERE state='draft'
    AND json_extract(value,'$.sandbox')=1 AND json_extract(value,'$.f.type')='prospecting'
    AND json_extract(value,'$.count')=3`);
  const original = sources.find(r =>
    createHash("sha256").update(r.id+"|"+r.value).digest("hex") === config("B2B_PILOT"));
  check(original, "Original three-person draft unavailable.");
  await checkSender();
  const d = await data();
  const jobs = await validateThree(original, d, cfg);
  const f = { ...JSON.parse(original.value).f, firstBatch: id };
  const { digest } = review(d, cfg, f);
  const guard = stmt(`INSERT INTO crm_log(id,at,actor,campaign,event,detail)
    VALUES(?,CASE WHEN EXISTS(SELECT 1 FROM crm_campaign WHERE id=? AND state='draft' AND value=?)
    AND NOT EXISTS(SELECT 1 FROM crm_config WHERE id=1 AND json_extract(value,'$.paused') IS NOT 1)
    AND NOT EXISTS(SELECT 1 FROM crm_job j JOIN crm_campaign c ON j.campaign=c.id
      WHERE json_extract(c.value,'$.sandbox')=0 AND c.state IN ('running','paused','draft')
      AND j.state IN ('pending','sending')) THEN ? ELSE NULL END,?,?,?,?)`,
    "staged:"+id, original.id, original.value, Date.now(), "release", id, "Prepared first live draft", "3 reviewed introductions");
  const result = await saveDraft({ f, start:nextRun(), name:"First live introductions", digest },
    "release", d, cfg, [guard], id);
  check(!result.sandbox && result.count === jobs.length, "Check the release settings.");
  return result;
}

async function firstBatchAction(b, actor, cfg) {
  const id = releaseId();
  check(id && b.id === id && actor.toLowerCase() === config("ADMIN_EMAIL").toLowerCase() &&
    live("prospecting", id), "Live delivery is unavailable.");
  const row = await one("SELECT * FROM crm_campaign WHERE id=? AND state='draft'", [id]);
  check(row, "This draft is no longer awaiting approval.");
  const spec = JSON.parse(row.value);
  check(spec.firstBatch && !spec.sandbox && spec.f.firstBatch === id);
  const jobs = await validateThree(row, await data(), cfg);
  const digest = hash([row.value,jobs.map(j=>[j.id,j.email,j.snapshot]),cfg]);
  if (b.op === "previewFirst") {
    const messages = jobs.map(j => ({
      recipient: j.email, name: JSON.parse(j.snapshot).name,
      ...render(spec.steps[0], JSON.parse(j.snapshot), home + "/api/outreach/unsubscribe?t=PREVIEW",
        spec.address, null, j.variant),
    }));
    await batch([stmt("INSERT OR REPLACE INTO crm_review VALUES(?,?,?,?)", id, actor, digest, Date.now()),
      log(actor, "Previewed three introductions", "", digest, id)]);
    return { messages, digest, from:spec.from };
  }
  check(b.op === "approveFirst" && b.confirm === true && b.digest === digest &&
    await one("SELECT 1 FROM crm_review WHERE campaign=? AND actor=? AND digest=?", [id, actor, digest]),
    "Preview all three current messages before approving.");
  await checkSender();
  const due = nextRun();
  // Guard against a stale preview, emergency stop, concurrent edit or cancellation.
  // NOT NULL constraints roll back the whole transaction on a lost race.
  await batch([
    stmt(`INSERT INTO crm_log(id,at,actor,campaign,event,detail)
      VALUES (?,CASE WHEN EXISTS(SELECT 1 FROM crm_review r WHERE campaign=? AND actor=? AND digest=?
       AND NOT EXISTS(SELECT 1 FROM crm_log l WHERE l.event='Emergency stop' AND l.at>=r.at))
       AND (SELECT count(*) FROM crm_job j JOIN crm_b2b b ON b.business=j.business AND b.address=j.email
        WHERE j.campaign=? AND j.state='pending' AND j.attempts=0 AND b.expires>?
        AND b.reviewed=json_extract(j.snapshot,'$.reviewed')
        AND NOT EXISTS(SELECT 1 FROM crm_block s WHERE s.email=j.email))=3
       THEN ? ELSE NULL END,?,?,'approve',?)`,
      "approved:"+id, id, actor, digest, id, due, Date.now(), actor, id, digest),
    stmt(`UPDATE crm_campaign SET state=CASE WHEN state='draft' AND value=? THEN 'running' ELSE NULL END,
      value=? WHERE id=?`, row.value, JSON.stringify({...spec,start:due}), id),
    stmt("UPDATE crm_job SET due=? WHERE campaign=?", due, id),
    stmt(`INSERT INTO crm_config(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET
      value=CASE WHEN crm_config.value=? THEN excluded.value ELSE NULL END`,
      JSON.stringify({...cfg,paused:false}), originals.get(cfg) ?? JSON.stringify(cfg)),
  ]);
  return { due };
}

// Invoked once through the explicit production release command. A new deploy,
// an admin page load or a retry can never clear an emergency stop.
export async function activateAutomatic() {
  const cfg = await settings();
  const policy = { version:automaticPolicy, digest:policyDigest(cfg), at:Date.now() };
  check(automatic() && live("prospecting",central().campaign) && matchesPolicy(cfg,policy),
    "Check provider settings and daily policy.");
  const prior = await enrollment();
  if (prior.digest) {
    check(matchesPolicy(cfg,prior) && !cfg.paused, "Already configured. Check settings.");
    return;
  }
  check(!cfg.paused, "Delivery paused during activation.");
  await checkSender();
  const pilot = await one("SELECT state,value FROM crm_campaign WHERE id=?",[releaseId()]);
  check(pilot && JSON.parse(pilot.value).firstBatch &&
    hash(JSON.parse(pilot.value).steps)===hash(cfg.templates.prospecting) &&
    JSON.parse(pilot.value).address===config("OUTREACH_ADDRESS") &&
    JSON.parse(pilot.value).from===bavimailSender, "Check the original introduction.");
  check(!await one("SELECT 1 FROM crm_job WHERE state='sending' OR (attempts>0 AND sent IS NULL AND state='pending') LIMIT 1"),
    "Reconcile unfinished deliveries.");
  // Only running, explicitly approved pilot jobs can continue, under the same cap.
  // An unapproved test or pilot remains separate from this authorization.
  const saved = JSON.stringify({...cfg, limit:Math.min(cfg.limit,maximum)});
  await batch([
    stmt("INSERT INTO crm_config(id,value) VALUES(4,?)",JSON.stringify(policy)),
    stmt(`INSERT INTO crm_config(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET
      value=CASE WHEN crm_config.value=? THEN excluded.value ELSE NULL END`,
      saved, originals.get(cfg) ?? JSON.stringify(cfg)),
    stmt("INSERT INTO crm_config(id,value) VALUES(3,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value",
      JSON.stringify({enabled:true})),
    log("release","Automatic introductions enabled","",automaticPolicy,"","","fl-automatic-activation"),
  ]);
}
