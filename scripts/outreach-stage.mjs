// Run manually, only against the isolated PR database. No app route calls this script.
import { createClient } from "@libsql/client";
import { DatabaseSync } from "node:sqlite";
import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { strict as assert } from "node:assert";
import { ddl } from "../lib/outreach/schema.mjs";

const quote = (s) => '"' + s.replaceAll('"', '""') + '"';
const hash = (x) => createHash("sha256").update(x).digest("hex");
const encode = (v) =>
  typeof v === "bigint"
    ? { int: v.toString() }
    : v instanceof ArrayBuffer || ArrayBuffer.isView(v)
      ? { blob: Buffer.from(v).toString("base64") }
      : v;
const decode = (v) =>
  v?.int != null
    ? BigInt(v.int)
    : v?.blob != null
      ? Buffer.from(v.blob, "base64")
      : v;
const backup = "staging_recovery";
const master =
  "SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name <> 'staging_recovery' ORDER BY type,name";
const tableSql = (name) => "SELECT * FROM " + quote(name) + " ORDER BY rowid";
const schemaOf = (rows) =>
  rows.map(({ type, name, sql }) => ({ type, name, sql }));
const tables = (schema) =>
  schema.filter((x) => x.type === "table").map((x) => x.name);

async function snapshot(db) {
  const tx = await db.transaction("read");
  try {
    const schema = schemaOf((await tx.execute(master)).rows);
    assert(
      schema.every((s) =>
        ["table", "index", "trigger", "view"].includes(s.type),
      ),
    );
    const names = tables(schema);
    assert(
      names.includes("businesses") &&
        names.includes("admin_sessions") &&
        names.includes("claims"),
    );
    const data = {};
    for (const name of names) {
      const { columns, rows } = await tx.execute(tableSql(name));
      data[name] = {
        columns,
        rows: rows.map((row) => columns.map((k) => encode(row[k]))),
      };
    }
    await tx.commit();
    return JSON.stringify({ schema, data });
  } finally {
    tx.close();
  }
}

function restore(bytes) {
  const { schema, data } = JSON.parse(bytes);
  const restored = new DatabaseSync(":memory:", { allowExtension: false });
  try {
    restored.exec("PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=OFF; BEGIN");
    for (const entry of schema.filter((x) => x.type === "table")) {
      restored.exec(entry.sql);
      const { columns, rows } = data[entry.name];
      const insert = restored.prepare(
        "INSERT INTO " +
          quote(entry.name) +
          " (" +
          columns.map(quote) +
          ") VALUES (" +
          columns.map(() => "?") +
          ")",
      );
      for (const row of rows) insert.run(...row.map(decode));
    }
    for (const entry of schema.filter((x) => x.type !== "table"))
      restored.exec(entry.sql);
    restored.exec("COMMIT; PRAGMA foreign_keys=ON");
    assert(
      restored.prepare("PRAGMA integrity_check").get().integrity_check === "ok",
    );
    assert(restored.prepare("PRAGMA foreign_key_check").all().length === 0);
    assert(
      hash(JSON.stringify(schemaOf(restored.prepare(master).all()))) ===
        hash(JSON.stringify(schema)),
    );
    let count = 0;
    for (const [name, { columns, rows }] of Object.entries(data)) {
      const read = restored.prepare(tableSql(name));
      read.setReadBigInts(true);
      const result = read
        .all()
        .map((row) => columns.map((k) => encode(row[k])));
      assert(hash(JSON.stringify(result)) === hash(JSON.stringify(rows)));
      count += rows.length;
    }
    // Rehearse both fresh and repeated migration against this independent restored copy.
    for (const sql of [...ddl, ...ddl]) restored.exec(sql);
    assert(
      restored.prepare("PRAGMA integrity_check").get().integrity_check === "ok",
    );
    return { tables: Object.keys(data).length, rows: count };
  } finally {
    restored.close();
  }
}

const env = process.env;
const url = env.TURSO_DATABASE_URL;
const local =
  url?.startsWith("file:") && !env.VERCEL && process.argv[2] === "local";
let phase = "target verification";
async function run() {
  if (!local) {
    assert(
      env.VERCEL_ENV === "preview" &&
        env.VERCEL_GIT_COMMIT_REF === "dev/outreach-crm",
    );
    assert(env.VERCEL_PROJECT_ID === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC");
    assert(env.TURSO_AUTH_TOKEN && !env.OUTREACH_LIVE && !env.B2B_LIVE);
    const host = new URL(url).hostname;
    assert(host.endsWith(".turso.io") && !/prod/i.test(host));
    assert(process.argv[2] === "stage");
  }
  assert(/^[0-9a-f]{64}$/.test(env.CRM_STAGING_BACKUP_KEY || ""));
  const key = Buffer.from(env.CRM_STAGING_BACKUP_KEY, "hex");
  const db = createClient({
    url,
    authToken: env.TURSO_AUTH_TOKEN,
    intMode: "bigint",
  });
  try {
    phase = "consistent read";
    const plain = await snapshot(db);
    const stamp = new Date().toISOString();
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(stamp));
    const packed = Buffer.concat([
      iv,
      cipher.update(gzipSync(plain)),
      cipher.final(),
      cipher.getAuthTag(),
    ]);
    phase = "encrypted staging checkpoint";
    await db.batch(
      [
        "CREATE TABLE IF NOT EXISTS " +
          backup +
          "(stamp TEXT PRIMARY KEY, payload BLOB NOT NULL)",
        {
          sql: "INSERT INTO " + backup + "(stamp,payload) VALUES(?,?)",
          args: [stamp, packed],
        },
      ],
      "write",
    );
    const stored = Buffer.from(
      (
        await db.execute({
          sql: "SELECT payload FROM " + backup + " WHERE stamp=?",
          args: [stamp],
        })
      ).rows[0].payload,
    );
    phase = "independent in-memory restore";
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      stored.subarray(0, 12),
    );
    decipher.setAAD(Buffer.from(stamp));
    decipher.setAuthTag(stored.subarray(-16));
    const restored = gunzipSync(
      Buffer.concat([
        decipher.update(stored.subarray(12, -16)),
        decipher.final(),
      ]),
    );
    assert(hash(restored) === hash(plain));
    const counts = restore(restored);
    console.log("CRM restore verified", stamp, JSON.stringify(counts));
    phase = "migration";
    await db.batch(ddl, "write");
    phase = "post-migration checks";
    const after = JSON.parse(await snapshot(db));
    for (const [name, data] of Object.entries(JSON.parse(plain).data)) {
      assert(
        hash(JSON.stringify(data)) === hash(JSON.stringify(after.data[name])),
      );
    }
    for (const q of ddl.filter((sql) => sql.startsWith("CREATE TABLE"))) {
      const name = q.match(/EXISTS (\w+)/)[1];
      assert(after.data[name]);
    }
    console.log(
      "CRM staging verified",
      JSON.stringify({
        tables: Object.keys(after.data).length,
        adminConfigured: Boolean(env.ADMIN_EMAIL),
        activeSend: false,
      }),
    );
  } finally {
    db.close();
  }
}
run().catch((e) => {
  console.error(
    "CRM staging stopped at",
    phase,
    /^[A-Z_]+$/.test(e.code) ? e.code : "check failed",
  );
  if (local) console.error(e.stack);
  process.exitCode = 1;
});
