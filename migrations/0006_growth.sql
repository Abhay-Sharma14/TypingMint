ALTER TABLE business_batches ADD COLUMN public_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE business_batches ADD COLUMN brand_name TEXT;
ALTER TABLE business_batches ADD COLUMN brand_logo TEXT;
ALTER TABLE exam_pack_orders ADD COLUMN pay_currency TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE exam_pack_orders ADD COLUMN pay_amount INTEGER NOT NULL DEFAULT 9900;
ALTER TABLE exam_pack_orders ADD COLUMN pay_provider TEXT NOT NULL DEFAULT 'dodo';
