-- Free practice accounts are independent of certificate/payment accounts.
CREATE TABLE practice_accounts (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,created_at INTEGER NOT NULL);
CREATE TABLE practice_login_links (token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
CREATE TABLE practice_sessions (token_hash TEXT PRIMARY KEY,account_id TEXT NOT NULL REFERENCES practice_accounts(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE practice_login_limits (bucket TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE practice_events (account_id TEXT NOT NULL REFERENCES practice_accounts(id) ON DELETE CASCADE,event_id TEXT NOT NULL,record_json TEXT NOT NULL,recorded_at INTEGER NOT NULL,PRIMARY KEY(account_id,event_id));
CREATE TABLE practice_lessons (account_id TEXT NOT NULL REFERENCES practice_accounts(id) ON DELETE CASCADE,lesson_id TEXT NOT NULL,PRIMARY KEY(account_id,lesson_id));
CREATE INDEX practice_events_recent ON practice_events(account_id,recorded_at DESC);
CREATE INDEX practice_sessions_expiry ON practice_sessions(expires_at);
CREATE INDEX practice_links_expiry ON practice_login_links(expires_at);
