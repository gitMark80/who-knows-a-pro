// Run with node --import tsx, a read-only Turso token and an output path.
// No ordinary request helper is used here. Those initialize the base schema.
import { createClient } from "@libsql/client";
import { writeFileSync } from "node:fs";
import { outreachDirectory } from "../db/runtime.ts";
import { data } from "../lib/outreach/server.mjs";
import { audit } from "../lib/outreach/audit.mjs";
import { ddl } from "../lib/outreach/schema.mjs";
const url = process.env.TURSO_DATABASE_URL;
if (!url || !process.argv[2])
  throw Error("Provide the database environment and a new report path");
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
try {
  const tx = await client.transaction("read");
  try {
    const query = async (sql) => {
      if (!/^SELECT /i.test(sql)) throw Error("Only selects are allowed");
      return (await tx.execute(sql)).rows.map((r) => ({ ...r }));
    };
    const tables = new Set(
      (await query("SELECT name FROM sqlite_master WHERE type='table'")).map(
        (x) => x.name,
      ),
    );
    const required = ddl
      .filter((q) => q.startsWith("CREATE TABLE"))
      .map((q) => q.match(/EXISTS (\w+)/)[1]);
    const ready = required.every((x) => tables.has(x));
    if (!ready && required.some((x) => tables.has(x)))
      throw Error("Incomplete CRM schema. Check the migration separately.");
    const records = await query(
      "SELECT id,name,slug,main_slug,region,trade,website,CASE WHEN owner_email IS NOT NULL THEN 1 END AS owner_email,approved,is_test,tier,updated_at,public_email,email_source_url,email_verified_at FROM businesses ORDER BY owner_email IS NOT NULL DESC,updated_at DESC",
    );
    const directory = () => outreachDirectory(records);
    const result = await data(!ready, { all: query, directory });
    await tx.commit();
    writeFileSync(process.argv[2], audit(result.contacts, ready), {
      flag: "wx",
      mode: 0o600,
    });
    console.log(
      "Read-only report completed",
      JSON.stringify({
        storedRows: records.length,
        visible: result.contacts.length,
        crm: ready,
      }),
    );
  } finally {
    tx.close();
  }
} finally {
  client.close();
}
