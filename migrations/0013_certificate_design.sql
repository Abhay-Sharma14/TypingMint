ALTER TABLE business_batches ADD COLUMN certificate_title TEXT;
ALTER TABLE business_batches ADD COLUMN signatory TEXT;
ALTER TABLE business_batches ADD COLUMN exam_label TEXT;
ALTER TABLE institute_records ADD COLUMN certificate_title TEXT;
ALTER TABLE institute_records ADD COLUMN signatory TEXT;
ALTER TABLE institute_records ADD COLUMN exam_label TEXT;
ALTER TABLE institute_records ADD COLUMN batch_title TEXT;
UPDATE institute_records SET batch_title=(
 SELECT b.title FROM business_invites i JOIN business_batches b ON b.id=i.batch_id WHERE i.id=institute_records.invite_id
);
