import { createClient } from "@libsql/client";
import { ddl } from "../lib/outreach/schema.mjs";
if (process.env.CRM_BACKUP_CONFIRMED !== "yes")
  throw Error("Verify the database backup first");
const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
await db.batch(ddl, "write");
db.close();
