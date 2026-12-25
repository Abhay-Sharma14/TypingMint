CREATE TABLE IF NOT EXISTS dev_pro_entitlements(
 id TEXT PRIMARY KEY,email TEXT NOT NULL, payment_id TEXT UNIQUE, utr TEXT UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('pending','paid','revoked')), purchased_at INTEGER,
 environment TEXT NOT NULL, amount INTEGER NOT NULL,currency TEXT NOT NULL,order_id TEXT UNIQUE,
 UNIQUE(email,environment));
CREATE TABLE IF NOT EXISTS dev_runs(
 id TEXT PRIMARY KEY, entitlement_id TEXT NOT NULL REFERENCES dev_pro_entitlements(id),
 snippet_id TEXT NOT NULL, passed INTEGER NOT NULL,total INTEGER NOT NULL, sandbox INTEGER NOT NULL DEFAULT 1,
 created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS dev_assessments(
 id TEXT PRIMARY KEY,entitlement_id TEXT NOT NULL REFERENCES dev_pro_entitlements(id),
 snippet_id TEXT NOT NULL,started_at INTEGER NOT NULL,finished_at INTEGER,wpm INTEGER);
