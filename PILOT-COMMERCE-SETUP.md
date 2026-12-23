# TypingMint pilot and commerce activation

## Architecture
The repository is a static-generated React-free web app backed by Cloudflare Workers and D1. Migration 0007 extends the existing production tables (preserving all historical data) and exposes the requested organization, batch, candidate, entitlement and certificate data via SQL views. Existing account sessions and payment-provider verification remain the sources of truth.

## Stage before accepting money
1. Use a separate staging Worker and D1 database. Apply migrations 0001–0009 in order:
   `npx wrangler d1 migrations apply typingmint-cert-test --remote --config wrangler.certificates.example.jsonc`.
2. Enable the four feature flags already listed in the staging config; keep CERTIFICATE_MODE=test. Configure TURNSTILE_SITE_KEY, TURNSTILE_SECRET, RESEND_API_KEY and CERT_FROM_EMAIL (verified sender). Test email delivery and login, not only the UI.
3. For Razorpay India, choose a matching test/live mode and configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET (certificate) and RAZORPAY_EXAM_WEBHOOK_SECRET (exam). Do not configure DODO_PAYMENTS_ENVIRONMENT for certificate Razorpay checkout. Webhook endpoints: /api/certificates/webhook and /api/growth/exam/razorpay-webhook. Enable capture and refund events. Existing Dodo integration can be used for global exam checkout with environment-specific USD product and webhook credentials; without a configured global provider, show early access.
4. For manual India payments only, set MANUAL_PAYMENTS_ENABLED=true and MANUAL_UPI_ID and/or MANUAL_PAYMENT_LINK (HTTPS Razorpay merchant link). Use a merchant-owned verified destination; never a sample VPA. Test mode hides real payment links and QR. No merchant configuration means early-access lead collection, not a fake payment form. Manual and automated checkout are mutually exclusive for an eligible buyer; existing orders retain their provider.
5. Run npm test, npm run test:browser, and actual staging purchase, webhook/refund, login/recovery, certificate download/verify and reusable/individual candidate tests. Test mobile and all 24 practice languages.
6. Once verified and backed up, apply outstanding migrations through 0009 to production D1 before deploying the frontend and Worker together. Change production feature flags to true and CERTIFICATE_MODE to live only after establishing matching live credentials and signed webhook configuration. Never mix staging and production data. Production flags were deliberately not changed by this patch.

## Manual review (trusted operator only)
Read pending requests from manual_payment_requests using a restricted D1 operator account. Check the actual merchant settlement, amount ₹99, currency INR, unique reference, buyer/order and payment environment. Do NOT trust a screenshot or UTR alone. After confirmation, execute a parameterized equivalent of:

```sql
UPDATE manual_payment_requests
SET status='approved', reviewed_at=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE id='REPLACE_WITH_VERIFIED_REQUEST_ID'
  AND environment='live' AND status='pending';
```

The database trigger atomically grants the corresponding entitlement or issues a unique certificate ID, and aborts if the pending order is missing. Refresh purchase status to retrieve it. Duplicate references are refused; never approve one transfer twice. For suspected duplicates, refunds, rejected references or incorrect amounts, contact the buyer and reconcile manually; do not ask the buyer to pay twice. A rejected request is not an entitlement. For refunds of manually approved orders, the operator must revoke the affected exam_pack_orders or certificate_attempts row and record the refund as appropriate; provider webhooks cannot reconcile manual transfers.

## Pro onboarding
Early access forms save to pro_leads. Business requests require Turnstile (business_lead action) and store the selected pricing region (IN or GLOBAL) from migration 0008. The API accepts up to ten attempts per IP per hour and saves one request per business email per rolling 24 hours. Follow up manually within 24 hours. The form does not send checkout links automatically. After contacting an organization, verifying payment and agreeing the subscription terms, a trusted operator can set business_orgs.plan='pro' for that organization. No automatic recurring subscription billing is implemented; manually manage renewal and downgrade. Pro permits unlimited batches and up to 1,000 invitations per UTC calendar month. Current invitations count toward the free pilot quota when created (including expired/revoked invitations); the Pro count includes current-month individual and public-link joins, including expired/revoked invitations. Upgrading does not reset the current month usage. Reusable links consume one slot per join. Individual invite tokens are hashed at rest; see README for optional BUSINESS_INVITE_SECRET and explicit legacy replacement. Migration 0009 adds a separate candidate-provided name or roll number. Existing organizer references and completed results are preserved. Candidate identity is captured with consent before a new assessment starts; previously started sessions can resume.

## Scoring
Batch review: Pass = both thresholds met; Needs review = at least 90% of target WPM and within 3 percentage points of accuracy target; otherwise Below threshold. Results are unproctored, not identity verification. The exam score uses practice targets, not official recruitment pass/fail or scoring rules. Three catalog previews are free; general free exam practice is still unrestricted. Purchase history is recovered via verified email sign-in. Certificate claim and recovery remain separate verified-email/private-key flows. Cloud practice sync is optional and requires no account for local practice.

### Optional Business checkout and WhatsApp
Business subscription checkout is separate from the ₹99 certificate/Exam Pro products. When merchant-owned hosted **subscription** checkout URLs have been verified for ₹999 INR/month and $19 USD/month, configure `BUSINESS_CHECKOUT_IN_URL` (Razorpay) and `BUSINESS_CHECKOUT_GLOBAL_URL` (Stripe or Dodo) in the live Worker. Use the provider's trusted HTTPS hosted links and verify the recurring amount, currency, taxes, cancellation terms, merchant identity and destination before enabling. These links are exposed only when CERTIFICATE_MODE is live and the business service is enabled. The app does not automatically grant plan access on a redirect: a trusted operator verifies settlement and handles renewal/downgrade as above. If no regional URL is configured, Upgrade opens the existing request form. Do not reuse a one-time exam or certificate link for a subscription.

Set `BUSINESS_WHATSAPP_NUMBER` to the public business number in international digits (country code, no spaces); the WhatsApp button only appears when a valid number is configured. No personal number or sample payment destination is included.
