-- Separate passwordless login sessions; pre-account test records remain unowned.
ALTER TABLE certificate_attempts ADD COLUMN owner_email TEXT;
CREATE INDEX certificate_owner_idx ON certificate_attempts(owner_email,environment,updated_at);
CREATE TABLE certificate_login_links (token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,environment TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
CREATE TABLE certificate_sessions (token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,environment TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE certificate_login_limits (bucket TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE INDEX certificate_links_expiry ON certificate_login_links(expires_at);
CREATE INDEX certificate_sessions_expiry ON certificate_sessions(expires_at);
