const emailForm=` <div id="practice-login" hidden>
 <p class="hint" id="practice-sync-subtitle">Sign in with a one-time email link to back up your WPM, streaks, and lessons across desktop and mobile. No password needed.</p>
 <form class="biz-form" method="dialog" id="practice-login-form">
 <label for="practice-email">Email address<input id="practice-email" class="field" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com" autofocus></label>
 <div id="practice-captcha"></div><button class="btn primary" id="practice-send" type="submit" disabled>Send Sign-In Link →</button>
 <p id="practice-login-status" role="status"></p><button type="button" class="btn" id="practice-retry" hidden>Retry sign-in</button>
 </form><p class="practice-sync-privacy"><a href="/privacy/">Privacy notice</a></p></div>
`;
export const practiceSyncDialog=`<dialog id="practice-sync-dialog" class="biz-dialog" aria-labelledby="practice-sync-title" aria-describedby="practice-sync-subtitle">
 <div class="biz-dialog-head"><div><span class="mint-tag">CROSS-DEVICE SYNC</span><h2 id="practice-sync-title">Sync Your Progress</h2></div><button class="btn" type="button" id="practice-sync-close" aria-label="Close">×</button></div>
${emailForm}</dialog>`;
const practiceView=dashboard=>`<div class="mint-growth-page"><section class="mint-growth-hero"><span id="practice-tag" hidden>✨ USER DASHBOARD</span><h1>My Practice<span id="practice-spark" aria-hidden="true" hidden> ⌨️✨</span></h1><p>Keep building your typing skills. See your progress, pick up a lesson, and keep your streak going.</p><div class="practice-identity">
<span id="practice-checking" role="status">Checking account…</span>
<span class="mint-status mint-status-live" id="local-mode-status" hidden>💾 Local Mode Active — Progress saved on this browser (No sign-up needed)</span>
<a id="practice-sign-in" href="#practice-sync-dialog" aria-haspopup="dialog" aria-controls="practice-sync-dialog" hidden>Sign in to sync →</a>
<span class="mint-status mint-status-live" id="cloud-identity" hidden><span>☁️ Cloud Sync Active · <bdi id="practice-user"></bdi></span></span>
<button class="btn mint-outline" id="practice-logout" hidden>Sign Out</button>
<p id="practice-baseline" class="practice-baseline" hidden>Start with a 1-min test to set your baseline WPM.</p>
</div></section>
<section class="panel mint-bento mint-rainbow" aria-labelledby="practice-title" id="practice-summary"${dashboard?'':' hidden'}>
<h2 id="practice-title">${dashboard?'Practice Dashboard':'Local Practice Dashboard'}</h2>
<p id="progress-status" role="status"></p><div id="practice-sync-toast" class="practice-sync-toast" role="status" aria-live="polite" hidden></div>
<div id="practice-metrics" class="mint-grid mint-grid-three mint-practice-metrics" hidden><article class="mint-stat mint-emerald"><span>Best WPM</span><strong id="local-best-wpm">0</strong><small id="practice-wpm-note">Words per minute</small></article><article class="mint-stat mint-sky"><span>Lessons Completed</span><strong id="local-lessons">0 / 12</strong><small>Touch typing lessons</small></article><article class="mint-stat mint-purple"><span id="local-streak-label">Current Streak</span><strong class="mint-streak-number" id="local-streak-value"><span aria-hidden="true" class="mint-streak-icon">🔥</span><span id="local-streak">0 days</span></strong><small id="local-streak-note">Complete 1 test today to start your streak!</small><span id="practice-tests-label" hidden>Tests Completed</span><strong id="practice-tests" hidden>—</strong><small id="practice-tests-note" hidden>Total saved sessions</small></article>
<article class="mint-stat" id="practice-accuracy-card" hidden><span>Average Accuracy</span><strong id="practice-accuracy">Checking…</strong><small id="practice-accuracy-note">Across synced sessions</small></article>
</div><div class="mint-actions"><a id="local-primary-action" href="/1-minute-typing-test/" class="btn primary">Start 1-Min Test →</a><a id="practice-secondary" href="/typing-progress/" class="btn mint-outline">View Full Progress →</a>
<button id="practice-refresh" class="btn practice-ghost" type="button" hidden>Refresh Progress</button></div></section><section aria-labelledby="quick-practice-title" class="mint-quick-practice"><h2 id="quick-practice-title">Quick Start Practice</h2><div class="mint-grid mint-grid-three"><article class="mint-bento mint-emerald mint-quick-card"><h3>🔥 Today’s Challenge</h3><p>60s streak booster · A fresh shared passage every day.</p><a class="mint-quick-link no-underline hover:underline font-semibold" href="/daily-typing-challenge/">Try today's challenge →</a></article><article class="mint-bento mint-sky mint-quick-card"><h3>⌨️ Touch Typing Lessons</h3><p>12 structured lessons from home row to speed.</p><a class="mint-quick-link no-underline hover:underline font-semibold" id="quick-lessons-link" href="/typing-lessons/">Open lessons →</a></article><article class="mint-bento mint-purple mint-quick-card"><h3>📘 Exam &amp; Code Drills</h3><p data-region-only="global">US Civil Service &amp; Java, JS, Python, SQL, TS.</p><p data-region-only="IN" hidden>SSC CGL DEST, SSC CHSL, RRB NTPC, MP CPCT &amp; code drills.</p><div class="mint-quick-actions"><a class="mint-quick-link no-underline hover:underline font-semibold" id="practice-exam-link" href="/exam-typing-practice/">Exam practice →</a><a class="mint-quick-link no-underline hover:underline font-semibold" href="/#developer-practice">Code drills →</a></div></article></div></section><div class="mint-grid mint-grid-two mint-practice-links" id="practice-links" hidden><article class="mint-bento mint-sky"><h2>Already purchased a certificate?</h2><a class="mint-quick-link no-underline hover:underline font-semibold" href="/my-certificates/">Retrieve it with your email →</a></article><article class="mint-bento mint-purple"><h2>Cross-Device Cloud Sync</h2><p id="cloud-sync-description">Local progress is saved in this browser. Sign in to back up across devices.</p><a id="cloud-sync-link" href="#practice-sync-dialog" class="btn primary" aria-haspopup="dialog" aria-controls="practice-sync-dialog" hidden>Sync with Email →</a></article></div><section class="panel growth-panel mint-bento" id="cloud-sync" hidden><h2>Account &amp; Purchases</h2><p id="account-sync-status" role="status">Checking account availability…</p><div id="practice-redeem" hidden><p>Confirm the sign-in link you received by email.</p><button class="btn primary" id="practice-confirm">Sign in</button></div><div id="practice-dashboard" class="practice-cloud-content" hidden>
 <section aria-label="Purchases"><h3>Purchases</h3>
  <div class="practice-purchase-list">
   <div class="practice-purchase-row"><div><strong>Exam Pro Mock Pack</strong><small id="practice-exam-status">Checking access…</small></div><a class="practice-text-link no-underline hover:underline font-semibold" id="practice-exam-action" href="/exam-pro/" hidden>View Exam Pro →</a></div>
   <div class="practice-purchase-row"><div><strong>Certificate</strong><small id="practice-cert-status">Checking certificates…</small></div><small id="practice-cert-empty" hidden>No certificates earned yet</small><a class="practice-text-link no-underline hover:underline font-semibold" id="practice-cert-action" href="/my-certificates/" hidden>View certificates →</a></div>
  </div>
  <p class="practice-purchase-scope" id="practice-purchase-scope">Certificates purchased with another email can be accessed via <a class="practice-text-link no-underline hover:underline font-semibold" href="/my-certificates/">My Certificates</a>.</p>
 </section>
 <section aria-labelledby="practice-recent-title"><h3 id="practice-recent-title">Recent practice</h3><div id="practice-history" class="growth-history" aria-live="polite">Loading your progress…</div></section>
 <details class="practice-settings" id="practice-settings"><summary>Device history and account settings</summary>
  <div class="practice-settings-panel"><dl class="practice-account-facts"><div><dt>Account email</dt><dd id="practice-account-email"></dd></div><div><dt>Practice plan</dt><dd>Free cloud sync · No recurring subscription</dd></div><div><dt>Exam Pro access</dt><dd id="practice-plan-status">Checking access…</dd></div><div><dt>Certificate status</dt><dd id="practice-certificate-setting">Checking certificates…</dd></div></dl>
  <p>Local history remains on this device. New practice while signed in syncs automatically. Import existing results only if they belong to you.</p>
  <div class="mint-actions"><button class="btn" id="practice-import" type="button">Import device history</button><a class="btn" href="/typing-history/">Device history</a><a class="btn" href="/my-certificates/">Manage certificates</a><a class="practice-text-link no-underline hover:underline font-semibold" href="/privacy/">Privacy notice</a></div>
  <button class="practice-delete-link" id="practice-delete" type="button">Delete free practice account</button></div>
 </details>
 </div></section>
 <div id="practice-shared" class="practice-cloud-content" hidden>
 <details class="practice-settings" id="local-utility"><summary>Backup &amp; Restore</summary>
 <div class="mint-local-utility"><button type="button" class="mint-local-export" id="local-export">Backup local progress (JSON)</button>
 <button type="button" class="mint-local-export" id="local-restore">Restore from backup</button>
 <input type="file" accept=".json,application/json" id="local-file" hidden><span id="local-export-status" role="status"></span></div></details>
  <section id="practice-upgrades" hidden aria-labelledby="practice-upgrade-title">
  <h3 id="practice-upgrade-title">Take your practice further</h3>
  <p class="practice-purchase-scope" id="guest-purchase-note">Paid purchases are linked to your email. Sign in anytime to access them.</p><div class="mint-grid mint-grid-two">
   <article id="practice-exam-upsell" class="mint-bento mint-purple practice-offer" hidden>
    <h4>Exam Pro Mock Pack — <span id="practice-exam-price"></span></h4><p id="practice-exam-copy"></p><a id="practice-exam-unlock" class="btn primary" href="/exam-pro/">Explore Exam Pro →</a><small>One-time purchase</small>
   </article>
   <article id="practice-cert-upsell" class="mint-bento mint-sky practice-offer" hidden>
    <h4>Verifiable Skill Record — <span id="practice-cert-price"></span></h4><p id="practice-record-copy">10-minute assessment · Downloadable PDF + verification QR.</p><a id="practice-record-action" class="btn primary" href="/certificate/">Get Skill Record →</a><small id="practice-record-note">Optional one-time purchase</small>
   </article>
  </div>
 </section>
 <aside class="practice-next-step" id="practice-next" hidden><div><h3>Recommended Next Step</h3><p id="practice-next-copy">Start a 1-minute test to build your baseline.</p></div><a class="btn mint-outline" id="practice-next-action" href="/1-minute-typing-test/">Start 1-Min Test →</a></aside>
 <p class="practice-business-link">Are you a coaching institute? <a class="practice-text-link no-underline hover:underline font-semibold" href="/for-business/">Try Business Pilot →</a></p>
 </div></div>
${practiceSyncDialog}`;
export const accountPage=practiceView(false);
export const myPracticePage=practiceView(true);
export const challengePage=`<section class="hero tool-heading mint-growth-hero"><h1>Challenge a friend</h1><p>Same passage, same timer. Beat a friend’s score — no account required.</p></section><section class="panel growth-panel"><div class="growth-metrics"><div><span>Time</span><strong id="challenge-time">60s</strong></div><div><span>WPM</span><strong id="challenge-wpm">0</strong></div><div><span>Accuracy</span><strong id="challenge-accuracy">100%</strong></div></div><p id="challenge-opponent" class="mint-status mint-status-live"></p><div id="challenge-prompt" class="prompt growth-prompt" aria-label="Typing prompt"></div><label for="challenge-input">Start typing to begin</label><textarea id="challenge-input" class="field" rows="4" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="growth-toolbar"><button class="btn" id="challenge-reset">Restart</button><button class="btn" id="challenge-new">New challenge</button></div><div id="challenge-result" class="result" hidden><h2 id="challenge-result-text"></h2><p id="challenge-compare"></p><div class="growth-toolbar"><button class="btn primary" id="challenge-share">Share challenge</button><button class="btn" id="challenge-copy">Copy challenge link</button><button class="btn" id="challenge-image">Download scorecard</button></div><p id="growth-share-status" role="status"></p></div><p class="hint">Challenge scores are self-reported from the browser and are not verified certificates.</p></section>`;

