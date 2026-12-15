// Offline recovery check. Never opens Turso or replaces an existing file.
// Set WKAP_DB_RECOVERY_KEY_V1 privately in the process environment.
// node scripts/crm-restore-copy.mjs backup.sqlite.gz.enc new-copy.sqlite
import { readFileSync, writeFileSync } from "node:fs";
import { createDecipheriv } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { strict as check } from "node:assert";
const [src, dest] = process.argv.slice(2);
check(src && dest && !process.env.VERCEL);
const secret = process.env.WKAP_DB_RECOVERY_KEY_V1;
check(/^[a-f0-9]{64}$/.test(secret || ""));
const b = readFileSync(src);
check(b.subarray(0, 8).toString() === "WKAPDB01");
const dec = createDecipheriv(
  "aes-256-gcm",
  Buffer.from(secret, "hex"),
  b.subarray(8, 20),
);
dec.setAAD(b.subarray(0, 8));
dec.setAuthTag(b.subarray(-16));
const data = gunzipSync(
  Buffer.concat([dec.update(b.subarray(20, -16)), dec.final()]),
);
check(data.subarray(0, 15).toString() === "SQLite format 3");
writeFileSync(dest, data, { mode: 0o600, flag: "wx" });
const db = new DatabaseSync(dest, { readOnly: true });
try {
  db.exec("PRAGMA trusted_schema=OFF");
  check(db.prepare("PRAGMA integrity_check").get().integrity_check === "ok");
  check(!db.prepare("PRAGMA foreign_key_check").all().length);
  console.log("Verified independent SQLite copy");
} finally {
  db.close();
}
