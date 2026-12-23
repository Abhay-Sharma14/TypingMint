# TypingMint v1.2.1

Browser-only typing practice website for https://typingmint.com. No dependencies, database, keys, accounts, analytics or advertising scripts required.

## Run locally
Requires Node.js 20+. `npm run dev` builds and serves on http://localhost:4173. `npm test` runs scoring tests. `npm run build` regenerates `dist/`.

## Deployment
- Cloudflare Pages: connect a GitHub repository and choose no framework, build command `npm run build`, output `dist`. Or upload the separate deployment ZIP directly; direct-upload projects cannot later switch to Git integration without creating a new project.
- Vercel: import repository using the supplied `vercel.json`. Choose a plan permitting commercial use if monetizing.
- Other static hosting: upload contents of `dist/` with index files, HTTPS and custom domain.
- Configure DNS using your host's exact domain setup instructions. Do not delete email MX or TXT records. Set one canonical domain, https://typingmint.com, and redirect www to it.

## Features
Timed English tests (15s, 30s, 1m, 2m, 5m), untimed English and Unicode Hindi practice, Java/JavaScript/Python/SQL practice, keyboard test, WPM calculator, local history, dark mode, responsive layouts, static metadata, sitemap, robots, privacy/terms/about and 404. Hindi supports local phonetic conversion and direct Unicode input; no exam-specific scoring or legacy fonts. Scores are based on final text, not total keystrokes.

## Before public launch
Run browser smoke tests using the checklist below. Review privacy and terms, add a real contact channel, verify logo/name rights and hosting setup. Do not claim official exam affiliation. No paid features, Google Analytics, AdSense, login or server-side features included. When adding analytics or advertising, update the privacy notice, consent controls as applicable, and authorized ads.txt.

## Browser smoke checklist
1. Open every link; select each duration and type text. Confirm timer begins on input, finishes automatically, displays accuracy and history; restart clears state.
2. Type wrong characters then correct using Backspace. Confirm score changes. Check paste is allowed and marks the attempt as assisted; assisted results must not be saved or counted as achievements.
3. Open Hindi practice and type with a real Hindi IME; test composed characters. Check code indentation with Tab, Escape then Tab to leave.
4. Keyboard tester: focus keyboard, press A, reset. Calculator: 250 characters, 10 incorrect, 60 seconds = 48 WPM; invalid numbers show validation.
5. Switch dark theme, reload, verify persistence. Test desktop/mobile layout, accessibility and no JS console errors.
6. Confirm HTTPS, sitemap.xml, robots.txt, canonical URLs, 404 and DNS redirects in production.

## Source structure
`src/` engine, content, styles and browser UI; `scripts/` static build and local server; `public/` icons, branding, hosting headers; `tests/` unit and static build checks. `dist/` is generated locally and not committed.

## Hindi tools
The Hindi practice page defaults to English-to-Hindi phonetic input. Space/punctuation commits the word; the preview includes the current word. Direct Unicode remains available. The separate `/english-to-hindi-typing/` page supports copy and TXT download. This is a local dictionary with approximate fallback, not a full IME or official exam keyboard.

## Learning release
Includes 12 original guided lessons, local lesson completion and achievements, missed English-letter drills, custom text practice, a 30-second Word Sprint game and printable personal practice records. No school accounts, network services or accredited certificates. Clear learning data via Progress. Custom text is not saved in history.

## V1.2 quality-first expansion
Exam profiles use original passages and clearly labeled practice-only scores. CGL/CHSL/RRB/CPCT settings are grouped on one page. Typewriter drills cover selected shared key sequences only, not full Kruti Dev or Remington input. Daily challenge uses local dates; accuracy game, grouped tool navigation and a highlighted keyboard are included. Duration variants remain directly accessible but canonicalize to the main test and are excluded from the sitemap. No mass keyword pages or fabricated claims. Review official exam notices before claiming fidelity. Clear site data to remove all local records.

## Release gate
Run `npm test` (includes a production build) on Node.js 20+. Check every page at desktop and mobile widths; use the browser checklist in RELEASE-CHECKLIST.md. No production release until the tests, contact/privacy review and domain setup are verified. Canonical tags, not noindex, consolidate duration variants; personal utility pages use noindex.

