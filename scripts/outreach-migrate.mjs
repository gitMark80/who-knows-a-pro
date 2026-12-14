import { createClient } from "@libsql/client";
import { ddl } from "../lib/outreach/schema.mjs";
if (process.env.CRM_BACKUP_CONFIRMED !== "yes")
  throw Error("Verify the database backup first");
const url = process.env.TURSO_DATABASE_URL;
if (!url || process.env.OUTREACH_LIVE || process.env.B2B_LIVE)
  throw Error("Supply a target and disable both delivery channels");
if (
  !url.startsWith("file:") &&
  (process.env.CRM_MIGRATION_HOST !== new URL(url).hostname ||
    process.env.VERCEL ||
    !process.env.TURSO_AUTH_TOKEN)
)
  throw Error("Migrate from a trusted shell after confirming the exact host");
const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
try {
  const tables = new Set(
    (
      await db.execute("SELECT name FROM sqlite_master WHERE type='table'")
    ).rows.map((x) => x.name),
  );
  if (
    !["businesses", "admin_sessions", "claims", "subscriptions"].every((name) =>
      tables.has(name),
    )
  )
    throw Error("Unexpected target schema");
  await db.batch(ddl, "write");
} finally {
  db.close();
}
