ALTER TABLE business_orgs ADD COLUMN contact_email TEXT;
ALTER TABLE business_orgs ADD COLUMN contact_whatsapp TEXT;
ALTER TABLE business_orgs ADD COLUMN plan TEXT NOT NULL DEFAULT 'free_pilot' CHECK(plan IN ('free_pilot','pro'));
ALTER TABLE business_batches ADD COLUMN exam_preset TEXT NOT NULL DEFAULT 'general';
ALTER TABLE business_invites ADD COLUMN completed_at INTEGER;
CREATE TABLE pro_leads (
 id TEXT PRIMARY KEY, product TEXT NOT NULL CHECK(product IN ('business','exam_pack','certificate')),
 org_name TEXT NOT NULL, contact_name TEXT NOT NULL, email TEXT NOT NULL, whatsapp TEXT NOT NULL,
 message TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX pro_leads_email ON pro_leads(email,created_at);
CREATE TABLE manual_payment_requests (
 id TEXT PRIMARY KEY, product TEXT NOT NULL CHECK(product IN ('exam_pack','certificate')),
 subject_id TEXT NOT NULL, email TEXT NOT NULL, environment TEXT NOT NULL,
 reference TEXT NOT NULL COLLATE NOCASE UNIQUE, currency TEXT NOT NULL CHECK(currency='INR'),
 amount INTEGER NOT NULL CHECK(amount=9900), status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at INTEGER NOT NULL, reviewed_at INTEGER
);
CREATE UNIQUE INDEX manual_pending_subject ON manual_payment_requests(product,subject_id,environment) WHERE status IN ('pending','approved');
CREATE VIEW organizations AS SELECT id,name,contact_email,contact_whatsapp,plan,created_at FROM business_orgs;
CREATE VIEW batches AS SELECT id,org_id,title,exam_preset,language,seconds/60 AS duration_minutes,min_wpm AS wpm_threshold,min_accuracy AS accuracy_threshold,public_enabled AS reusable_link,id AS invite_token,created_at FROM business_batches;
CREATE VIEW batch_candidates AS SELECT i.id,i.batch_id,i.label AS candidate_ref,json_extract(i.result_json,'$.wpm') AS net_wpm,json_extract(i.result_json,'$.accuracy') AS accuracy,json_extract(i.result_json,'$.errors') AS errors,CASE WHEN i.result_json IS NULL THEN 'pending' ELSE 'completed' END AS completion_status,CASE WHEN i.result_json IS NULL THEN NULL WHEN json_extract(i.result_json,'$.wpm')>=b.min_wpm AND json_extract(i.result_json,'$.accuracy')>=b.min_accuracy THEN 'pass' WHEN json_extract(i.result_json,'$.wpm')>=b.min_wpm*.9 AND json_extract(i.result_json,'$.accuracy')>=b.min_accuracy-3 THEN 'needs_review' ELSE 'fail' END AS threshold_review,i.completed_at FROM business_invites i JOIN business_batches b ON b.id=i.batch_id;
CREATE VIEW exam_pack_entitlements AS SELECT o.id,a.email,o.payment_id,'exam_pro_25' AS plan,CASE o.status WHEN 'paid' THEN 'active' WHEN 'revoked' THEN 'revoked' ELSE 'pending' END AS status,o.updated_at AS purchased_at FROM exam_pack_orders o JOIN practice_accounts a ON a.id=o.account_id;
CREATE VIEW certificates AS SELECT certificate_id AS id,recipient AS name,email,wpm,accuracy,CASE WHEN wpm>=70 AND accuracy>=100 THEN 'Platinum' WHEN wpm>=50 AND accuracy>=98 THEN 'Gold' WHEN wpm>=40 AND accuracy>=96 THEN 'Silver' ELSE 'Standard' END AS tier,payment_id,issued_at,CASE status WHEN 'issued' THEN 'valid' ELSE 'revoked' END AS status FROM certificate_attempts WHERE status IN ('issued','revoked');
-- Approval is performed only by a trusted database operator after checking the actual transfer.
CREATE TRIGGER manual_approve_exam AFTER UPDATE OF status ON manual_payment_requests
WHEN OLD.status='pending' AND NEW.status='approved' AND NEW.product='exam_pack'
BEGIN
 UPDATE exam_pack_orders SET status='paid',payment_id='manual_'||NEW.id,updated_at=NEW.reviewed_at WHERE id=NEW.subject_id AND environment=NEW.environment AND pay_provider='manual' AND status='ordered';
 SELECT CASE WHEN changes()!=1 THEN RAISE(ABORT,'Pending exam order not found') END;
END;
CREATE TRIGGER manual_approve_certificate AFTER UPDATE OF status ON manual_payment_requests
WHEN OLD.status='pending' AND NEW.status='approved' AND NEW.product='certificate'
BEGIN
 UPDATE certificate_attempts SET status='issued',payment_id='manual_'||NEW.id,certificate_id=lower(hex(randomblob(16))),issued_at=NEW.reviewed_at,updated_at=NEW.reviewed_at,prompt='' WHERE id=NEW.subject_id AND environment=NEW.environment AND pay_provider='manual' AND status='ordered';
 SELECT CASE WHEN changes()!=1 THEN RAISE(ABORT,'Pending certificate order not found') END;
END;
CREATE TRIGGER manual_review_guard BEFORE UPDATE OF status ON manual_payment_requests
WHEN OLD.status<>NEW.status AND (OLD.status<>'pending' OR NEW.status NOT IN ('approved','rejected') OR NEW.reviewed_at IS NULL)
BEGIN SELECT RAISE(ABORT,'Invalid manual payment review'); END;
