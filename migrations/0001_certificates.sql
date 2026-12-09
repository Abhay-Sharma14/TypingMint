-- Certificate purchases are independent of local practice history.
CREATE TABLE certificate_attempts (
 id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, environment TEXT NOT NULL CHECK(environment IN ('test','live')),
 prompt TEXT NOT NULL, started_at INTEGER NOT NULL, deadline INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'started' CHECK(status IN ('started','scored','ordering','ordered','issued','revoked','expired')),
 wpm INTEGER, accuracy INTEGER, correct INTEGER, typed INTEGER,
 recipient TEXT, email TEXT, consent_at INTEGER, order_id TEXT UNIQUE,
 payment_id TEXT UNIQUE, certificate_id TEXT UNIQUE, issued_at INTEGER, revoked_at INTEGER,
 email_state TEXT NOT NULL DEFAULT 'unsent' CHECK(email_state IN ('unsent','sending','sent')),
 updated_at INTEGER NOT NULL
);
CREATE INDEX certificate_attempt_expiry ON certificate_attempts(status, deadline);
CREATE TABLE certificate_refunds (payment_id TEXT PRIMARY KEY, recorded_at INTEGER NOT NULL);
