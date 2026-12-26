-- Only the owner can link attempts. Never group on a self-reported name.
ALTER TABLE business_invites ADD COLUMN student_ref TEXT CHECK(length(student_ref) BETWEEN 1 AND 40);
CREATE TABLE institute_records (
 id TEXT PRIMARY KEY,
 invite_id TEXT NOT NULL UNIQUE REFERENCES business_invites(id) ON DELETE CASCADE,
 issued_at INTEGER NOT NULL,
 revoked_at INTEGER,
 issuer TEXT NOT NULL,
 logo TEXT,
 recipient TEXT NOT NULL,
 language TEXT NOT NULL,
 seconds INTEGER NOT NULL,
 wpm REAL NOT NULL,
 accuracy REAL NOT NULL,
 completed_at INTEGER NOT NULL
);
