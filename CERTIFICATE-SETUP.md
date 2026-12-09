# Certificate and AdSense setup — development release only

## 1. Keep production unchanged
Use the development branch `v.0.0`. Do not deploy it to the live worker. The default wrangler config sets CERTIFICATES_ENABLED=false and CERTIFICATE_MODE=test; no database is bound. Normal free practice remains available. Use a separate preview Worker and a separate test D1 database. Never put secrets into GitHub, a browser bundle or chat.

## 2. Create test resources
- In Cloudflare D1, create a test database. Add its actual database name and UUID to a local copy of wrangler.jsonc under d1_databases, binding CERT_DB and migrations_dir migrations. For preview use a distinct Worker name (e.g. typingmint-cert-staging), with no live custom domain. Apply migrations to the test database, locally first: `npx wrangler d1 migrations apply <database-uuid> --local --config <local-config>`. Apply to the separate remote test database only when staging is authorized.
- In Razorpay Test Mode, generate key ID and secret. In Cloudflare Worker secrets configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET. The backend uses INR 9900 paise and requires rzp_test_ keys in test mode or rzp_live_ keys in live mode. Enable automatic payment capture, review settlement/refund obligations, and register webhook /api/certificates/webhook for payment.captured and refund.processed on the staging host. Use separate webhook secrets per environment.
- Configure Turnstile widget for the preview hostname and set TURNSTILE_SITE_KEY (public) and TURNSTILE_SECRET (secret); test using supported Cloudflare test keys locally only. Live mode checks action certificate_start and hostname. Add WAF rate limits to start, verify, reconcile and other certificate endpoints before release.
- Optional Resend: set RESEND_API_KEY and CERT_FROM_EMAIL for a verified TypingMint sender. It emails a private recovery link only after issuance when the user clicks Email recovery link; no automatic PDF attachment yet. Do not reuse SignDealDocs credentials.
- Only after test setup, set CERTIFICATES_ENABLED=true in the staging configuration. Keep production off until approval.

## 3. Test and operational requirements
Run npm test (Node 22 recommended for SQLite lifecycle test), and npm run test:browser with Playwright. Use wrangler dev with D1 binding to test server routes; npm run dev is static and cannot execute certificate purchases. Verify real Razorpay test payments (success, authorization-only, capture, cancelled checkout, delayed webhook, duplicate delivery, refund, out-of-order events, network timeout), QR on actual phones, landscape print and recovery across devices. Test certificate records show TEST. The certificate requires the full 10 minutes, at least 50 correct characters and no implausibly high WPM (>250). Client paste blocking and server-side score recomputation do not prove human typing or identity. No proctoring or government accreditation is claimed.

If an order creation request times out, status ordering is intentionally locked to prevent duplicate orders; reconcile using the Razorpay receipt (attempt ID) and support process. For a refund use Razorpay's dashboard, never a browser request. A full processed refund revokes a certificate. A private recovery key is required; offer verified support recovery if lost. Set retention and deletion procedures before going live: remove abandoned/expired starts and unpaid scored attempts after the agreed retention interval (never remove ordered/ordering purchases without reconciliation), review public name exposure, maintain required financial records, and publish the final privacy, delivery, support and refund terms. No guarantee of lifetime storage. Validate taxes, invoices, merchant legal details, consumer disclosures and age eligibility with the operator.

## 4. AdSense (verification only)
Once you have an actual Google AdSense publisher ID, set build environment ADSENSE_PUBLISHER_ID to pub- followed by the 16 digits from your account. The build emits ads.txt and the verification meta tag on indexable pages; no ad script or impression request is created. Compare the ads.txt row to the exact account-provided snippet. Add typingmint.com in AdSense, verify ownership, request site review. Ads must remain OFF until site Ready, privacy/consent configuration and child-audience assessment are complete. Use Google-certified CMP where required; GA4 consent is not ad consent. Avoid Auto Ads on transaction, verification, certificates and private pages. Add manually placed ads only to eligible free content pages after policy review, away from typing controls and with stable layout. Keep all free tests, games, lessons, language tools and results free.
- https://support.google.com/adsense/answer/7584263
- https://support.google.com/adsense/answer/13554116
- https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
- https://razorpay.com/docs/webhooks/validate-test/
- https://developers.cloudflare.com/d1/get-started/

This is a development implementation, not a live revenue launch. No account approval or secret configuration has been performed.
