"use client";
import Link from "next/link";
import ClaimsSummary from "./claims-summary";
import { useState } from "react";
const stamp = n => n ? new Date(n).toLocaleString("en-US",{
  timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"
})+" CT" : "Not recorded";
const dayLabel = n => n ? new Date(n).toLocaleDateString("en-US",{
  timeZone:"America/Chicago",weekday:"long",month:"short",day:"numeric"
}) : "";
const resultLabel = row => ["bounced","complained","failed","unsubscribe","reply","suppressed"].includes(row.state)
  ? ({bounced:"Bounced",complained:"Complaint received",failed:"Failed",unsubscribe:"Unsubscribed",
      reply:"Replied",suppressed:"Blocked"}[row.state])
  : row.delivered ? "Delivery confirmed" : "Accepted by email service";
export default function SimpleOutreach({d,busy,run,refresh,openAdvanced}) {
  const [health,setHealth]=useState(null);
  const a=d.automation;
  const paused=d.cfg.paused;
  const on=!!a?.ready && !paused && !d.readOnly;
  const canResume=!!a?.ready && paused && !d.readOnly && !a.resumeBlocked;
  const next=dayLabel(a?.next);
  const target=a?.limit ?? 20;
  const sent=a?.sent;
  let explanation="";
  if(d.readOnly) explanation="This preview cannot send emails.";
  else if(!a) explanation="Automatic introductions have not been enabled in this environment. Open setup to check the connection.";
  else if(paused) explanation=a.issue || a.resumeBlocked || "Sending is paused. Resume when you are ready.";
  else if(!a.ready) explanation=a.blocker || "Check the saved email, sender and connection before sending.";
  else if(!a.allowed) explanation="Sunday is your day off. No business emails are scheduled today.";
  else if(sent>=target) explanation="Today's sending target has been reached. No additional emails will be scheduled today.";
  else if(!a.dispatch) explanation="The sending window is closed. Automatic sending starts again "+(next || "on the next sending day")+" at 9 a.m. Central.";
  else if(!a.queued && !a.available) explanation=a.researchEnabled ? "No eligible new businesses are ready right now. The system will check again; fewer than 20 may be sent." : "Website research is paused. Turn it back on to find new eligible businesses.";
  else explanation="The system checks every 10 minutes and sends to eligible businesses until the daily limit is reached.";
  return (
    <div className="o-simple" aria-busy={busy}>
      <article className="o-hero">
        <small>YOUR DAILY EMAILS</small>
        <p className="o-state" data-state={on?"on":"hold"}>{on?"Automatic sending is ON":d.readOnly?"Preview only":paused && a?.ready?"Sending is paused":"Setup or attention needed"}</p>
        <div className="o-count">{sent ?? "—"} <span style={{fontSize:"0.5em",letterSpacing:0}}> / {target}</span></div>
        <p>Emails accepted by the email service today</p>
        {a && <progress value={Math.min(sent,target)} max={target} aria-label="Today's emails accepted" />}
        <p>{explanation}</p>
        <div className="o-row o-actions">
          {on && <button className="stop" disabled={busy} onClick={()=>run({op:"stop"})}>Pause automatic sending</button>}
          {canResume && <button className="primary" disabled={busy} onClick={()=>run({op:"resumeAutomatic",confirm:true})}>Resume automatic sending</button>}
          {!on && !canResume && !d.readOnly && <button className="primary" onClick={()=>openAdvanced(8)}>Review email setup</button>}
          <button disabled={busy} onClick={()=>{setHealth(null);refresh();}}>Refresh status</button>
          {!d.readOnly && <button disabled={busy} onClick={()=>{setHealth(null);run({op:"checkAutomaticHealth"},setHealth);}}>Check email connection</button>}
        </div>
        {health && <p role="status">{health.message}</p>}
        <small>Monday–Saturday · 9 a.m.–5 p.m. Central · No daily approvals</small>
        <small>Shortfall notices: 5:15 p.m., backup check 5:35 p.m. Central</small>
      </article>
      <ClaimsSummary/>
      {a && <article>
        <h2>Today&apos;s progress</h2>
        <div className="o-grid">
          <article><small>Delivery confirmations</small><strong>{a.confirmed}</strong></article>
          <article><small>Waiting to send</small><strong>{a.queued}</strong></article>
          <article><small>Additional eligible matches</small><strong>{a.available}</strong></article>
        </div>
        <p className="o-quiet">Accepted emails may still be awaiting delivery. An email can also be skipped if the business is no longer eligible.</p>
        {!a.researchEnabled && <div className="o-row"><span>Automatic website checks are paused.</span><button disabled={busy||d.readOnly} onClick={()=>run({op:"dailyPrep",enabled:true})}>Resume website checks</button></div>}
        <small>Last website check: {stamp(a.lastResearch)}</small>
      </article>}
      {a && <article>
        <h2>Recently contacted</h2>
        {!a.recent.length && <p>No accepted business emails have been recorded yet.</p>}
        {a.recent.map(row=><div className="o-recent" key={row.id}>
          <div><strong>{row.name}</strong><small>{stamp(row.sent)}</small></div>
          <small>{resultLabel(row)}</small>
        </div>)}
        <button onClick={()=>openAdvanced(2)}>View full email history</button>
      </article>}
      <article>
        <h2>What happens automatically?</h2>
        <p>WhoKnowsAPro selects eligible local businesses, personalizes the saved introduction, checks for previous emails and opt-outs, and sends up to {target} invitations each sending day. You do not have to create a campaign or approve a batch every morning.</p>
        <p>Safety pauses, connection problems and a shortage of eligible contacts can reduce the total. Review the warning rather than sending duplicates.</p>
        <div className="o-row"><button onClick={()=>openAdvanced(8)}>Email settings</button><Link href="/admin/website-studio">Website samples</Link></div>
      </article>
    </div>
  );
}
