import {
  bavimailRoot,
  bavimailSender,
  canConnectBavimail,
  sendBavimail,
} from "./bavimail.mjs";
import { createHash } from "node:crypto";
import { config } from "@/db/runtime";
import { brand, validEmail } from "./model.mjs";

const emailPalRoot = "https://www.emailpal.io/api/public/v1";
// The native adapter is for a single reviewed introduction only. Do not
// enroll recipients in a vendor sequence or fall back to account email.
export function channel(type) {
  const prospect = type === "prospecting";
  const prefix = prospect ? "B2B_" : "OUTREACH_";
  const get = (k) => config(prefix + k);
  const name = get("PROVIDER") || "disabled";
  if (name === "bavimail") {
    const other = prospect ? "OUTREACH_" : "B2B_";
    const sender = get("FROM").toLowerCase();
    const inbound = bavimailSender.split("@")[1];
    // This inbox can serve exactly one purpose. The other route keeps separate credentials.
    const ready =
      canConnectBavimail() &&
      get("NATIVE_VERIFIED") === "yes" &&
      sender === bavimailSender &&
      config(other + "PROVIDER") !== "bavimail" &&
      config(other + "FROM").toLowerCase() !== sender &&
      config(other + "INBOUND").toLowerCase() !== inbound &&
      (!prospect || get("POLICY") === "reviewed");
    const fingerprint = createHash("sha256")
      .update(JSON.stringify([prefix, name, bavimailRoot, sender]))
      .digest("hex");
    return { name, label: "Bavimail", sender, inbound, ready, fingerprint };
  }
  const native = prospect && name === "emailpal";
  const vendor = native ? "EmailPal" : get("VENDOR");
  const mailbox = native ? get("MAILBOX") : "";
  const sender = get("FROM").toLowerCase();
  const inbound = native
    ? sender.split("@")[1] || ""
    : get("INBOUND").toLowerCase();
  const key = get("KEY"),
    auth = get("WEBHOOK");
  const url = native ? emailPalRoot + "/inbox/send" : get("URL");
  const isolated =
    !prospect ||
    (get("POLICY") === "reviewed" &&
      key !== config("OUTREACH_KEY") &&
      sender !== config("OUTREACH_FROM").toLowerCase() &&
      inbound !== config("OUTREACH_INBOUND").toLowerCase() &&
      auth !== config("OUTREACH_WEBHOOK") &&
      url !== config("OUTREACH_URL"));
  const configured = native
    ? /^mbx_[a-z0-9_-]+$/i.test(mailbox) && get("NATIVE_VERIFIED") === "yes"
    : name === "gateway" && /^https:\/\/[a-z0-9.-]+\/[a-z0-9_/-]+$/i.test(url);
  const ready = Boolean(
    isolated &&
    configured &&
    vendor &&
    !/resend/i.test(vendor + " " + url) &&
    key &&
    key !== config("RESEND_API_KEY") &&
    key !== config("BAVIMAIL_API_KEY") &&
    auth.length >= 32 &&
    ![key, config("CRON_SECRET"), config("OUTREACH_SECRET")].includes(auth) &&
    validEmail(sender) &&
    validEmail("reply@" + inbound),
  );
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify([prefix, name, vendor, url, sender, inbound, mailbox]),
    )
    .digest("hex");
  return {
    name,
    label: vendor || name,
    sender,
    inbound,
    key,
    url,
    auth,
    ready,
    fingerprint,
    mailbox,
  };
}
export async function deliver(spec, j, msg, unsubscribe, inbox) {
  const ch = channel(spec.f.type);
  if (!ch.ready || ch.fingerprint !== spec.provider)
    throw Error("Provider approval mismatch");
  if (ch.name === "bavimail") return sendBavimail(inbox, j, msg, unsubscribe);
  const headers = {
    Authorization: "Bearer " + ch.key,
    "Content-Type": "application/json",
  };
  const native = ch.name === "emailpal";
  if (native) {
    const check = await fetch(emailPalRoot + "/mailboxes/" + ch.mailbox, {
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    });
    if (!check.ok) return check;
    const box = await check.json();
    if (
      box.id !== ch.mailbox ||
      box.email?.toLowerCase() !== ch.sender ||
      box.display_name !== brand ||
      box.signature ||
      (box.reply_to && box.reply_to.toLowerCase() !== ch.sender)
    )
      return new Response(null, { status: 409 });
  }
  const common = { ...msg, to: [j.email] };
  const body = native
    ? {
        mailbox_id: ch.mailbox,
        to: common.to,
        subject: msg.subject,
        body: msg.text,
        html: msg.html,
      }
    : {
        ...common,
        from: brand + " <" + ch.sender + ">",
        reply_to: j.id + "@" + ch.inbound,
        headers: {
          "List-Unsubscribe": "<" + unsubscribe + ">",
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        job: j.id,
        purpose: spec.f.type,
        unsubscribe,
      };
  const res = await fetch(ch.url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { ...headers, "Idempotency-Key": j.id },
    body: JSON.stringify(body),
  });
  if (!res.ok) return res;
  const result = await res.json();
  if (typeof result.id !== "string" || !result.id || result.id.length > 200)
    throw Error("Missing provider receipt");
  return Response.json({ id: ch.fingerprint + ":" + result.id });
}
