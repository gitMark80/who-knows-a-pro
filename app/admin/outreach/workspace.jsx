"use client";
import Preparation from "./preparation";
import SimpleOutreach from "./simple";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  brand,
  firstMarket,
  introductionNote,
  focusCities,
  focusCategories,
  stages,
  manual,
  render,
  match,
  home,
} from "@/lib/outreach/model.mjs";
import "./workspace.css";
const pages = [
  "Overview",
  "Business Contacts",
  "Email Campaigns",
  "Email Templates",
  "Automation",
  "Sales Pipeline",
  "Website Development Leads",
  "Analytics",
  "Settings",
  "Prospecting",
];
const initial = { type: "membership" };
const date = (n) => (n ? new Date(n).toLocaleString() : "—");
const usd = (n) =>
  n == null
    ? "—"
    : Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
async function api(b) {
  const r = await fetch("/api/outreach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  if (r.status === 403) throw Error("Sign in at /admin");
  if (["csv", "audit"].includes(b.op) && r.ok) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = b.op === "audit" ? "directory-audit.csv" : "contacts.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  const x = await r.json();
  if (!r.ok) throw Error(x.error);
  return x;
}
function Bavimail({ connection, run }) {
  const [result, setResult] = useState(null);
  const pending = result?.status === "pending_verification";
  const active = result?.status === "active";
  return (
    <article>
      <h2>Bavimail replies</h2>
      <strong>{connection.sender}</strong>
      <p>
        Read replies in Bavimail. The CRM records matching replies and stops
        follow-ups for that campaign. Connecting leaves Gmail and sending
        settings unchanged.
      </p>
      {!connection.available ? (
        <small>
          Connection checks require the production CRM and its private API key.
        </small>
      ) : (
        <>
          <div className="o-row">
            <button onClick={() => run({ op: "bavimailCheck" }, setResult)}>
              Check connection
            </button>
            {(result?.status === "missing" || pending) && (
              <button
                className="primary"
                onClick={() => run({ op: "bavimailConnect" }, setResult)}
              >
                {pending ? "Retry verification" : "Connect replies"}
              </button>
            )}
          </div>
          {result && (
            <div role="status">
              <strong>
                {active
                  ? "Reply connection active"
                  : pending
                    ? "Verification pending"
                    : result.status === "missing"
                      ? "Inbox verified"
                      : "Webhook disabled"}
              </strong>
              <p>
                {active
                  ? "Bavimail reports an active webhook. Confirm with a controlled reply before enabling a campaign."
                  : pending
                    ? "Check again in a minute. Retry verification if it is still pending."
                    : result.status === "missing"
                      ? "Connect replies to register a signed webhook for replies, delivery, failures, bounces and complaints."
                      : "Review the webhook in Bavimail."}
              </p>
              {!result.mailFrom && (
                <p>
                  Return path verification is pending. Delivery stays blocked.
                </p>
              )}
              {result.signature && (
                <p>
                  Remove the extra inbox signature in Bavimail before sending
                  approved copy.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </article>
  );
}
function SelfTest({ paused }) {
  const [test, setTest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, confirm] = useState(false);
  const lock = useRef(false);
  useEffect(() => {
    let current = true;
    api({ op: "selfTestStatus" })
      .then((x) => {
        if (current) setTest(x);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, []);
  async function submit(send) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    confirm(false);
    try {
      setTest(
        await api(
          send
            ? {
                op: "sendSelfTest",
                requestId: crypto.randomUUID(),
                confirm: true,
              }
            : { op: "selfTestStatus" },
        ),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  const events = test?.events || {};
  const failure = events.bounced
    ? "Bounced"
    : events.complained
      ? "Complaint received"
      : events.failed
        ? "Delivery failed"
        : "";
  return (
    <article className="o-self" aria-busy={busy}>
      <h2>Test your inbox</h2>
      <p>
        Send one real email with the first saved membership template and a
        sample Pensacola business. No contacts or follow-ups are added.
      </p>
      {test && (
        <div className="o-self-to">
          <small>Only recipient · signed-in administrator</small>
          <strong>{test.email}</strong>
        </div>
      )}
      {!paused ? (
        <p>Pause campaign delivery before testing.</p>
      ) : confirming ? (
        <div>
          <p>
            Send one real email to <strong>{test.email}</strong> now? Campaigns
            will stay paused.
          </p>
          <div className="o-row">
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => submit(true)}
            >
              Send one test
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => confirm(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="primary"
          disabled={!test || busy || !!events.bounced || !!events.complained}
          onClick={() => confirm(true)}
        >
          Send Test Email to Myself
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <div role="status">
        {busy && <p>Checking test status…</p>}
        {test?.requested && (
          <>
            <h3>Latest test</h3>
            <small>{date(test.requested)}</small>
            <p>
              {failure ||
                (events.delivered
                  ? "Bavimail confirmed delivery."
                  : events.accepted
                    ? "Bavimail accepted the email. Delivery confirmation is pending."
                    : "Delivery is unconfirmed. Check your inbox and Bavimail before sending another test.")}
            </p>
            {events.accepted && (
              <>
                <ul>
                  <li>
                    {events.reply ? "Reply matched" : "Waiting for a reply"}
                  </li>
                  <li>
                    {events.unsubscribe
                      ? "Test unsubscribe confirmed"
                      : "Unsubscribe link untested"}
                  </li>
                  <li>
                    {events.stopped
                      ? "Follow-up stop rule triggered"
                      : "Follow-up stop rule untested"}
                  </li>
                </ul>
                {!failure && (!events.reply || !events.unsubscribe) && (
                  <p>
                    {!events.reply &&
                      (test.gmailReplyEnabled
                        ? "Reply to the original test from your admin address or your linked Gmail account. "
                        : "Reply to the original test from your admin address. ")}
                    {!events.unsubscribe &&
                      "Use the unsubscribe link in the original email. Your preferences will stay unchanged. "}
                    Tap Refresh test status to check the result.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
      {(test?.requested || error) && (
        <button type="button" disabled={busy} onClick={() => submit(false)}>
          Refresh test status
        </button>
      )}
    </article>
  );
}
function Grid({ values }) {
  return (
    <div className="o-grid">
      {Object.entries(values).map(([k, v]) => (
        <article key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </article>
      ))}
    </div>
  );
}
function Input({ title, value, on, type = "text", ...props }) {
  return (
    <label>
      {title}
      <input
        {...props}
        type={type}
        value={value ?? ""}
        onChange={(e) =>
          on(
            type === "number" && e.target.value !== ""
              ? Number(e.target.value)
              : e.target.value,
          )
        }
      />
    </label>
  );
}
function Select({ title, value, on, options, any = false }) {
  return (
    <label>
      {title}
      <select value={value ?? ""} onChange={(e) => on(e.target.value)}>
        {any && <option value="">All</option>}
        {options.map((x) =>
          Array.isArray(x) ? (
            <option key={x[0]} value={x[0]}>
              {x[1]}
            </option>
          ) : (
            <option key={x}>{x}</option>
          ),
        )}
      </select>
    </label>
  );
}
function Area({ title, value, on, rows = 4 }) {
  return (
    <label>
      {title}
      <textarea
        rows={rows}
        value={value || ""}
        onChange={(e) => on(e.target.value)}
      />
    </label>
  );
}
function Tick({ title, value, on }) {
  return (
    <label className="o-tick">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => on(e.target.checked)}
      />
      {title}
    </label>
  );
}
function Chart({ series }) {
  const [period, set] = useState("Month"),
    bars = {};
  for (const [at, cents] of series) {
    const d = new Date(at);
    if (period === "Week")
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const k = d
      .toISOString()
      .slice(0, period === "Year" ? 4 : period === "Month" ? 7 : 10);
    bars[k] = (bars[k] || 0) + cents / 100;
  }
  return (
    <article>
      <h2>Recorded gross receipts</h2>
      <Select
        title="UTC periods · most recent 24 with payments"
        value={period}
        options={["Day", "Week", "Month", "Year"]}
        on={set}
      />
      {series.length ? (
        Object.entries(bars)
          .slice(-24)
          .map(([k, v]) => (
            <div key={k} className="o-bar">
              <span>{k}</span>
              <i
                style={{
                  width: (100 * v) / Math.max(...Object.values(bars)) + "%",
                }}
              />
              {usd(v)}
            </div>
          ))
      ) : (
        <p>No receipts recorded.</p>
      )}
    </article>
  );
}
function Contact({ c, d, run, close, f }) {
  const [note, setNote] = useState(""),
    [basis, setBasis] = useState(() => f.type === "prospecting" ? introductionNote(c, match(c, f)) : ""),
    [us, setUS] = useState(false);

  const [v, set] = useState(c),
    [ref, reference] = useState(""),
    [amount, paid] = useState(0),
    [remind, reminder] = useState(false);
  const edit = (k) => (x) => set({ ...v, [k]: x });
  function list(k, x) {
    return (
      <Tick
        key={x}
        title={x}
        value={v[k]?.includes(x)}
        on={(ok) =>
          edit(k)(
            ok ? [...(v[k] || []), x] : (v[k] || []).filter((t) => t !== x),
          )
        }
      />
    );
  }
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close}>
      <div className="o-row">
        <h2>{c.name}</h2>
        <button onClick={close}>Close</button>
      </div>
      <a href={c.profile} target="_blank" rel="noreferrer">
        View public profile ↗
      </a>{" "}
      · {c.tier} · {c.claimed ? "Claimed" : "Unclaimed"} ·{" "}
      {usd(c.revenue == null ? null : c.revenue / 100)} gross
      <p>
        {c.places
          .map((p) => p.city + ", " + p.state + " / " + p.category)
          .join(" · ")}
      </p>
      <p>
        {c.website || "No listed website"} · Last sent {date(c.last)}
      </p>
      <div className="o-grid">
        {[
          "owner",
          "phone",
          "email",
          "source",
          "verified",
          "next",
          "potential",
          "quote",
        ].map((k, i) => (
          <Input
            key={k}
            title={
              [
                "Contact name",
                "Phone",
                "Email",
                "Source URL",
                "Verified on",
                "Follow up",
                "Potential MRR ($)",
                "Website quote ($)",
              ][i]
            }
            value={k === "verified" ? v[k]?.slice(0, 10) : v[k]}
            type={
              i > 5 ? "number" : i > 3 ? "date" : i === 2 ? "email" : "text"
            }
            on={edit(k)}
          />
        ))}
        <Select
          title="Sales stage"
          options={stages.map((s, i) => [i, s])}
          on={(n) => edit("stage")(+n)}
          value={v.stage}
        />
      </div>
      {f.type === "prospecting" && (
        <article>
          <h3>Personalized introduction</h3>
          <Preview
            step={d.cfg.templates.prospecting[0]}
            c={{ ...c, ...match(c, f) }}
            d={d}
            f={f}
            run={run}
          />
          <p>
            Business prospecting requires a separate approved provider. This
            review does not grant marketing consent.
          </p>
          {c.b2b && (
            <p>
              Last review · {c.b2b.basis} · expires {date(c.b2b.expires)}
            </p>
          )}
          <Area
            title="Business relevance, lawful basis, source and provider policy reviewed"
            value={basis}
            on={setBasis}
          />
          <Tick
            title="I verified the saved address, US business jurisdiction, vendor policy and mailbox permission for this introduction"
            value={us}
            on={setUS}
          />
          <button
            disabled={!us || basis.trim().length < 20 || !c.email || d.readOnly}
            onClick={() =>
              run(
                {
                  op: "businessReview",
                  revision: c.revision,
                  id: c.id,
                  email: c.email,
                  basis,
                  us,
                },
                close,
              )
            }
          >
            Record B2B review
          </button>
        </article>
      )}
      <details open={f.type === "prospecting"}>
        <summary>Phone conversations</summary>
        <Area
          title="Call outcome, next step and permission discussed"
          value={note}
          on={setNote}
          rows={3}
        />
        <button
          disabled={d.readOnly || !note.trim()}
          onClick={() => run({ op: "call", id: c.id, note }, () => setNote(""))}
        >
          Log call
        </button>
        <small>
          A call note alone does not opt anyone in. Record affirmative
          permission below.
        </small>
      </details>
      <h3>Consent · {c.reason || "Eligible"}</h3>
      <Area
        title="Document permission, date, jurisdiction and evidence for this address"
        value={v.proof}
        on={edit("proof")}
        rows={2}
      />
      <div className="o-row">
        {[
          "membership",
          ...(c.ownerVerified ? ["updates"] : []),
          "website",
          "reminder",
        ].map((x) => list("consent", x))}
      </div>
      {!c.ownerVerified && (
        <small>
          Membership updates require the owner’s optional selection during
          account verification.
        </small>
      )}
      <Area
        title="Internal notes and conversation history"
        value={v.notes}
        on={edit("notes")}
      />
      <h3>Website opportunity · {c.score}/100</h3>
      <p>
        Automatic · {c.auto.join(", ") || "No flags"}. Missing site, social only
        or broken +50 each. Other flags +15 each. Maximum 100.
      </p>
      <div className="o-row">{manual.map((x) => list("issues", x))}</div>
      <div className="o-row">
        {Object.entries(d.cfg.prices).map(([k, n]) => (
          <button
            key={k}
            onClick={() =>
              set({
                ...v,
                quote: Number(v.quote || 0) + (k.includes("monthly") ? 0 : n),
                proposal:
                  (v.proposal || "For " + c.name + "\n") +
                  k +
                  " · " +
                  usd(n) +
                  "\n",
              })
            }
          >
            {k} +{usd(n)}
          </button>
        ))}
      </div>
      <Area
        title="Proposal · shared only via [Proposal] in a website campaign"
        on={edit("proposal")}
        value={v.proposal}
      />
      <div className="o-row">
        <button
          className="primary"
          disabled={d.readOnly}
          onClick={() => run({ op: "contact", id: c.id, value: v }, close)}
        >
          Save contact
        </button>
        <button
          onClick={() =>
            confirm("Permanently suppress this saved address?") &&
            run({ op: "suppress", id: c.id }, close)
          }
        >
          Suppress address
        </button>
      </div>
      <h3>Founding program</h3>
      {c.trial ? (
        <p>Trial ends {date(c.trial)}</p>
      ) : (
        <>
          <Tick
            title="Approve one reminder using the saved reminder template, if opted in"
            value={remind}
            on={reminder}
          />
          <button
            disabled={!d.cfg.offer || !c.claimed || c.paid}
            onClick={() =>
              confirm("Confirm participation and grant Enhanced access?") &&
              run({ op: "trial", id: c.id, remind }, close)
            }
          >
            Enroll for {d.cfg.days} days
          </button>
        </>
      )}
      <h3>Record a received website payment</h3>
      <div className="o-row">
        <Input title="Receipt reference" value={ref} on={reference} />
        <Input type="number" title="USD collected" value={amount} on={paid} />
        <button
          onClick={() =>
            run(
              { op: "receipt", ref, cents: Math.round(amount * 100), id: c.id },
              close,
            )
          }
        >
          Record receipt
        </button>
      </div>
      {c.last && (
        <button onClick={() => run({ op: "reply", id: c.id }, close)}>
          Record reply and stop latest sequence
        </button>
      )}
      <h3>Activity</h3>
      {d.timeline.map((x, i) => (
        <details key={i}>
          <summary>
            {date(x.at)} · {x.event} · {x.actor}
          </summary>
          <pre>{x.detail}</pre>
        </details>
      ))}
    </dialog>
  );
}
function Preview({ step, c, d, f, run }) {
  const [variant, set] = useState("A"),
    [test, output] = useState(null);
  if (!c || !step) return <p>Choose a business for a preview.</p>;
  const x = render(
    step,
    c,
    home + "/test-only",
    d.address || "[Business Mailing Address]",
    d.offer,
    variant,
  );
  return (
    <article>
      <h3>{brand}</h3>
      <Select
        title="Subject variant"
        options={step[4] ? ["A", "B"] : ["A"]}
        value={variant}
        on={set}
      />
      <strong>{x.subject}</strong>
      <iframe
        title="Email preview"
        sandbox=""
        srcDoc={
          "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'\"><style>body{font:15px/1.6 Arial;color:#142c4c;overflow-wrap:anywhere}</style>" +
          x.html
        }
      />
      <details>
        <summary>Plain text</summary>
        <pre>{x.text}</pre>
      </details>
      <button
        onClick={() => run({ op: "test", id: c.id, f, step, variant }, output)}
      >
        Send to local test inbox
      </button>
      {test && (
        <details open>
          <summary>Sandbox only · {test.subject}</summary>
          <pre>{test.text}</pre>
        </details>
      )}
    </article>
  );
}
function Editor({ d, f, run, tab }) {
  const [cfg, set] = useState(d.cfg),
    [version] = useState(d.version),
    [index, choose] = useState(0),
    [sample, pick] = useState("");
  async function suggest() {
    if (
      !window.LanguageModel ||
      (await window.LanguageModel.availability()) !== "available"
    ) {
      alert(
        "An installed on-device language model is required. No contact data was sent.",
      );
      return;
    }
    const model = await window.LanguageModel.create();
    try {
      const choice = await model.prompt(
        "Choose the clearest greeting for a local business email. Return only a digit. 1 = address the team. 2 = address the business contact. 3 = mention the city. A contact name is recorded: " +
          Boolean(x?.owner) +
          ". City is recorded: " +
          Boolean(x?.places.length),
      );
      const greeting = {
        1: "Hello [Business Name] Team,",
        2: "Hi [Owner Name],",
        3: "Greetings to [Business Name] in [City],",
      }[choice.trim()];
      if (greeting)
        change(
          2,
          greeting +
            "\n\n" +
            step[2].replace(/^(Hi |Hello |Greetings )[^\n]+\n+/, ""),
        );
      else alert("No valid suggestion returned.");
    } finally {
      model.destroy();
    }
  }
  const steps = cfg.templates[f.type],
    step = steps[index] || steps[0];
  function edit(k, v) {
    set({ ...cfg, [k]: v });
  }
  function change(k, v) {
    edit("templates", {
      ...cfg.templates,
      [f.type]: steps.map((s, i) =>
        i === index
          ? [s[0], s[1], s[2], s[3] || "", s[4] || ""].map((x, j) =>
              j === k ? v : x,
            )
          : s,
      ),
    });
  }
  const x = d.rows.find((r) => r.id === sample) || d.rows[0];
  return (
    <>
      <div className="o-row">
        <button
          className="primary"
          onClick={() => run({ op: "settings", cfg, version })}
        >
          Save changes
        </button>
        <span>Changes apply to future drafts. Approved copy stays fixed.</span>
      </div>
      {tab === 8 ? (
        <article>
          <h2>Delivery controls</h2>
          {d.automation && <p>Automatic introductions have a maximum of 20 per day. Changing the introduction or sender puts automation on hold.</p>}
          <Tick
            title="Pause all delivery"
            value={cfg.paused}
            on={(v) => edit("paused", v)}
          />
          <div className="o-grid">
            {["limit", "slots", "days", "cost"].map((k, i) => (
              <Input
                key={k}
                type="number"
                title={
                  [
                    "Daily email limit",
                    "Lifetime founding slots",
                    "Trial days",
                    "Total acquisition spend ($)",
                  ][i]
                }
                value={cfg[k]}
                on={(n) => edit(k, n === "" ? null : n)}
              />
            ))}
          </div>
          <Tick
            title="Enable tested Founding Business Program"
            value={cfg.offer}
            on={(v) => edit("offer", v)}
          />
          <p>
            Test gate {d.tested ? "confirmed" : "locked"} ·{" "}
            {Math.max(0, cfg.slots - d.trials.length)} slots remaining. Includes
            setup, photos, logo, priority placement and analytics. No
            auto-charge.
          </p>
          <h3>Website services · USD</h3>
          <div className="o-grid">
            {Object.entries(cfg.prices).map(([k, v]) => (
              <Input
                type="number"
                key={k}
                title={k}
                value={v}
                on={(n) => edit("prices", { ...cfg.prices, [k]: n })}
              />
            ))}
          </div>
        </article>
      ) : (
        <>
          <div className="o-row">
            {steps.map((s, i) => (
              <button
                className={i === index ? "active" : ""}
                key={i}
                onClick={() => choose(i)}
              >
                Step {i + 1} · Day {s[0]}
              </button>
            ))}
          </div>
          <div className="o-columns">
            <article>
              <Input
                title="Days from start"
                type="number"
                value={step[0]}
                on={(n) => change(0, n)}
              />
              <Input
                disabled={f.type === "prospecting"}
                title="Subject A"
                value={step[1]}
                on={(n) => change(1, n)}
              />
              <Input
                disabled={f.type === "prospecting"}
                title="Subject B · optional 50/50 split"
                value={step[4]}
                on={(n) => change(4, n)}
              />
              <Area
                title="Plain text"
                rows={12}
                value={step[2]}
                on={(n) => change(2, n)}
              />
              <button onClick={suggest}>
                Suggest greeting with on-device AI
              </button>
              <Area
                title="HTML · blank generates from text"
                value={step[3]}
                on={(n) => change(3, n)}
              />
              <small>
                Allowed tags · p, br, strong, b, em, ul, li, h2 and links to URL
                variables. The sender, mailing address and opt-out footer are
                automatic.
              </small>
              <p>
                [Business Name] [Owner Name] [City] [Service Category] [Direct
                Business Profile URL] [Business Claim URL] [Membership Upgrade
                URL] [Promotional Offer] [Sender Name] [Unsubscribe Link]
                [Expiration] [Proposal]
              </p>
              <Select
                title="Preview business"
                value={x?.id}
                options={d.rows.map((c) => [c.id, c.name])}
                on={pick}
              />
            </article>
            <Preview
              step={step}
              c={x && { ...x, ...match(x, f) }}
              d={d}
              f={f}
              run={run}
            />
          </div>
        </>
      )}
    </>
  );
}
function Campaign({ d, f, run }) {
  const [name, set] = useState(""),
    [when, schedule] = useState(""),
    [sample, pick] = useState(0),
    [index, choose] = useState(0);
  const a = d.audience,
    steps = d.cfg.templates[f.type];
  return (
    <>
      <Grid
        values={{
          Eligible: a.count,
          Excluded: a.skipped,
          "Duplicate addresses": a.duplicates,
          "Sequence days": steps.map((s) => s[0]).join(" · "),
        }}
      />
      <div className="o-columns">
        <article>
          <h2>New campaign</h2>
          <Input title="Campaign name" value={name} on={set} />
          <Input
            title="Earliest start · local time"
            type="datetime-local"
            value={when}
            on={schedule}
          />
          <p>
            {d.automation ? "Manual drafts stay in test mode. Automatic introductions run separately."
             : "Each draft needs approval before delivery."}
          </p>
          <Select
            title="Preview recipient"
            options={a.sample.map((c, i) => [i, c.name])}
            value={sample}
            on={pick}
          />
          <Select
            title="Message"
            options={steps.map((s, i) => [i, "Day " + s[0]])}
            value={index}
            on={choose}
          />
          <button
            className="primary"
            disabled={!a.count || a.count > 200 || !name || !when}
            onClick={() =>
              run(
                {
                  op: "draft",
                  name,
                  start: new Date(when).getTime(),
                  digest: a.digest,
                  f,
                },
                () => set(""),
              )
            }
          >
            Save draft for approval
          </button>
          {a.count > 200 && <p>Narrow the audience to 200 or fewer.</p>}
        </article>
        <Preview
          step={steps[index]}
          c={a.sample[sample]}
          d={d}
          f={f}
          run={run}
        />
      </div>
    </>
  );
}
function SavedPreview({ id, run }) {
  const [result, set] = useState(null);
  function show(job) {
    run({ op: "review", id, job }, set);
  }
  return (
    <article>
      <button className="primary" onClick={() => show()}>
        Preview saved recipients
      </button>
      {result && (
        <>
          <Select
            title="Review recipient"
            options={result.recipients.map((r) => [
              r.id,
              r.name + " · " + r.email,
            ])}
            value={result.target.id}
            on={show}
          />
          <p>
            {brand} · {result.from || "Sender address required"} →{" "}
            {result.target.email}
          </p>
          {result.messages.map((m, i) => (
            <details open={i === 0} key={i}>
              <summary>
                {date(m.due)} · {m.variant} · {m.subject}
              </summary>
              <iframe
                title={"Message " + (i + 1)}
                sandbox=""
                srcDoc={
                  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'">` +
                  m.html
                }
              />
              <pre>{m.text}</pre>
            </details>
          ))}
          <small>Unsubscribe actions are inert in previews.</small>
        </>
      )}
    </article>
  );
}
function Research({ d, run }) {
  const [city, setCity] = useState("Cantonment"),
    [category, setCategory] = useState("General contractors"),
    [business, setName] = useState(""),
    [note, setNote] = useState("");
  return (
    <details>
      <summary>
        Research an unlisted business · {d.research?.length || 0} recent notes
      </summary>
      <p>
        Track leads in all six cities and all eight trades here. These notes are
        private. Saving one leaves the public directory and campaign audience
        unchanged.
      </p>
      <div className="o-grid">
        <Select
          title="Florida city"
          options={focusCities}
          value={city}
          on={setCity}
        />
        <Select
          title="Service"
          options={focusCategories}
          value={category}
          on={setCategory}
        />
        <Input
          title="Business name"
          value={business}
          on={setName}
          maxLength={150}
        />
      </div>
      <Area
        title="Website, call outcome and next step"
        value={note}
        on={setNote}
        rows={3}
      />
      <button
        disabled={d.readOnly || !business.trim() || !note.trim()}
        onClick={() =>
          run({ op: "research", city, category, business, note }, () => {
            setNote("");
            setName("");
          })
        }
      >
        Save research note
      </button>
      {d.research?.map((r, i) => (
        <article key={i}>
          <b>
            {r.business} · {r.city} · {r.category}
          </b>
          <small>{date(r.at)}</small>
          <pre>{r.note}</pre>
        </article>
      ))}
    </details>
  );
}
function AutomaticDelivery({ d }) {
  const a=d.automation;
  const paused=d.cfg.paused;
  const dateLabel=a.next && new Date(a.next).toLocaleDateString("en-US", {
    timeZone:"America/Chicago",weekday:"long",month:"short",day:"numeric",
  });
  return (
    <article className="o-first">
      <small>AUTOMATIC INTRODUCTIONS · FLORIDA</small>
      <h2>{a.sent} of {a.limit} sent today</h2>
      {!a.ready ? <p role="alert">Delivery is on hold. Check the saved template, sender and automation settings.</p>
        : paused ? <p role="alert">{a.issue && <strong>{a.issue}. </strong>}
            Delivery is paused. Review delivery history before resuming in Settings.</p>
        : <p>{dateLabel ? "Next run on " + dateLabel + " at 9 a.m. Central." : "The 9 a.m.–5 p.m. Central delivery window is open."}
          {" "}Monday through Saturday. Sundays are skipped.</p>}
      <p>{a.queued} queued · {a.available} additional website matches</p>
      <p>One free listing invitation per eligible business, starting in Pensacola.
        No daily approvals or follow-ups. The daily total includes the first batch.</p>
      {a.lastResearch && <small>Last website check · {date(a.lastResearch)}</small>}
    </article>
  );
}
function FirstDelivery({ campaign, run, ready, paused }) {
  const [preview, show] = useState(null);
  const [response, setResponse] = useState(null);
  const { id, state, pending, recipients, failed } = campaign;
  const awaiting = state === "draft" && !response;
  function schedule() {
    if (confirm("Approve one live introduction to each of these three businesses and unpause this batch for the next daily run?")) {
      run({ op:"approveFirst", id, digest:preview.digest, confirm:true }, setResponse);
    }
  }
  return (
    <article className="o-first">
      <small>LIVE DELIVERY · 3 BUSINESSES</small>
      <h2>{awaiting ? "Three introductions for your approval" : "First live introductions"}</h2>
      {awaiting ? <>
        <p>One introduction per business. No follow-ups.</p>
        <p>Approval schedules this batch for the next delivery window.</p>
        {!ready ? <p role="alert">Check the Bavimail connection and live delivery settings.</p> :
          !preview ? <button className="primary" onClick={() => run({op:"previewFirst",id},show)}>
            Review all 3 emails
          </button> : <>
          <p>From <strong>{preview.from}</strong>. Bavimail controls the sender name shown in each inbox.</p>
          {preview.messages.map((m,i) => (
            <article key={m.recipient}>
              <small>{i+1} of 3</small>
              <h3>{m.name}</h3>
              <p>{m.recipient}</p>
              <b>{m.subject}</b>
              <pre>{m.text}</pre>
              <details>
                <summary>HTML preview</summary>
                <iframe title={"Email to "+m.name} sandbox=""
                  srcDoc={"<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'\">"+m.html} />
              </details>
            </article>
          ))}
          <small>Unsubscribe links are inactive in previews.</small>
          <button className="primary" onClick={schedule}>Approve and schedule 3 emails</button>
        </>}
        <button onClick={() => {
          if (confirm("Cancel this live draft? The test draft and contact reviews will be kept."))
            run({op:"cancel",id});
        }}>Cancel live draft</button>
      </> : <>
        <p>{response && state === "draft" ? "Approved" : state === "cancelled" ? "Cancelled" :
          state === "paused" || paused ? "Paused" : pending ? "Approved" : "Processing finished"}
          {" · "}{pending} pending · {recipients} sent · {failed} failed</p>
        {pending>0 && (state==="running" || response) && !paused &&
          <p>Scheduled from {date(response?.due || campaign.start)}.</p>}
        {["running","paused"].includes(state) &&
          <button onClick={() => {
            if (state === "running" || confirm("Resume live delivery for this batch?"))
              run({op:state==="running"?"pause":"resume",id});
          }}>
            {state==="running"?"Pause this batch":"Resume this batch"}
          </button>}
      </>}
    </article>
  );
}
function Reports({ d, run }) {
  return (
    <>
      <h2>Campaign history</h2>
      {!d.reports.length && <p>No campaigns yet.</p>}
      {d.reports.filter(k=>!k.firstBatch).map((k) => (
        <article key={k.id}>
          <div className="o-row">
            <h3>{k.name}</h3>
            <b>
              {k.state} {k.sandbox ? " · sandbox" : ""}
            </b>
            <span>
              {k.f.type} · {k.route || "Default"} · {date(k.start)}
            </span>
          </div>
          <p>
            {k.count} recipients · {k.skipped || 0} excluded ·{" "}
            {k.duplicates || 0} duplicates · {k.pending} queued · {k.failed}{" "}
            failed · {k.conversion} converted · {usd(k.gross)} attributed
          </p>
          <details>
            <summary>Review schedule, content and A/B results</summary>
            <pre>{JSON.stringify(k.f, null, 2)}</pre>
            {k.steps.map((s, i) => (
              <pre key={i}>
                Day {s[0]} · {s[1]} {s[4] && " / " + s[4]}
                {"\n"}
                {s[2]}
                {"\n"}
                {s[3]}
              </pre>
            ))}
            {["A", "B"].map((v) => (
              <p key={v}>
                {v} · {k[v].recipients} reached · {k[v].replies} replies ·{" "}
                {k[v].conversion} conversion · {usd(k[v].gross)}
              </p>
            ))}
          </details>
          {k.state === "draft" && <SavedPreview id={k.id} run={run} />}
          <div className="o-row">
            {(
              {
                draft: ["approve", "cancel"],
                running: ["pause", "cancel"],
                paused: ["resume", "cancel"],
              }[k.state] || []
            ).map((op) => (
              <button
                key={op}
                onClick={() =>
                  confirm(
                    op + " " + k.name + " for " + k.count + " businesses?",
                  ) && run({ op, id: k.id })
                }
              >
                {op}
              </button>
            ))}
          </div>
        </article>
      ))}
    </>
  );
}
export default function Workspace({ openSettings = false, openProspects = false }) {
  const [d, set] = useState(),
    [tab, go] = useState(openProspects ? 9 : openSettings ? pages.indexOf("Settings") : 0),
    [f, filter] = useState(openProspects ? firstMarket : initial),
    [page, paginate] = useState(0),
    [selected, select] = useState(""),
    [rev, reload] = useState(0),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [advanced, showAdvanced] = useState(openSettings || openProspects);
  useEffect(() => {
    let current = true;
    const fetchData = () =>
      api({ op: "read", f, page, selected })
        .then((x) => {
          if (current) set(x);
        })
        .catch((e) => {
          if (current) warn(e.message);
        });
    const timer = setTimeout(fetchData, 180),
      poll = setInterval(() => {
        if (!document.hidden) fetchData();
      }, 60000);
    return () => {
      current = false;
      clearTimeout(timer);
      clearInterval(poll);
    };
  }, [f, page, selected, rev]);
  async function run(b, callback) {
    wait(true);
    warn("");
    try {
      const x = await api(b);
      callback?.(x);
      if (!["csv", "test", "bavimailCheck", "bavimailConnect"].includes(b.op))
        reload((n) => n + 1);
    } catch (e) {
      warn(e.message);
      if (selected) alert(e.message);
    } finally {
      wait(false);
    }
  }
  function change(k) {
    return (v) => {
      filter({ ...f, [k]: v });
      paginate(0);
    };
  }
  const list = [1, 5, 6, 9].includes(tab);
  return (
    <main className="outreach">
      <aside>
        <Link href="/admin">
          WHO KNOWS A PRO<span>?</span>
        </Link>
        <small>EMAIL & SALES</small>
        <nav>
          <button className={!advanced ? "active" : ""} onClick={() => { showAdvanced(false); select(""); filter(initial); paginate(0); warn(""); }}>Email home</button>
          <button className={advanced ? "active" : ""} onClick={() => showAdvanced(!advanced)}>{advanced ? "Hide advanced tools" : "Advanced tools"}</button>
          {advanced && pages.map((p, i) => (
            <button
              key={p}
              className={tab === i ? "active" : ""}
              onClick={() => {
                go(i);
                filter(
                  i === 9
                    ? { type: "prospecting", priority: true }
                    : i === 6
                      ? { type: "website", sort: "score" }
                      : initial,
                );
                paginate(0);
                warn("");
              }}
            >
              {p}
            </button>
          ))}
          <Link href="/admin/claimed-businesses" className="o-studio-link">Claimed businesses ↗</Link>
          <Link href="/admin/website-studio" className="o-studio-link">Website Studio ↗</Link>
        </nav>
      </aside>
      <section>
        <div className="o-row">
          <h1>{advanced ? pages[tab] : "Automatic emails"}</h1>
          {d && advanced && (
            <>
              <b>
                {d.automation ? (d.automation.ready ? "Automatic introductions" : "Automatic delivery on hold") :
                d.restricted ? (d.releaseReady ? "Live for first batch only" : "Live setup pending") :
                d.live ? "Live configured" : "Test mode"} ·{" "}
                {d.cfg.paused ? "Paused" : d.automation ? (d.automation.ready ? "Enabled" : "Check setup") : "Monitor active"}
              </b>
              <button
                disabled={d.readOnly}
                className="stop"
                onClick={() => run({ op: "stop" })}
              >
                Stop all sends
              </button>
            </>
          )}
        </div>
        {d?.readOnly && (
          <article>
            <strong>Read-only preview</strong>
            <p>
              Showing the preview directory. CRM storage, exports and delivery
              are disabled until a separate database is prepared. Dashes
              indicate unavailable data.
            </p>
          </article>
        )}
        {error && <p role="alert">{error}</p>}
        {!d && !error && <p>Checking your email status…</p>}
        {d && !advanced && <SimpleOutreach d={d} busy={busy} run={run}
          refresh={() => reload(n=>n+1)} openAdvanced={(i=8) => { showAdvanced(true); go(i); select(""); filter(initial); paginate(0); }} />}
        {d && advanced && (
          <fieldset disabled={busy}>
            {d.automation && [0,2,8,9].includes(tab) && <AutomaticDelivery d={d} />}
            {[0,2,9].includes(tab) && d.reports.filter(k=>k.firstBatch).map(k=>
              <FirstDelivery key={k.id} campaign={k} run={run} paused={d.cfg.paused} ready={d.releaseReady} />)}
            {tab === 0 && (
              <>
                <p>Directory and sales activity · refreshes every minute</p>
                <Grid values={d.stats} />
                <button
                  disabled={d.readOnly}
                  onClick={() => run({ op: "audit" })}
                >
                  Download city and category audit
                </button>
                <Reports d={d} run={run} />
              </>
            )}
            {tab === 9 && (
              <article>
                <h2>Northwest Florida prospecting</h2>
                <p>{focusCities.join(" · ")}</p>
                <p>{focusCategories.join(" · ")}</p>
                <Tick
                  title="Only priority city and service combinations"
                  value={f.priority}
                  on={change("priority")}
                />
                <p>
                  Missing from the directory ·{" "}
                  {[
                    ...focusCities.filter((x) => !d.options.city.includes(x)),
                    ...focusCategories.filter(
                      (x) => !d.options.category.includes(x),
                    ),
                  ].join(", ") || "—"}
                  . Priority results start with Pensacola roofing. Earlier
                  contact or membership can exclude a business.
                </p>
                <Grid
                  values={{
                    "Businesses in view": d.total,
                    "Passed contact checks": d.audience.count,
                    Excluded: d.audience.skipped,
                    Provider: d.providerReady ? d.provider : "Offline",
                    ...(d.automation ? {"Automatic matches · Florida": d.automation.available} :
                      {"Eligible for live delivery":d.live && !d.cfg.paused ? d.audience.count : 0}),
                  }}
                />
                <p>
                  Select a business to preview the introduction, record a
                  conversation or document permission.
                </p>
                <Research d={d} run={run} />
              </article>
            )}
            {(list || [2, 3, 4].includes(tab)) && (
              <article>
                <div className="o-grid">
                  {tab !== 6 && tab !== 9 && (
                    <Select
                      title="Outreach purpose"
                      value={f.type}
                      on={change("type")}
                      options={[
                        "membership",
                        "updates",
                        "prospecting",
                        "website",
                        ...([3, 4].includes(tab) ? ["reminder"] : []),
                      ]}
                    />
                  )}
                  <Input
                    title="Find a business"
                    type="search"
                    value={f.search}
                    on={change("search")}
                  />
                  {(list || tab === 2) &&
                    Object.entries({
                      ...d.options,
                      level: ["free", "enhanced", "featured"],
                      claim: ["yes", "no"],
                      site: ["yes", "no"],
                      eligible: ["yes", "no"],
                      history: ["yes", "no"],
                      stage: stages.map((s, i) => [i, s]),
                      sort: ["name", "score", "revenue", "next"],
                    }).map(([k, options]) => (
                      <Select
                        key={k}
                        title={
                          {
                            level: "Membership",
                            claim: "Claimed",
                            site: "Has website",
                            history: "Emailed before",
                            sort: "Sort by",
                          }[k] || k
                        }
                        value={f[k]}
                        options={options}
                        any
                        on={change(k)}
                      />
                    ))}
                </div>
              </article>
            )}
            {tab === 9 && d.preparation && JSON.stringify(d.preparation.filters) === JSON.stringify(f) && (
              <Preparation key={JSON.stringify(f)} d={d} f={f} run={run} select={select}
                openDrafts={() => { go(2); paginate(0); }} />
            )}
            {list && (
              <>
                <div className="o-row">
                  <h2>{d.total} businesses</h2>
                  <button
                    disabled={d.readOnly}
                    onClick={() => run({ op: "csv", f })}
                  >
                    Export filtered CSV
                  </button>
                  <button onClick={() => go(2)}>Plan campaign</button>
                  <button disabled={!page} onClick={() => paginate(page - 1)}>
                    Previous
                  </button>
                  {page + 1}
                  <button
                    disabled={(page + 1) * 40 >= d.total}
                    onClick={() => paginate(page + 1)}
                  >
                    Next
                  </button>
                </div>
                {tab === 5 ? (
                  <div className="o-board">
                    {stages.map((s, i) => (
                      <div
                        key={s}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) =>
                          run({
                            op: "stage",
                            id: e.dataTransfer.getData("text/plain"),
                            stage: i,
                          })
                        }
                      >
                        <h3>{s}</h3>
                        {d.rows
                          .filter((c) => c.stage === i)
                          .map((c) => (
                            <article
                              key={c.id}
                              draggable
                              onDragStart={(e) =>
                                e.dataTransfer.setData("text/plain", c.id)
                              }
                            >
                              <button onClick={() => select(c.id)}>
                                {c.name}
                              </button>
                              <p>
                                {c.email || c.phone || "No contact"} · {c.tier}
                              </p>
                              <p>{usd(c.potential)} / mo</p>
                              <small>
                                Last {date(c.last)} · Next {c.next || "—"}
                              </small>
                            </article>
                          ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  d.rows.map((c) => (
                    <button
                      className="o-record"
                      key={c.id}
                      onClick={() => select(c.id)}
                    >
                      <span>
                        <strong>{c.name}</strong>
                        <small>
                          {c.email || c.phone || "No listed contact"}
                        </small>
                      </span>
                      <span>
                        {(match(c, f) || c.places[0]).city} ·{" "}
                        {(match(c, f) || c.places[0]).category}
                        <small>
                          {c.places.length} placements · {c.tier}
                        </small>
                      </span>
                      <span>
                        {stages[c.stage]}
                        <small>{c.reason || "Eligible"}</small>
                      </span>
                      <span>
                        {tab === 6
                          ? c.score + "/100"
                          : usd(c.revenue == null ? null : c.revenue / 100)}
                        <small>
                          {tab === 6
                            ? [...c.auto, ...(c.issues || [])].join(", ") ||
                              "Review"
                            : "Lifetime gross"}
                        </small>
                      </span>
                    </button>
                  ))
                )}
              </>
            )}
            {tab === 2 && (
              <>
                <p>
                  Delivery route · {d.provider}{" "}
                  {f.priority ? " · Priority markets only" : ""}
                </p>
                <Campaign key={f.type} d={d} f={f} run={run} />
                <Reports d={d} run={run} />
              </>
            )}
            {tab === 4 && (
              <article>
                <h2>Sequence rules</h2>
                <p>
                  Only explicitly approved recipients enter a sequence. Choose
                  audience conditions in Email Campaigns. Change the day offsets
                  below. Responses, opt-outs, new claims, purchases, complaints
                  and bounces stop future sends.
                </p>
              </article>
            )}
            {tab === 8 && d.bavimail && (
              <>
                <Bavimail connection={d.bavimail} run={run} />
                {d.bavimail.available && <SelfTest paused={d.cfg.paused} />}
              </>
            )}
            {[3, 4, 8].includes(tab) && (
              <Editor
                key={tab + f.type + rev}
                d={d}
                f={f}
                run={run}
                tab={tab}
              />
            )}
            {tab === 7 && (
              <>
                <button onClick={() => run({ op: "sync" })}>
                  Sync paid Stripe invoices
                </button>
                <p>
                  Last sync {date(d.sync)} · USD gross before refunds, fees and
                  taxes. Campaigns use a 30-day last-touch window.
                </p>
                <Grid
                  values={{
                    MRR: d.stats["MRR · list price"],
                    ARR: d.stats["ARR · projected"],
                    ...d.metrics,
                  }}
                />
                <Chart series={d.series} />
                <h2>Monthly list price by city</h2>
                <Grid values={d.byCity} />
                <h2>By category</h2>
                <Grid values={d.byCategory} />
                <h2>Site events · automation excluded</h2>
                <Grid
                  values={Object.fromEntries(
                    d.traffic.map((t) => [t.event, t.n]),
                  )}
                />
                <Reports d={d} run={run} />
              </>
            )}
            {tab === 8 && (
              <>
                <h2>Founding businesses</h2>
                {d.trials.map((t) => (
                  <article key={t.id}>
                    {t.name} · {date(t.start)} – {date(t.expiry)} ·{" "}
                    {t.converted ? "Converted" : "No paid conversion recorded"}
                  </article>
                ))}
              </>
            )}
            {selected && d.selected?.id === selected && (
              <Contact
                key={d.selected.id + d.selected.revision}
                f={f}
                c={d.selected}
                d={d}
                run={run}
                close={() => select("")}
              />
            )}
          </fieldset>
        )}
      </section>
    </main>
  );
}
