import { audit } from "@/lib/outreach/audit.mjs";
import { currentAdminEmail } from "@/db/auth";
import { sameOrigin } from "@/lib/security";
import { config } from "@/db/runtime";
import { action, dashboard, data } from "@/lib/outreach/server.mjs";
import { match, reason, stages } from "@/lib/outreach/model.mjs";
export const maxDuration = 60;
export async function POST(req) {
  if (
    !sameOrigin(req) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const actor = await currentAdminEmail();
  if (!actor) return new Response(null, { status: 403 });
  const readOnly = config("CRM_ENABLED") !== "true";
  if (readOnly && config("VERCEL_ENV") !== "preview")
    return Response.json(
      { error: "CRM disabled. Verify backup and migration first." },
      { status: 503 },
    );
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const raw = await req.text();
    if (raw.length > 100000) return new Response(null, { status: 413 });
    const b = JSON.parse(raw);
    if (readOnly && b.op !== "read")
      return Response.json(
        {
          error:
            "Read-only preview. CRM writes require a migrated staging database.",
        },
        { status: 409, headers },
      );
    if (b.op === "audit")
      return new Response(audit((await data()).contacts), {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="audit.csv"',
        },
      });
    if (b.op === "csv") {
      const rows = (await data()).contacts.filter((c) => match(c, b.f));
      const csv = [
        [
          "Business",
          "Email",
          "Owner",
          "Phone",
          "Website",
          "Profile",
          "Places",
          "Tier",
          "Claimed",
          "Source",
          "Verified",
          "Consent",
          "Blocked",
          "Eligibility",
          "Stage",
          "Follow up",
          "Last email",
          "Revenue USD",
          "Score",
          "Notes",
        ],
        ...rows.map((c) => [
          c.name,
          c.email,
          c.owner,
          c.phone,
          c.website,
          c.profile,
          c.places
            .map((p) => p.city + " " + p.state + " " + p.category)
            .join(" | "),
          c.tier,
          c.claimed,
          c.source,
          c.verified,
          c.consent,
          c.block,
          reason(c, b.f.type) || "eligible",
          stages[c.stage],
          c.next,
          c.last && new Date(c.last).toISOString(),
          c.revenue / 100,
          c.score,
          c.notes,
        ]),
      ]
        .map((r) =>
          r
            .map(
              (x) =>
                '"' +
                String(x ?? "")
                  .replace(/^([\s]*[=+@-])/, "'$1")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n");
      return new Response(csv, {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="contacts.csv"',
        },
      });
    }
    return Response.json(
      b.op === "read"
        ? await dashboard(b, readOnly)
        : (await action(b, actor)) || { ok: true },
      { headers },
    );
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof RangeError
            ? e.message
            : "Request failed. Check migration, permissions and duplicate records.",
      },
      { status: 400, headers },
    );
  }
}