export function clearLocalDialog(id,title,description,buttonLabel){
 return `<dialog class="biz-dialog local-reset-dialog" id="${id}" aria-labelledby="${id}-title">
 <h2 id="${id}-title">${title}</h2><p>${description}</p>
 <div class="local-reset-actions"><button type="button" class="btn" id="${id}-cancel" autofocus>Cancel</button><button type="button" class="btn local-reset-confirm" id="${id}-confirm">${buttonLabel}</button></div>
 </dialog>`;
}

export const historyPage=`<div class="mint-growth-page history-page">
 <section class="mint-growth-hero history-hero"><a class="history-back" href="/my-practice/">← Back to My Practice</a><h1>Your Typing History</h1><p>Review saved results stored in this browser. Up to 100 completed exercises.</p></section>
 <section class="panel mint-bento mint-rainbow history-card">
 <div id="empty" class="history-empty">
 <span class="history-empty-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
 <h2>No typing tests saved yet</h2><p>Take a quick timed test to start tracking your WPM, accuracy, and improvement over time.</p></div>
 <h2 id="history-results-title" hidden>Saved results</h2><div class="history" id="history-table" hidden><table><thead><tr><th>Date</th><th>Mode</th><th>Duration</th><th>WPM</th><th>Accuracy</th><th>Errors</th></tr></thead><tbody id="history-body"></tbody></table></div>
 <div class="history-actions"><a id="history-start" class="btn primary" href="/1-minute-typing-test/">Start 1-Min Typing Test →</a><button class="btn" id="history-export" type="button" disabled>Export CSV</button><button id="clear-history" class="local-reset-link" type="button" hidden>Clear history</button></div>
 <p id="history-status" role="status"></p></section>
 <section class="history-related"><h2>Related Tools</h2><div class="history-related-grid">${[
 ['Keyboard Tester','keyboard-test','Check your keyboard and key combinations.'],
 ['WPM Calculator','wpm-calculator','Calculate your typing speed and accuracy.'],
 ['Daily Challenge','daily-typing-challenge','Build a consistent daily typing habit.'],
 ['Touch Typing Lessons','typing-lessons','Build muscle memory step by step.']
 ].map(([name,slug,description])=>`<a class="history-tool-card" href="/${slug}/"><div><h3>${name}</h3><p>${description}</p></div><span aria-hidden="true">→</span></a>`).join('')}</div></section></div>
 ${clearLocalDialog('clear-history-dialog','Clear typing history?','This removes typing results saved in this browser. Your cloud account records, lessons and certificates are unaffected. This cannot be undone.','Clear history')}`;

export const businessAuthPage=`<div class="mint-growth-page" style="max-width:600px;margin:24px auto">
<section class="panel mint-bento mint-rainbow" id="cloud-sync">
<a class="business-back" href="/for-business/">← TypingMint for Business</a>
<h1>Institute Login</h1><h2>Sign in to Business Portal</h2>
<p id="account-sync-status" role="status">Checking sign-in…</p>
${emailForm.replace('method="dialog"','method="post"').replace(/<p class="hint"[^>]*>.*?<\/p>/,'<p class="hint">Use your institute email to receive a one-time link for managing batches, invitations and results.</p>')}
<div id="practice-redeem" hidden><p>Confirm your email link.</p><button id="practice-confirm" class="btn primary">Sign in</button></div>
<div id="business-retry" hidden><a class="btn primary" href="/auth/business/">Retry sign-in</a> <a class="btn" href="/for-business/">Back to Business</a></div>
</section></div>`;