## Optional GA4 analytics
Production only, opt-in, basic consent gate. Turn Enhanced measurement OFF in GA4 before validation. No advertising signals or ads consent; only sanitized page paths and allowlisted practice metrics are sent by our code. Footer Analytics settings supports rejecting or withdrawing. Review the privacy notice and GA4 settings, including child audience requirements, before broader rollout. Test via Realtime after accepting analytics, then verify no Google requests before consent or after rejection. Localhost never loads Google Analytics.

## Support
Contact page: https://typingmint.com/contact/. Verified incoming support alias: support@typingmint.com, using Cloudflare Email Routing. The page uses a mailto link, not a submission form. Outgoing mail from the custom address is a separate configuration. Never expose the forwarding destination on the public site. The privacy notice covers support correspondence.

## Organic search and mobile polish
Six existing tool pages include practical guidance instead of creating duplicate keyword-targeted URLs. The optional analytics panel is in normal document flow before the footer; footer links wrap at narrow widths. The browser smoke suite checks 320px through 1440px and forces the consent UI visible locally without loading Google Analytics. Actual browser and production verification remain release steps.

## Experimental global release (v.0.0)
249 ISO country/territory options; practical CLDR-derived recommendations, not exhaustive official-language lists. India includes all 22 scheduled languages plus English and Bhojpuri. Starter texts in selected languages need native-speaker review; remaining choices support custom text. Unicode keyboard/IME required. Existing Hindi phonetic tool is separate. Indian exam links displayed for India; direct exam URLs remain accessible. No international exam profiles, no forced redirects, no per-language SEO spam. Country endpoint returns only country code, with browser fallback/manual override. Do not deploy to production until reviewed. UI localization, more passages, non-Hindi phonetic input, verified regional exam profiles remain future work.

Local development: `npm run dev` exposes a mock country endpoint returning null so browser locale/manual selection can be tested without Cloudflare. Browser smoke tests check India/Tamil and Japan/Japanese choices, custom-only languages, and persistence; run them before merging. To test actual Cloudflare country detection use a separate preview environment, never `wrangler deploy` from this branch to the live Worker.

### Region simulation
India-only header links (India exams, Hindi typing, Hindi converter) are hidden until the selected region is India. Manual region persists across pages and overrides detected country. Direct URLs remain accessible in all countries. For Windows CMD, `set TYPINGMINT_COUNTRY=JP` then `npm run dev`; use `set TYPINGMINT_COUNTRY=` to return to browser-locale fallback. For PowerShell use `$env:TYPINGMINT_COUNTRY='JP'`. The mock is local-only. Clear saved region/site data or use a new incognito session to exercise automatic detection. Browser suite includes country simulation for IN/US/DE/FR/JP/BR/SA/KR. UI remains English; country selection changes practice language recommendations, not full-site translation.

### Focused rollout and release discipline
`v.0.0` is the development branch; merge into the intended `v1` release branch only after approval and successful full testing. Production deployment remains separate. The compact country button opens a searchable dialog (common regions first, search all 249 codes). Only India exams is shown in the header for India; Hindi phonetic practice and converter remain in the Languages hub. 24 priority languages (12 Indian-market, 12 international) each have three starter passages; Chinese has simplified and traditional variants. Custom Unicode is one separate choice, not hundreds of empty language entries. The homepage offers a language shortcut while preserving the English timed test. These are native Unicode practice tools; native review, phonetic inputs beyond Hindi, full translations, and verified regional exams are still pending. No mass SEO pages or forced country redirects.

### Language tools expansion (development)
Three reusable tools: /language-typing-studio/, /online-keyboards/, /kruti-dev-unicode-converter/. The studio uses the existing Hindi converter plus approximate script rules and starter dictionaries in nine additional Brahmic-script languages; Urdu is dictionary-only, not a full phonetic IME. All 24 languages have character palettes; Japanese/Chinese/Korean need system IMEs for full composition. These are not official keyboard layouts. Output is editable, and copy, text download and print are local. The font converter vendors the MIT-licensed upstream engine at e2fa37fc57e1e1bcce8ce3a3cf4f2c6206f0c876; license notices are served publicly. The conversion is for Kruti Dev 010, not Chanakya, and mixed text may need manual correction. Global practice includes short word drills and expanded results; standard tests include detailed estimated WPM, omissions and physical Backspace count. No claim of official exam scoring. State recruitment profiles, comprehensive native language review, full phonetic IME accuracy, certified layouts and full translation remain release work. No automatic deploy or mass keyword pages.

