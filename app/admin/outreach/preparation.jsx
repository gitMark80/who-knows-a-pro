"use client";
import { useState } from "react";
import { render, home } from "@/lib/outreach/model.mjs";

export default function Preparation({ d, f, run, select, openDrafts }) {
  const a = d.preparation;
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(null);
  return (
    <article className="o-prep">
      <div className="o-row">
        <h2>{d.automation ? "Manual research" : "Prepare introductions"}</h2>
        <button className="primary" disabled={!a.pending}
          onClick={() => {
            setMessage("");
            run({ op: "prepareProspects", f }, ({ checked }) => {
            setSaved(null);
            setMessage("Checked " + checked + " websites.");
          }); }}>
          {a.pending ? "Check next " + Math.min(10, a.pending) + " websites" : "Checks complete"}
        </button>
      </div>
      <p>Checks the businesses in your filters. One matching public email per website.
        {d.automation ? "Eligible matches enter automatic outreach. Saving a separate sandbox draft reserves its contacts and excludes them from automation." : "Review the matches together. Nothing is sent here."}</p>
      <div className="o-prep-counts">
        <b>{a.ready.length} for review</b>
        <span>{a.pending} unchecked</span>
        <span>{a.holdCount} need attention</span>
        <span>{a.excluded} skipped or already reviewed</span>
      </div>
      <div role="status">
        {saved ? (
          <div className="o-self-to">
            <strong>{saved.count} introductions saved in one {saved.sandbox ? "sandbox " : ""}draft.</strong>
            <p>{saved.sandbox
              ? "This draft cannot send. Your reviews are good for 30 days. Create a new draft after live setup."
              : "The draft needs a separate preview and approval before delivery."}</p>
            <button onClick={openDrafts}>View campaign history</button>
          </div>
        ) : message && <p>{message}</p>}
      </div>
      {!!a.ready.length && !saved && (
        <Selection key={a.digest} d={d} f={f} run={run} onSaved={setSaved} />
      )}
      {saved && !!a.ready.length && (
        <button onClick={() => setSaved(null)}>Review more matches</button>
      )}
      {!!a.holdCount && (
        <details>
          <summary>Needs attention · {a.holdCount}</summary>
          {a.holds.map((row) => (
            <div key={row.id} className="o-row">
              <button onClick={() => select(row.id)}>{row.name}</button>
              <span>{row.issue}</span>
            </div>
          ))}
          {a.holdCount > a.holds.length && <small>Showing the first 40. Narrow your filters for the others.</small>}
        </details>
      )}
      <div className="o-row o-prep-daily">
        <div>
          <b>Daily research · {d.automation ? "Florida, starting in Pensacola" : "Pensacola roofing"}</b>
          <small>{!a.scheduled ? "Scheduler unavailable. You can run checks above."
            : a.enabled ? (d.automation ? "Website checks run from 6 to 9 a.m. Central, Monday through Saturday. Pause research to stop new checks. Use Stop all sends to pause delivery." : "Up to 10 websites each morning, even while delivery is paused.")
              : "Daily checks are paused."}</small>
        </div>
        {a.scheduled && <button onClick={() => run({ op: "dailyPrep", enabled: !a.enabled })}>
          {a.enabled ? "Pause research" : "Resume research"}
        </button>}
      </div>
    </article>
  );
}

function Selection({ d, f, run, onSaved }) {
  const { ready, digest } = d.preparation;
  const [ids, setIds] = useState(() => ready.slice(0, 10).map((c) => c.id));
  const [confirmed, setConfirmed] = useState(false);
  const [page, setPage] = useState(0);
  const group = ready.slice(page * 10, page * 10 + 10);
  function choose(list) {
    setIds(list);
    setConfirmed(false);
  }
  function show(n) {
    setPage(n);
    choose(ready.slice(n * 10, n * 10 + 10).map((c) => c.id));
  }
  return (
    <>
      <h3>Review proposed recipients</h3>
      <p>Uncheck anyone you want to skip. Open each preview to see the source,
        review note and personalized email. Check mailbox permissions and prior
        opt-outs before confirming.</p>
      {group.map((row) => {
        const sample = render(d.cfg.templates.prospecting[0], row, home + "/test-only",
          d.address || "[Business Mailing Address]", null);
        return (
          <div key={row.id} className="o-prep-line">
            <label>
              <input type="checkbox" checked={ids.includes(row.id)}
                onChange={(e) => choose(e.target.checked ? [...ids, row.id] : ids.filter((id) => id !== row.id))} />
              {row.name}
            </label>
            <span>{row.email}</span>
            <div className="o-row">
              <a href={row.source} target="_blank" rel="noreferrer">Source · {row.verified}</a>
              <a href={row.profile} target="_blank" rel="noreferrer">Listing</a>
            </div>
            <details>
              <summary>Review note and email</summary>
              <p>{row.basis}</p>
              <strong>{sample.subject}</strong>
              <pre>{sample.text}</pre>
              <small>Preview only. The unsubscribe link is inactive here.</small>
            </details>
          </div>
        );
      })}
      <div className="o-row">
        <button onClick={() => choose(ids.length ? [] : group.map((r) => r.id))}>
          {ids.length ? "Clear selection" : "Select this group"}
        </button>
        {ready.length > 10 && <>
          <button disabled={!page} onClick={() => show(page - 1)}>Previous group</button>
          <button disabled={(page + 1) * 10 >= ready.length} onClick={() => show(page + 1)}>Next group</button>
        </>}
      </div>
      <p>Saving updates private contact sources and dates, records a 30-day review for each
        selected address and makes one {d.live ? "" : "sandbox "}draft with an earliest start
        24 hours later. Marketing consent stays unchanged.</p>
      <label>
        <input type="checkbox" checked={confirmed} disabled={!ids.length}
          onChange={(e) => setConfirmed(e.target.checked)} />
        I verified the US business, relevance, source, legal basis, provider policy and
        mailbox permission for each selected introduction.
      </label>
      <button className="primary" disabled={!ids.length || !confirmed}
        onClick={() => run({ op: "prospectDraft", f, ids, digest, confirmed }, onSaved)}>
        Save {ids.length} reviews and create {d.live ? "" : "sandbox "}draft
      </button>
    </>
  );
}
