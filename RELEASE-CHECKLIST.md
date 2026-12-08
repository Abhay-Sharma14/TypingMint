# TypingMint release checklist

## Automated
- Node 20+; run npm test (build and all unit/static regressions).
- Optional browser automation: `npm install --no-save --package-lock=false playwright`, `npx playwright install chromium`, `npm run test:browser`. The script starts its own local server on port 4175, checks routes and horizontal overflow at 360, 390, 768 and 1440 CSS pixels, and exercises core workflows. No production dependency added. Run manual keyboard focus, IME, print and real-device checks separately.
- Verify 404 response and robots.txt, sitemap.xml, static assets.

## Manual functional checks
- Timed test: type first words, confirm WPM and timer, backspace, end, retry, automatic expiry, duration change, history.
- Hindi: type niyamit abhyas and choose a suggestion, switch direct Unicode; converter copy and download. Test Hindi IME and mobile input.
- Lessons: complete full drill >=90%, verify next key/finger, progress; intentionally mistype to populate weak-key drill.
- Custom text: paste passage, then manually type it; verify no passage saved to history.
- Games: Word Sprint and Accuracy Quest; start, fail, finish, retry.
- Exam: switch each profile/language, change passage, start, confirm timer and live score; no official scoring claims. Legacy drills: exact case and next word.
- Daily: full minute, verify best, reload. Certificate: print preview, no controls in print. Theme: reload, contrast.
- Mobile: no horizontal body scroll, tap targets, readable stats, input keyboard, scroll within long passages. Short legal pages: footer at bottom.

## SEO and production
- One canonical domain HTTPS, www redirect, sitemap contains only indexable canonical URLs. Noindex private progress/history/certificate. Verify actual production status codes; no placeholder pages or fake reviews.
- Review official exam sources, verify all legacy drill mappings, review privacy/terms and add a real monitored contact channel before launch.
- Connect a separate hosting project to this repo, build npm run build, output dist, Node 22. Preview first. Do not change SignDealDocs DNS or hosting.
- Add typingmint.com and www.typingmint.com as custom domains and follow host-provided DNS records. Verify HTTPS and redirects; preserve existing mail records.
- Verify Search Console domain property via DNS TXT and submit https://typingmint.com/sitemap.xml after production is reachable. Analytics/ads later, after privacy and consent review.

- Clipboard accessibility: paste into a speed test, lesson, game and daily challenge; verify the assisted notice, no saved result/achievement, and that restarting clears the assisted state. Custom source and converter accept normal paste.
