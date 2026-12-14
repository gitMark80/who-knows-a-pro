export const ddl = [
  "CREATE TABLE IF NOT EXISTS crm_permission(claim TEXT PRIMARY KEY,business TEXT NOT NULL,email TEXT NOT NULL,purpose TEXT NOT NULL,at INTEGER NOT NULL,version TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS crm_permission_business ON crm_permission(business,at)",
  "CREATE TABLE IF NOT EXISTS crm_review(campaign TEXT NOT NULL,actor TEXT NOT NULL,digest TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(campaign,actor))",
  "CREATE TABLE IF NOT EXISTS crm_b2b(business TEXT PRIMARY KEY,address TEXT NOT NULL,basis TEXT NOT NULL,country TEXT NOT NULL,reviewed INTEGER NOT NULL,expires INTEGER NOT NULL)",

  "CREATE TABLE IF NOT EXISTS crm_config(id INTEGER PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS crm_contact(id TEXT PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS crm_block(email TEXT PRIMARY KEY, reason TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS crm_campaign(id TEXT PRIMARY KEY, state TEXT NOT NULL, value TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS crm_active_draft ON crm_campaign(json_extract(value,'$.digest')) WHERE state IN ('draft','running','paused')",
  "CREATE TABLE IF NOT EXISTS crm_trial(id TEXT PRIMARY KEY, start INTEGER NOT NULL, expiry INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS crm_job(id TEXT PRIMARY KEY, campaign TEXT, business TEXT, email TEXT, step INTEGER, variant TEXT, due INTEGER, state TEXT, attempts INTEGER DEFAULT 0, locked INTEGER, provider TEXT UNIQUE, sent INTEGER, snapshot TEXT, UNIQUE(campaign,email,step), UNIQUE(campaign,business,step))",
  "CREATE INDEX IF NOT EXISTS crm_due ON crm_job(state,due)",
  "CREATE INDEX IF NOT EXISTS crm_target ON crm_job(email,campaign)",
  "CREATE TABLE IF NOT EXISTS crm_log(id TEXT PRIMARY KEY, at INTEGER NOT NULL, actor TEXT, business TEXT, campaign TEXT, job TEXT, event TEXT, detail TEXT)",
  "CREATE INDEX IF NOT EXISTS crm_history ON crm_log(business,at)",
  "CREATE TABLE IF NOT EXISTS crm_payment(id TEXT PRIMARY KEY,business TEXT,at INTEGER,cents INTEGER,kind TEXT)",
  ...["DELETE", "UPDATE"].map(
    (op) =>
      "CREATE TRIGGER IF NOT EXISTS crm_log_no_" +
      op +
      " BEFORE " +
      op +
      " ON crm_log BEGIN SELECT RAISE(ABORT,'Append only'); END",
  ),
];