Regional practice now includes character, word and passage drills for the curated 24 languages; they are not full certified layout lessons. India Exams also provides a generic configurable state-language timed practice mode for the 12 priority Indian-market languages, with a custom passage and 1/5/10/15 minute options. It is explicitly not an official state exam simulator. Exam/daily results include final alignment diagnostics, IME composition handling and Backspace counts. Browser smoke scenarios cover regional editor, character insertion, font conversion round trip and custom Tamil timed practice.

XKB 2.42 InScript-family alphanumeric layouts (10 languages) are available in the on-screen keyboard; physical key mapping applies only inside its output field, with Shift and available AltGr layers. Missing positions are explicitly disabled; mobile displays wrapped rows. This is a Linux reference implementation, not a complete enhanced InScript or Remington GAIL engine. Extra regional vocabulary is original starter data, still subject to native-language review.

Mobile navigation collapses behind a menu button; homepage tools are grouped by skill, writing, keyboard/conversion and India exam preparation. The studio has aligned desktop editor columns, stacked mobile fields and a live grapheme count. Mobile browser smoke scenarios cover navigation and physical/clickable InScript keys. Native browser run is still a release gate.

Experimental browser-native translation is provided in the Language Studio. Unsupported browser/device/pairs show an unavailable message. No remote translation service, no new indexed SEO page. Official exam information links and Remington GAIL native keyboard reference are provided; full contextual browser Remington and verified state-specific scoring remain pending.

## Certificate monetization (development only)
The certificate service is disabled by default. D1 binding CERT_DB, migration, Razorpay test credentials and Turnstile are required; see CERTIFICATE-SETUP.md. No real payment or deployment has been initiated. Server recomputes position-aligned English typing score after 600 seconds, but unproctored client text can be fabricated; a certificate verifies the issued record, not identity or human-only input. Price is INR 99 (9900 paise) server-side; all ordinary practice remains free. Use a separate test database and staging hostname. Test certificates must never be represented as live credentials. A private recovery token is required for purchase recovery; public verification returns name and performance only. Full refund revokes the record. Email delivery is optional and requires Resend configuration.

Certificate frontend, public lookup and local QR generation are included in development. See CERTIFICATE-SETUP.md for the test resources, payment webhooks, retention, release gates and AdSense verification. Ordinary practice remains free and the existing local practice record is still available. Paid assessment and verification pages are noindex and skip analytics. AdSense publisher ID is optional; build produces site verification only and never loads ads.

### Site-wide visual system
All generated pages now share a compact product header, neutral typography, flat statistic strips, restrained surfaces, and a branded responsive footer. The home workspace comes before the language shortcut and grouped directory; the directory and related tools use concise text rows instead of repetitive cards. Regional practice settings are grouped and optional custom passages are collapsed. Existing tool routes, canonical URLs, indexability, analytics consent, prices, and payment configuration are retained. `site-design.css` is a separate screen-only design layer; print styles are unchanged. Native browser tests remain a release gate.

### Mint & Sunshine visual identity
Original lightweight SVG keyboard and feature illustrations, with blue for learning, mint for language, warm yellow for India exam practice, lavender for certificates and coral for games. The English test remains immediately available above the feature paths, with neutral scoring and typing controls. Tools opens a compact in-page link menu rather than a full explorer or another page. Programming practice is removed from prominent home discovery while its existing routes remain available. Hindi writing is clearly labeled phonetic transliteration; common English sound/name examples are improved, suggestions only show alternatives, and output is editable. No full translation accuracy or complete dictionary is claimed. No production deployment or payment changes.

## v0.2 growth (preview)
Manual timed result scorecards, guest friend challenge links and optional free practice accounts with email sign-in and recent cloud progress. See [PRACTICE-ACCOUNT-SETUP.md](PRACTICE-ACCOUNT-SETUP.md) for the isolated database migration, staging configuration, privacy details and release gates. Account functionality remains disabled by default; existing free tools and certificate settings are unchanged.

### Business Pilot invitation links
The dashboard stores only invitation token hashes in D1. For repeatable Copy Link across reloads and devices, configure a dedicated, stable, randomly generated secret (at least 32 characters) named `BUSINESS_INVITE_SECRET` in the Worker. Set it through Cloudflare's encrypted secret settings or your existing Wrangler secret workflow; never commit it or reuse a payment/Turnstile secret. Without this secret, newly generated links can be copied during the current dashboard session. Older random links and links issued before a secret rotation can be replaced only with explicit owner confirmation; replacement invalidates the old URL, preserves expiry and uses no extra invitation quota. Started, completed, revoked and expired invitations cannot be replaced. No new database migration is required.
