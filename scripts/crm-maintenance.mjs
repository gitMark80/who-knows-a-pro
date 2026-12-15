// Manual maintenance only, pinned to a reviewed commit for a short window.
// The regular app build and the server never import this file. Only aggregate
// validation results and the encrypted backup receipt may enter logs.
// WKAPDB01 | 12-byte IV | AES-256-GCM(gzip(SQLite)) | 16-byte tag.
// The eight-byte magic is authenticated as AAD with WKAP_DB_RECOVERY_KEY_V1.
import { createClient } from "@libsql/client";
import { get, put } from "@vercel/blob";
import { DatabaseSync } from "node:sqlite";
import {
  createHash,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { strict as check } from "node:assert";
import { ddl } from "../lib/outreach/schema.mjs";
const env = process.env;
const version = "WKAPDB01";
const sha = (x) => createHash("sha256").update(x).digest("hex");
const quote = (s) => '"' + s.replaceAll('"', '""') + '"';
const master =
  "SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type,name";
const canonical = (rows) => rows.map((r) => [r.type, r.name, r.sql]);
const names = (s) => s.filter(([t]) => t === "table").map((r) => r[1]);
const base =
  "admin_login_tokens admin_sessions analytics_events business_clicks businesses claims directory_seed_versions featured_slots leads profile_views rate_limits sessions subscriptions webhooks".split(
    " ",
  );
const crm = ddl
  .filter((q) => q.startsWith("CREATE TABLE"))
  .map((q) => q.match(/EXISTS (\w+)/)[1])
  .sort();
const tables = [...base, ...crm].sort();
const counts = (ns) => ns.map((n) => "SELECT count(*) AS n FROM " + quote(n));
const nums = (rs) => rs.map((r) => Number(r.rows[0].n));
const rowsql = (n) =>
  "SELECT rowid AS __original_rowid,* FROM " + quote(n) + " ORDER BY rowid";
const raw = (x) => (x instanceof ArrayBuffer ? Buffer.from(x) : x);
const encode = (k, v) =>
  typeof v === "bigint"
    ? { int: String(v) }
    : v instanceof ArrayBuffer || ArrayBuffer.isView(v)
      ? { bytes: Buffer.from(v).toString("base64") }
      : v;
const digest = (arr) => sha(JSON.stringify(arr, encode));
const msg = (stage, info) =>
  console.log("WKAP_DB " + stage + " " + JSON.stringify(info));
let phase = "target",
  committed = false;
const config = () => {
  check(
    env.VERCEL_ENV === "production" &&
      env.VERCEL_PROJECT_ID === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC",
  );
  phase = "verify maintenance revision";
  check(env.VERCEL_GIT_COMMIT_REF === "ops/crm-database-20261214");
  check(
    process.argv[2] === "prepare" &&
      /^[0-9a-f]{40}$/.test(process.argv[3]) &&
      process.argv[3] === env.VERCEL_GIT_COMMIT_SHA,
  );
  const deadline = Number(process.argv[4]);
  check(deadline > Date.now() && deadline <= Date.now() + 20 * 60 * 1000);
  phase = "private store binding";
  check(
    env.BLOB_STORE_ID === "store_4D3bqVyGgoEp41Xm" && env.BLOB_READ_WRITE_TOKEN,
  );
  phase = "verify disabled settings";
  check(
    !env.CRM_ENABLED && !env.B2B_LIVE && !env.OUTREACH_LIVE && !env.CRM_TRIALS,
  );
  phase = "verify reviewed schema";
  check(
    sha(readFileSync("lib/outreach/schema.mjs")) ===
      "9a6bef14077a0c09f50e49e25057771335c5951226e9c923456ebc9e4eca38f5",
  );
  check(
    ddl.length === 18 &&
      crm.length === 11 &&
      ddl.every((q) =>
        /^CREATE (UNIQUE )?(TABLE|INDEX|TRIGGER) IF NOT EXISTS crm_/.test(q),
      ),
  );
  const u = new URL(env.TURSO_DATABASE_URL);
  check(
    ["libsql:", "https:"].includes(u.protocol) &&
      u.hostname.endsWith(".turso.io") &&
      env.TURSO_AUTH_TOKEN,
  );
  phase = "verify production host";
  check(/^who-knows-a-pro-production[.-]/i.test(u.hostname));
  phase = "verify backup key";
  check(/^[a-f0-9]{64}$/.test(env.WKAP_DB_RECOVERY_KEY_V1 || ""));
  return { url: u.href, authToken: env.TURSO_AUTH_TOKEN, intMode: "bigint" };
};
async function readCopy(db) {
  phase = "consistent snapshot";
  const tx = await db.transaction("read");
  try {
    const schema = canonical((await tx.execute(master)).rows);
    const list = names(schema);
    if (list.join() === tables.join()) {
      const trial = new DatabaseSync(":memory:");
      try {
        for (const sql of ddl) trial.exec(sql);
        const expected = canonical(trial.prepare(master).all());
        check.deepEqual(
          schema.filter((x) => x[1].startsWith("crm_")),
          expected,
        );
        check(nums(await tx.batch(counts(crm))).every((n) => n === 0));
        const [ok, fks] = await tx.batch([
          "PRAGMA quick_check",
          "PRAGMA foreign_key_check",
        ]);
        check(ok.rows[0]?.quick_check === "ok" && fks.rows.length === 0);
        await tx.commit();
        msg("ALREADY_VERIFIED", {
          tables: list.length,
          crmRows: 0,
          integrity: "ok",
        });
        return null;
      } finally {
        trial.close();
      }
    }
    phase = "base schema " + list.length;
    check.deepEqual(list, base);
    check(
      schema.every(([type]) =>
        ["table", "index", "trigger", "view"].includes(type),
      ),
    );
    const sizes = nums(await tx.batch(counts(list)));
    const data = [];
    for (const [idx, name] of list.entries()) {
      phase = "read " + name;
      let cols,
        rows = [];
      for (let offset = 0; offset < Math.max(1, sizes[idx]); offset += 1500) {
        const result = await tx.execute(
          rowsql(name) + " LIMIT 1500 OFFSET " + offset,
        );
        cols = result.columns;
        rows.push(...result.rows.map((r) => cols.map((c) => raw(r[c]))));
      }
      check(rows.length === sizes[idx]);
      data.push({ name, cols, rows, hash: digest(rows) });
    }
    await tx.commit();
    msg("SNAPSHOT", {
      tables: list.length,
      rows: sizes.reduce((a, b) => a + b, 0),
    });
    return { schema, sizes, data };
  } finally {
    tx.close();
  }
}
function verify(db, copy) {
  check(db.prepare("PRAGMA integrity_check").get().integrity_check === "ok");
  check(!db.prepare("PRAGMA foreign_key_check").all().length);
  check.deepEqual(canonical(db.prepare(master).all()), copy.schema);
  for (const { name, cols, hash } of copy.data) {
    const stmt = db.prepare(rowsql(name));
    stmt.setReadBigInts(true);
    const rows = stmt.all().map((r) => cols.map((c) => r[c]));
    check(digest(rows) === hash);
  }
}
function image(copy, dir) {
  phase = "standalone SQLite";
  const path = join(dir, "backup.db"),
    db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=OFF; BEGIN");
    for (const [t, , s] of copy.schema) if (t === "table") db.exec(s);
    for (const { name, cols, rows } of copy.data) {
      const statement = db.prepare(
        "INSERT INTO " +
          quote(name) +
          "(rowid," +
          cols.slice(1).map(quote).join(",") +
          ") VALUES(" +
          cols.map(() => "?").join(",") +
          ")",
      );
      for (const row of rows) statement.run(...row);
    }
    for (const [t, , s] of copy.schema) if (t !== "table") db.exec(s);
    db.exec("COMMIT; PRAGMA foreign_keys=ON");
    verify(db, copy);
  } finally {
    db.close();
  }
  return readFileSync(path);
}
async function secureBackup(bytes) {
  phase = "encrypt";
  const header = Buffer.from(version),
    key = Buffer.from(env.WKAP_DB_RECOVERY_KEY_V1, "hex"),
    iv = randomBytes(12);
  const enc = createCipheriv("aes-256-gcm", key, iv);
  enc.setAAD(header);
  const bytesOut = Buffer.concat([
    header,
    iv,
    enc.update(gzipSync(bytes)),
    enc.final(),
    enc.getAuthTag(),
  ]);
  const name =
    "private-backups/wkap/pre-crm-" +
    new Date().toISOString().replace(/[:.]/g, "-") +
    "-" +
    randomBytes(6).toString("hex") +
    ".sqlite.gz.enc";
  phase = "private storage";
  const uploaded = await put(name, bytesOut, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: "application/octet-stream",
  });
  check(uploaded.pathname === name);
  msg("SAVED", { file: name, size: bytesOut.length, sha256: sha(bytesOut) });
  phase = "read back";
  const result = await get(name, { access: "private", useCache: false });
  check(result?.statusCode === 200);
  const saved = Buffer.from(await new Response(result.stream).arrayBuffer());
  check(sha(saved) === sha(bytesOut) && saved.subarray(0, 8).equals(header));
  phase = "authenticated decrypt";
  const dec = createDecipheriv("aes-256-gcm", key, saved.subarray(8, 20));
  dec.setAAD(header);
  dec.setAuthTag(saved.subarray(-16));
  const restored = gunzipSync(
    Buffer.concat([dec.update(saved.subarray(20, -16)), dec.final()]),
  );
  check(sha(restored) === sha(bytes));
  return restored;
}
function rehearse(dir, restored, copy) {
  phase = "independent restore";
  const path = join(dir, "restore.db");
  writeFileSync(path, restored, { flag: "wx", mode: 0o600 });
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON");
    verify(db, copy);
    phase = "schema rehearsal";
    for (const sql of [...ddl, ...ddl]) db.exec(sql);
    const expected = canonical(db.prepare(master).all());
    check.deepEqual(names(expected), tables);
    check(expected.length === copy.schema.length + ddl.length);
    verify(db, { ...copy, schema: expected });
    msg("RESTORED", {
      integrity: "ok",
      foreignKeys: "ok",
      allRowHashesMatch: true,
      passes: 2,
    });
    return expected;
  } finally {
    db.close();
  }
}
async function migrate(db, copy, expected) {
  phase = "verify before migration";
  check(Number(process.argv[4]) > Date.now());
  const tx = await db.transaction("write");
  try {
    const [before, ...old] = await tx.batch([master, ...counts(base)]);
    check.deepEqual(canonical(before.rows), copy.schema);
    const original = nums(old);
    phase = "apply CRM tables";
    const results = await tx.batch([
      ...ddl,
      master,
      ...counts(base),
      ...counts(crm),
    ]);
    phase = "check uncommitted changes";
    check.deepEqual(canonical(results[ddl.length].rows), expected);
    check.deepEqual(nums(results.slice(ddl.length + 1)), [
      ...original,
      ...crm.map(() => 0),
    ]);
    phase = "commit";
    await tx.commit();
    committed = true;
    msg("COMMITTED", {
      priorTables: base.length,
      existingCountsIntact: true,
      newEmptyTables: crm.length,
    });
  } finally {
    tx.close();
  }
  phase = "postcheck";
  const [schema, integrity, fks, ...cc] = await db.batch(
    [master, "PRAGMA quick_check", "PRAGMA foreign_key_check", ...counts(crm)],
    "read",
  );
  check.deepEqual(canonical(schema.rows), expected);
  check(integrity.rows[0]?.quick_check === "ok" && fks.rows.length === 0);
  check(nums(cc).every((x) => x === 0));
  msg("VERIFIED", {
    totalTables: tables.length,
    newIndexes: 5,
    newTriggers: 2,
    crmRows: 0,
    integrity: "ok",
    outreach: false,
  });
}
async function run() {
  const cfg = config();
  const db = createClient(cfg);
  const dir = mkdtempSync(join(tmpdir(), "wkap-recovery-"));
  try {
    const copy = await readCopy(db);
    if (!copy) return;
    const restored = await secureBackup(image(copy, dir));
    const expected = rehearse(dir, restored, copy);
    await migrate(db, copy, expected);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
// A redeployment of a past maintenance build cannot repeat this operation.
if (process.argv[2] === "prepare" && Date.now() >= Number(process.argv[4])) {
  msg("EXPIRED", { changes: false });
} else
  run().catch((err) => {
    msg("STOP", {
      phase,
      committed,
      code: /^[A-Z_]+$/.test(err.code) ? err.code : "check",
      status: typeof err.status === "number" ? err.status : undefined,
    });
    process.exitCode = 1;
  });
