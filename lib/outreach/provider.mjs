import { createHash } from "node:crypto";
import { config } from "@/db/runtime";
import { brand, validEmail } from "./model.mjs";

// Providers are selected only from server configuration. No user-supplied destinations.
export function channel(type) {
  const prospect = type === "prospecting";
  const prefix = prospect ? "B2B_" : "OUTREACH_";
  const get = (k) => config(prefix + k);
  const name = get("PROVIDER") || "disabled";
  const gateway = name === "gateway";
  const sender = get("FROM"),
    inbound = get("INBOUND"),
    key = get("KEY"),
    url = get("URL"),
    vendor = get("VENDOR");
  const auth = get("WEBHOOK");
  const allowed = prospect
    ? gateway &&
      get("POLICY") === "reviewed" &&
      key !== config("OUTREACH_KEY") &&
      sender !== config("OUTREACH_FROM") &&
      url !== config("OUTREACH_URL") &&
      !/resend/i.test(vendor + " " + url)
    : gateway || name === "resend";
  const ready = Boolean(
    allowed &&
    key &&
    key !== config("RESEND_API_KEY") &&
    auth &&
    validEmail(sender) &&
    validEmail("reply@" + inbound) &&
    (!gateway ||
      (/^https:\/\/[a-z0-9.-]+\/[a-z0-9_/-]+$/i.test(url) &&
        vendor &&
        auth.length >= 32 &&
        auth !== key)),
  );
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([prefix, name, vendor, url, sender, inbound]))
    .digest("hex");
  return {
    name,
    label: gateway ? vendor || "Unconfigured gateway" : name,
    sender,
    inbound,
    key,
    url,
    auth,
    ready,
    fingerprint,
  };
}
export async function deliver(spec, j, msg, unsubscribe) {
  const ch = channel(spec.f.type);
  if (!ch.ready || ch.fingerprint !== spec.provider)
    throw Error("Provider approval mismatch");
  const common = {
    ...msg,
    from: brand + " <" + ch.sender + ">",
    to: [j.email],
    reply_to: j.id + "@" + ch.inbound,
    headers: {
      "List-Unsubscribe": "<" + unsubscribe + ">",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
  const direct = ch.name === "resend";
  const res = await fetch(direct ? "https://api.resend.com/emails" : ch.url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + ch.key,
      "Idempotency-Key": j.id,
    },
    body: JSON.stringify(
      direct
        ? { ...common, tags: [{ name: "outreach", value: j.id }] }
        : { ...common, job: j.id, purpose: spec.f.type, unsubscribe },
    ),
  });
  if (!res.ok) return res;
  const result = await res.json();
  if (typeof result.id !== "string" || !result.id || result.id.length > 200)
    throw Error("Missing provider receipt");
  return Response.json({
    id: direct ? result.id : ch.fingerprint + ":" + result.id,
  });
}
