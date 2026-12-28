import {businessAccessDialog,examAccessDialog} from './early-access.mjs';
import {pilotAllowance,proAllowance} from './plans.mjs';
import {institutePrice} from './pricing.mjs';
import {mockCatalogPage,mockPreviewHref,mockModeLabel,EXAM_PACK_REGIONS,freePreviewMock,freePreviewMocks,mockCountLabel} from './monetize-core.mjs';
const panel=(id,body)=>`<section class="panel growth-panel" id="${id}">${body}</section>`;
const signIn='<p id="growth-login" hidden><a class="btn primary" href="/account/">Sign in for free</a> to continue. Then return here.</p>';
const status='<p id="monetize-status" role="status">Checking availability…</p>';
const timer=`<section id="pro-run" hidden class="panel growth-panel"><div class="growth-toolbar"><strong id="pro-time">Time</strong><span id="pro-live">0 WPM</span></div><div id="pro-prompt" class="prompt growth-prompt" aria-label="Typing prompt"></div><label for="pro-input">Type the passage manually using your keyboard</label><textarea id="pro-input" class="field" rows="5" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea><p id="pro-run-status" role="status"></p><div id="pro-result-next" hidden></div><button type="button" id="pro-submit" class="btn primary" hidden>Submit result</button></section>`;
const examFilters=(id,items,label)=>`<div class="mint-filter-group" role="group" aria-label="${label}" id="${id}">${items.map(([key,name])=>`<button type="button" class="mint-filter" data-filter="${key}" aria-pressed="${key==='all'}">${name}</button>`).join('')}</div>`;
const initialPage=mockCatalogPage('all','all',false,'US');
const initialMocks=initialPage.items.map(m=>`<article class="mint-mock-card" data-profile="${m.profile}" data-language="${m.language}" data-mode="${m.mode}"><h3>${m.name}</h3><div class="mint-mock-meta"><span class="mint-tag mint-sky">${mockModeLabel(m,'US')}</span><span class="mint-tag">English</span><span class="mint-tag">${m.seconds/60}m</span></div><div class="mint-mock-actions">${freePreviewMock(m.id)?'<a class="btn" href="'+mockPreviewHref(m).replaceAll('&','&amp;')+'">Start Preview →</a>':'<a class="btn mint-unlock" href="#pro-panel">🔒 Unlock $4.99 →</a>'}</div></article>`).join('');
export const examProPage=`<div class="mint-growth-page"><section class="mint-growth-hero"><h1>Exam Pro Mock Pack 🎯</h1><p id="exam-pro-subtitle">${EXAM_PACK_REGIONS.US.subtitle}</p><div class="mint-actions"><a id="exam-pro-free-link" href="${mockPreviewHref(freePreviewMocks('US')[0]).replaceAll('&','&amp;')}" class="btn primary">Start Free Preview Mock →</a><a id="exam-pro-unlock-link" hidden href="#pro-panel" class="btn mint-outline">Unlock All 25 Mocks — $4.99</a></div></section>
<section class="panel mint-bento mint-rainbow" id="pro-panel" tabindex="-1">
 <div class="mint-status-row"><p id="monetize-status" class="mint-status mint-status-soon" role="status">Checking checkout availability…</p></div>
 <div class="mint-grid mint-grid-three"><article class="mint-stat mint-emerald"><span>Founding price</span><strong id="exam-price">$4.99</strong><small id="exam-price-note">One-time payment · Lifetime access to all 25 mocks · Price increases later</small></article><article class="mint-stat mint-sky"><span>Mock pack</span><strong>25 Simulations</strong><small id="exam-pack-duration">5-minute drills</small></article><article class="mint-stat mint-purple"><span>Your results</span><strong>Score History Included</strong><small>WPM, accuracy &amp; error reports</small></article></div>
 <p class="exam-history-note" id="exam-history-note" hidden>Score history saved under your purchase email — reopen anytime via magic link. <a id="pro-recover" hidden href="/account/?purpose=checkout">Sign in with purchase email →</a></p>
 <p class="mint-note">Lifetime access while TypingMint offers this pack and your account and purchase remain active. Digital pack purchases are final once unlocked, except duplicate charges, unresolved delivery issues or applicable consumer rights. <a class="exam-text-link no-underline hover:underline font-semibold text-emerald-700" href="/exam-pro-policy/">Purchase policy</a></p>
 <p id="growth-login" hidden><a id="pro-login-link" class="btn primary" href="/account/?purpose=checkout">Pay $4.99 &amp; Unlock Instantly</a> <small>Sign in with your purchase email before paying.</small></p>
 <div id="pro-order" class="mint-checkout" hidden>
  <label><input type="checkbox" id="pro-terms"> I accept the <a href="/exam-pro-policy/">mock pack purchase terms</a>.</label>
  <label><input type="checkbox" id="pro-authorized"> I am authorized to make this purchase.</label>
  <div class="exam-manual-payment" id="pro-manual" hidden>
   <p id="pro-manual-copy"></p><p id="pro-manual-vpa" hidden></p>
   <div class="exam-manual-destinations"><div id="pro-manual-qr" hidden></div><div class="exam-manual-links"><a class="btn mint-outline" id="pro-manual-upi" hidden>Open UPI app →</a> <a class="btn mint-outline" id="pro-manual-link" hidden target="_blank" rel="noopener noreferrer">Open payment link →</a></div></div>
   <label for="pro-manual-reference">I have paid — Enter UTR/Reference<input class="field" id="pro-manual-reference" maxlength="64" minlength="6" autocomplete="off" placeholder="UTR / payment reference"></label>
   <small>Access unlocks after manual verification. Do not pay again after submitting a reference.</small>
  </div>
  <button type="button" class="btn primary" id="pro-buy" disabled>Pay $4.99 &amp; Unlock Instantly</button>
 </div>
 <div id="pro-payment-support" class="exam-payment-support" hidden><p id="pro-support-copy"></p><div class="mint-actions"><button type="button" class="btn mint-outline" id="pro-billing-region" hidden>Switch to billing region →</button><a class="btn mint-outline" id="pro-whatsapp" target="_blank" rel="noopener noreferrer" hidden>Confirm on WhatsApp →</a><a class="exam-text-link no-underline hover:underline font-semibold text-emerald-700" href="/contact/">Contact support →</a></div></div>
 <div class="exam-checkout-utilities"><button type="button" class="btn mint-outline" id="pro-refresh" hidden>Refresh purchase and results</button><button type="button" class="exam-text-link" id="pro-unavailable" aria-haspopup="dialog" aria-controls="exam-access">Join Early Access</button></div>
</section>
<section class="mint-catalog"><div class="mint-section-head"><div><h2>Mock catalog</h2><p>4 free previews — one per exam category. Unlock the remaining 21 simulations with the paid pack.</p><div class="mint-region-switch"><span id="mock-region-label">Viewing: US Exams</span><span aria-hidden="true"> · </span><button type="button" id="mock-region-switch">Switch to India Exams</button></div></div><span class="mint-tag" id="mock-count" aria-live="polite">${mockCountLabel(initialPage)}</span></div>
 <label class="exam-strict-option"><input type="checkbox" id="pro-strict"> <span><strong>Included in Pro: <span id="pro-strict-label">Strict Practice Mode</span></strong><small>Locked timer, no corrections or live scores until finish.</small></span></label>
 ${examFilters('mock-profiles',EXAM_PACK_REGIONS.US.profiles,'Exam filter')}${examFilters('mock-languages',EXAM_PACK_REGIONS.US.modes,'Practice mode filter')}<div id="pro-mocks" class="mint-grid mint-mock-grid">${initialMocks}</div><div class="mint-catalog-more"><button type="button" class="btn mint-outline" id="mock-toggle" aria-controls="pro-mocks" aria-expanded="false" hidden>Show All 25 Mocks ↓</button></div><p id="mock-empty" class="mint-empty" hidden>No mocks match those filters. Try another language or exam.</p></section>
${timer}<section id="pro-history-wrap" class="panel mint-bento" hidden><h2>My mock results</h2><p class="mint-note">Latest 100 completed attempts across both catalogs. Switch regions to review the other catalog.</p><div id="pro-history" class="growth-history"></div></section><p class="mint-note">Independent practice simulations, not official recruitment tests or previous-year papers. Official marking rules and qualifying ranks may differ.</p></div>${examAccessDialog}`;
export const examProPolicy=`<section class="hero tool-heading"><h1>Exam Pro purchase policy</h1><p>Free government exam practice remains available.</p></section>`+panel('pro-policy','<h2>What is included</h2><p>One-time ₹99 INR base price in India (international price $4.99 USD, subject to regional checkout availability) for access to 25 original timed practice simulations per catalog (India and US); applicable taxes and final price are shown at checkout. No recurring charge. Lifetime access means repeat access to this pack while TypingMint offers it and your account and purchase remain active; refunds revoke access. Purchase is optional. Not affiliated with a government recruitment authority. Scores are practice metrics, not official results.</p><h2>Delivery and support</h2><p>Sign in to your free account and return after payment. Access is unlocked only after payment-provider confirmation. If payment has been made but access is unavailable, do not pay again; contact <a href="/contact/">support</a>. Verified duplicate payments, unresolved delivery failures and applicable consumer remedies are handled through support. A full refund revokes pack access. Local free practice remains available. Deleting your free account removes access and practice history; payment records may be retained for reconciliation and applicable obligations.</p><p><a href="/exam-pro/">Return to Exam Pro</a> · <a href="/privacy/">Privacy notice</a></p>');
const pilotCTA='Start Free Pilot →';
export const businessLanding=`<div class="mint-growth-page business-landing">
<section class="mint-growth-hero business-landing-hero">
 <h1>TypingMint for Business <span aria-hidden="true">🏢</span></h1>
 <span class="mint-status mint-status-live" id="biz-pro-active" hidden>Pro Plan Active</span>
 <p><strong>Built for Coaching Institutes &amp; Training Centers.</strong> Run multilingual typing assessments, manage student batches and track progress. Hiring teams can screen candidates, too.</p>
 <div class="mint-actions business-start-actions">
  <a class="btn primary" href="/dashboard/business/">${pilotCTA}</a>
  <button type="button" class="btn mint-outline" aria-haspopup="dialog" aria-controls="business-access">Contact Sales / Demo</button>
 </div>
 <p class="business-setup-note">No credit card required · Setup in 2 minutes · Works on mobile &amp; desktop</p>
 <p class="business-return">Already registered? <a class="business-login-link no-underline hover:underline text-emerald-700 font-semibold" href="/auth/business/">Institute Login →</a></p>
 <div class="mint-actions business-sales-actions">
  <a class="btn mint-outline business-whatsapp" id="business-sales-whatsapp" target="_blank" rel="noopener noreferrer" hidden>Chat on WhatsApp →</a>
 </div>
 <p class="business-response-note" id="business-sales-response" hidden>Usually replies within 2–4 working hours on WhatsApp</p>
</section>
<div class="mint-grid mint-grid-two business-audience">
 <article class="mint-bento mint-sky">
  <h2>Student Batches</h2><p class="mint-card-subtitle">Coaching Institutes &amp; Training Centers</p>
  <p class="business-presets"><strong>SSC CGL DEST, SSC CHSL, RRB NTPC, MP CPCT, State Clerk</strong> — English, Hindi &amp; more (24+ supported languages for general typing; preset languages vary).</p>
  <ul class="mint-checklist"><li>Share reusable batch or private individual invite links</li><li>Assign timed exam practice and set review targets</li><li>Track scores across student batches</li></ul>
 </article>
 <article class="mint-bento mint-purple">
  <h2>Candidate Screening</h2><p class="mint-card-subtitle">Hiring Teams</p>
  <ul class="mint-checklist"><li>Configure WPM and accuracy thresholds</li><li>Use shared prompts for consistent assessment</li><li>Review candidate results and export to CSV</li></ul>
 </article>
</div>
<section class="mint-bento mint-how">
 <h2>How it works</h2>
 <div class="mint-grid mint-grid-three">
  <article class="mint-step mint-emerald"><span>01</span><h3>Create your free pilot</h3><p>Sign in and set up your organization.</p></article>
  <article class="mint-step mint-sky"><span>02</span><h3>Choose a preset &amp; targets</h3><p>Select the exam, language, duration and review thresholds.</p></article>
  <article class="mint-step mint-purple"><span>03</span><h3>Invite students &amp; review</h3><p>Zero student sign-up. Share a link and review scores in your dashboard.</p></article>
 </div>
 <a href="/dashboard/business/" class="btn primary mint-pilot-cta">${pilotCTA}</a>
</section>
<section class="panel mint-bento business-dashboard-preview">
 <div class="business-preview-head"><h2>What you get in dashboard</h2>
 <a id="report-preview-link" class="business-report-pill" href="/institute-certificate-preview/" aria-haspopup="dialog" aria-controls="report-preview">Preview sample institute report →</a></div>
 <ul class="business-preview-grid">
  <li>Net WPM</li><li>Accuracy</li><li>Errors</li>
  <li>Threshold review (Pass / Needs Review / Below threshold)</li>
  <li>Student name / Roll No</li><li>Instant CSV export</li>
 </ul>
</section>
<section class="mint-grid mint-grid-two" id="biz-plans">
 <article class="mint-bento mint-emerald business-plan-card">
  <div class="business-plan-head"><h2>Free Pilot</h2></div>
  <strong class="business-plan-price">Free</strong>
  <ul class="mint-checklist">
   <li><strong>Up to ${pilotAllowance}</strong></li>
   <li>Basic individual and reusable invite links</li>
   <li>Basic score view and instant CSV export</li>
   <li>Exam presets and configurable WPM/accuracy thresholds</li>
  </ul><div class="business-plan-actions"><a class="btn primary" href="/dashboard/business/">${pilotCTA}</a></div>
 </article>
 <article class="mint-bento mint-purple business-plan-card" id="biz-upgrade">
  <div class="business-plan-head"><h2>Institute / Team Pro</h2><span class="business-popular">POPULAR</span></div>
  <strong class="business-plan-price" data-institute-price>${institutePrice('US').label}</strong>
  <ul class="mint-checklist">
   <li>Everything in Free Pilot</li>
   <li><strong>Unlimited batches</strong></li>
   <li><strong>Up to ${proAllowance}</strong></li>
   <li>Compare results across more batches and review your institute's assessment history</li>
   <li>Institute-branded QR Skill Records &amp; PDF reports</li>
   <li id="business-pro-support">Priority support &amp; onboarding</li>
  </ul><div class="business-plan-actions"><button type="button" class="btn" aria-haspopup="dialog" aria-controls="business-access">Request Pro access →</button></div>
 </article>
</section>
<p class="mint-note business-pilot-fineprint">No credit card required for pilot · Invitations expire after 7 days · Unproctored scores support human review only.</p>
</div>${businessAccessDialog}
<dialog id="report-preview" class="biz-dialog" aria-labelledby="report-preview-title">
 <div class="biz-dialog-head"><h2 id="report-preview-title">Sample institute report</h2>
 <a class="business-login-link" href="/institute-certificate-preview/" target="_blank" rel="noopener">Open in new tab ↗</a>
 <form method="dialog"><button class="btn" aria-label="Close preview" autofocus>×</button></form></div>
 <iframe title="Institute-branded certificate preview"></iframe>
</dialog>`;
export {businessDashboardPage as businessPortal} from './business-dashboard-view.mjs';
export const candidatePage=`<div class="mint-growth-page invite-page">
<section class="mint-growth-hero">
<span id="invite-org" class="mint-tag mint-emerald" hidden></span>
<h1 id="candidate-title">Typing assessment</h1><p id="candidate-info"></p>
</section>
<section class="panel mint-bento mint-rainbow invite-card">
<p id="monetize-status" role="status">Checking invitation…</p>
<form id="candidate-form" hidden>
<label id="invite-name-field" hidden>Student Name / Roll No<input class="field" id="invite-name" name="studentIdentity" maxlength="60" autocomplete="off" required placeholder="e.g. Priya Sharma or ROLL-024"></label>
<label class="invite-consent"><input id="candidate-consent" type="checkbox" required> I agree to share my name or roll number and scores with the inviting organization.</label>
<div class="mint-actions"><button class="btn primary">Start assessment →</button><a href="/privacy/" target="_blank" rel="noopener noreferrer">Privacy notice</a></div>
</form>
<div id="invite-test" hidden>
<div class="invite-hud"><strong id="invite-time"></strong><div class="invite-live-metrics" id="invite-live"><span id="invite-live-wpm">0 WPM</span><span id="invite-live-accuracy">— Accuracy</span></div></div>
<div id="invite-editor"><div id="invite-passage"></div><textarea id="invite-input" aria-label="Type the passage" aria-describedby="invite-passage invite-notice" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
<button type="button" id="invite-submit" class="btn primary" hidden disabled>Submit Assessment →</button>
<button id="invite-retry" class="btn primary" hidden>Retry submission</button>
</div>
<p class="mint-note" id="invite-notice">Unproctored assessment. Type directly on the passage. Pasting and dropping text are disabled.</p>
<div id="invite-result" hidden>
<div class="invite-stats">${[['Net WPM','wpm','emerald'],['Accuracy %','accuracy','purple'],['Errors','errors','sky'],['Correct Characters','correct','amber']].map(([title,key,tint])=>'<div class="mint-stat mint-'+tint+'"><span>'+title+'</span><strong id="invite-'+key+'"></strong></div>').join('')}</div>
<details><summary>View Submitted Passage</summary><h3>Original passage</h3><p id="invite-original"></p><h3>Your typing</h3><p id="invite-typed"></p></details>
<div id="invite-brand"></div>
<p class="mint-note">An optional certificate requires a separate 10-minute assessment.</p>
<div class="mint-actions"><a id="invite-cert" href="/certificate-assessment/" class="btn primary"></a><a href="/" class="btn mint-outline">Practice Free Tests →</a></div>
</div></section></div>`;
