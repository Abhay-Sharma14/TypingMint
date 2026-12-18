# v0.2 growth — preview and release gates

Branches: develop and test in feature/v0.2-growth; do not deploy this change to the production Worker or merge automatically.

## Features
* Completed manual timed tests have a downloadable 1080 × 1080 PNG scorecard and native sharing (with download fallback).
* Friend challenge: deterministic versioned English word list, same 60-second timer, comparison by WPM then accuracy. No account required. The link stores seed and optional self-reported score in its fragment; no names, email or passages. It is not anti-cheat or a verified record.
* Optional free email sign-in independent of certificate purchases. Up to 250 latest cloud practice metrics and completed lesson IDs; the existing device history still works and can be imported deliberately. Signed-in lesson completion restores course unlocks. Guest and signed-in device history is still local; cloud results are separate in My practice. No Google OAuth yet.
* Existing device-only personal bests, key heatmaps and streaks are not synchronized in v0.2. No typed text or custom passages are uploaded to the account service.
* Cloud sync is asynchronous; failed batches are retained in the current tab session and retried on My practice. Closing a tab during an unsuccessful sync can lose its cloud pending queue; local results remain available for manual import. Review privacy/child audience requirements before enabling accounts.

## Preview environment (before production)
1. Use a separate Cloudflare Worker preview/staging project with a separate D1 database bound as CERT_DB. Do not run migrations against the live database until approved. Apply migrations 0001–0004 in order to staging. The free account tables use their own namespace and do not depend on paid assessment mode.
2. Configure PRACTICE_ACCOUNTS_ENABLED=true in the staging Worker. The checked-in default is false. Configure RESEND_API_KEY and PRACTICE_FROM_EMAIL (or existing CERT_FROM_EMAIL) and TURNSTILE_SITE_KEY and TURNSTILE_SECRET. Use a verified sending domain, and authorize the exact staging hostname in Turnstile.
3. Test sign-in on HTTPS with actual email delivery and security check, in two browsers. Sign in through the one-time link, complete a typing test and lesson in browser A, verify My practice in browser B and restore course unlocks. Verify replay/expiration, logout, and cloud account deletion. Account cookies are host-only and secure; no production secrets in Git.
4. Run npm test and npm run test:browser with Playwright installed. For a locally installed Chromium, set TYPINGMINT_CHROMIUM to its executable path.
5. Verify scorecard download/share on Android/iOS and desktop, friend challenge same prompt and comparable score, and no score sharing on assisted typing.
6. Verify the production preview's privacy disclosure. Obtain release approval separately, then apply migration 0004 to the production D1 before deploying the Worker, set the required production secrets and feature flag, and verify Resend/Turnstile in production. Certificate payment settings are untouched.

Production account login is deliberately disabled until database migration and service verification. Free practice and challenge do not require the account backend.

Additional targeted browser check: after building, run `node scripts/growth-browser.mjs` with Playwright/Chromium installed. It checks same challenge prompt, scorecard export, assisted blocking, account-unavailable fallback and narrow viewport widths.
