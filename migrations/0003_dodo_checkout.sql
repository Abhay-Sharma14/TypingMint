ALTER TABLE certificate_attempts ADD COLUMN pay_provider TEXT NOT NULL DEFAULT 'razorpay';
ALTER TABLE certificate_attempts ADD COLUMN pay_amount INTEGER;
ALTER TABLE certificate_attempts ADD COLUMN pay_currency TEXT;
ALTER TABLE certificate_attempts ADD COLUMN pay_product TEXT;
ALTER TABLE certificate_attempts ADD COLUMN checkout_url TEXT;
