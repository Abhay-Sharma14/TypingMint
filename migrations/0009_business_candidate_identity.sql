-- Preserve the organizer-assigned reference and optionally capture the candidate's own name or roll number.
ALTER TABLE business_invites ADD COLUMN candidate_identity TEXT
 CHECK(candidate_identity IS NULL OR (length(trim(candidate_identity)) BETWEEN 1 AND 60));

-- Keep the existing view's columns and reference fallback; append useful fields.
DROP VIEW batch_candidates;
CREATE VIEW batch_candidates AS
 SELECT i.id,i.batch_id,COALESCE(i.candidate_identity,i.label) AS candidate_ref,
 json_extract(i.result_json,'$.wpm') AS net_wpm,json_extract(i.result_json,'$.accuracy') AS accuracy,
 json_extract(i.result_json,'$.errors') AS errors,
 CASE WHEN i.result_json IS NOT NULL THEN 'completed' WHEN i.expires_at<=CAST(strftime('%s','now') AS INTEGER)*1000 THEN 'expired' WHEN i.started_at IS NOT NULL THEN 'in_progress' ELSE 'pending' END AS completion_status,
 CASE WHEN i.result_json IS NULL THEN NULL
 WHEN json_extract(i.result_json,'$.wpm')>=b.min_wpm AND json_extract(i.result_json,'$.accuracy')>=b.min_accuracy THEN 'pass'
 WHEN json_extract(i.result_json,'$.wpm')>=b.min_wpm*.9 AND json_extract(i.result_json,'$.accuracy')>=b.min_accuracy-3 THEN 'needs_review'
 ELSE 'fail' END AS threshold_review,
 i.completed_at,i.label AS organizer_ref,i.candidate_identity,b.min_wpm AS wpm_threshold,b.min_accuracy AS accuracy_threshold
 FROM business_invites i JOIN business_batches b ON b.id=i.batch_id;
