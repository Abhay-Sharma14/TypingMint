-- Keep historical purchases and assessments intact.
ALTER TABLE certificate_attempts ADD COLUMN typing_track TEXT NOT NULL DEFAULT 'english'
 CHECK (typing_track IN ('english','developer'));
