import {businessAccessDialog} from './early-access.mjs';
import {pilotAllowance,proUpgradeSummary} from './plans.mjs';
import {reviewLabel,thresholdValues,completedResult,summarizeBusiness,displayAverage,candidateStatus,candidateReferences,invitationQuota,filterCandidates,escapeDashboard as e,PILOT_BATCH_LIMIT,PILOT_INVITE_LIMIT,BUSINESS_PAGE_SIZE} from './business-dashboard-core.mjs';
const action=(text,act,id='',style='')=>`<button class="btn ${style}" type="button" data-biz-action="${act}"${id?' data-id="'+e(id)+'"':''}>${text}</button>`;
const tag=(text,style='')=>`<span class="biz-tag ${style}">${text}</span>`;
const date=ms=>Number.isFinite(ms)?new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—';
export function dashboardTitle(value){
 return value.trim().replace(/[A-Za-z]+/g,word=>{
  if(/^(ssc|chsl|cgl|dest|rrb|ntpc|cpct|mp|usps|it|hr|us|bpo|tcs|nta|sql|ai|ielts|upsc|iit|jee|neet)$/i.test(word))return word.toUpperCase();
  if(/[a-z][A-Z]/.test(word))return word;
  return word[0].toUpperCase()+word.slice(1).toLowerCase();
 });
}
const count=(n,unit,plural=unit+'s')=>n+' '+(n===1?unit:plural);
const type=b=>b.type||'Timed typing assessment';
export const dashboardQuota=data=>data.organization?.plan==='pro'?'Pro Plan Active':`⚡ Pilot Account: ${data.batches.length} / ${PILOT_BATCH_LIMIT} Batches • ${data.invites.length} / ${PILOT_INVITE_LIMIT} Candidates Invited`;
function passRateBadge({completed,passRate,accuracy}){
 if(!completed)return tag('No results yet');
 if(passRate===0)return tag('0 passed');
 if(passRate>=80&&accuracy>=95)return tag('High Precision','biz-emerald');
 return tag('Needs Review','biz-amber');
}
export function dashboardKPIs(data,demo=false){
 const s=summarizeBusiness(data),quota=invitationQuota(data);
 const kpi=(label,value,note,color,extra='')=>`<article class="biz-kpi biz-accent-${color}"><h2>${label}</h2><strong>${value}</strong><p>${note}</p>${extra}</article>`;
 const progress=(n,max,label)=>`<progress value="${Math.min(n,max)}" max="${max}" aria-label="${label}"></progress>`;
 const pro=data.organization?.plan==='pro';return kpi('Active Batches',pro?s.batches:s.batches+' / '+PILOT_BATCH_LIMIT,pro?'Unlimited batches':count(Math.max(0,PILOT_BATCH_LIMIT-s.batches),'slot')+' remaining','emerald',pro?'':progress(s.batches,PILOT_BATCH_LIMIT,'Batch quota used'))+
 kpi(pro?'Invited This Month':'Candidates Invited',quota.used.toLocaleString('en-US')+' / '+quota.max.toLocaleString('en-US'),count(quota.remaining,'invitation')+' remaining'+(pro?' this month (UTC)':''),'sky',progress(quota.used,quota.max,'Invitation quota used'))+
 kpi('Average Speed',displayAverage(s.wpm,' WPM'),'From '+count(s.completed,'completed test'),'purple',demo?tag('+2.4 WPM · sample comparison','biz-purple'):'')+
 kpi('Pass Rate',displayAverage(s.passRate,'%'),'Across '+count(s.completed,'completed test'),'amber',passRateBadge(s));
}
export function dashboardBatches(data){
 if(!data.batches.length)return `<div class="biz-empty"><p>No testing batches yet.</p>${action('+ Create First Batch →','batch','','primary')}</div>`;
 return data.batches.map((b,i)=>{const s=summarizeBusiness(data,b.id);return `<article class="biz-batch ${i%2?'mint-sky':'mint-emerald'}"><div class="biz-batch-info"><div class="biz-batch-title"><h3>${e(dashboardTitle(b.title))}</h3>${tag('Active','biz-emerald')}</div><p>${e(type(b))} · Created ${date(b.created_at)}</p><div class="biz-batch-metrics"><span><b>${s.invited}</b> ${s.invited===1?'Candidate':'Candidates'}</span><span>Avg: <b>${displayAverage(s.wpm,' WPM')}</b></span><span>Avg: <b>${displayAverage(s.accuracy,'%')}</b> Accuracy</span><span>${count(s.completed,'completed test')}</span><span>Target: <b>${e(b.min_wpm)} WPM · ${e(b.min_accuracy)}%</b></span></div></div><div class="biz-row-actions">${action('View Results →','results',b.id,'primary')}${action('Send Invites','invite',b.id)}${action('Settings ⚙','settings',b.id)}</div></article>`;}).join('');
}
export function dashboardRows(data,query='',batch='all',page=0){
 const matches=filterCandidates(data,{query,batch}),pages=Math.max(1,Math.ceil(matches.length/BUSINESS_PAGE_SIZE)),current=Math.min(Math.max(0,page),pages-1),items=matches.slice(current*BUSINESS_PAGE_SIZE,(current+1)*BUSINESS_PAGE_SIZE);
 const labels=candidateReferences(data.invites);
 const html=items.map(i=>{const b=data.batches.find(x=>x.id===i.batch_id),status=candidateStatus(i),r=completedResult(i),review=reviewLabel(r,b);return `<tr><th scope="row">${e(labels.get(i))}</th><td>${e(dashboardTitle(b?.title||'Assessment'))}</td><td>${r?e(r.wpm):'—'}</td><td>${r?e(r.accuracy)+'%':'—'}</td><td>${r?e(r.errors):'—'}</td><td>${r?tag(review,review==='Pass'?'biz-emerald':review==='Below threshold'?'biz-below':'biz-amber'):''}<small class="biz-threshold-values">${e(thresholdValues(r,b))}</small></td><td>${tag(status,i.result?'biz-emerald':status==='Pending'?'biz-amber':'')}</td><td><div class="biz-candidate-actions">${status==='Pending'?action('Copy Link','copy-pending',i.id)+action('Resend','resend',i.id):action('Details →','detail',i.id)}</div></td></tr>`;}).join('')||'<tr><td colspan="8" class="biz-empty">No matching candidates.</td></tr>';
 return {html,current,pages,total:matches.length};
}
export function dashboardBatchOptions(data){return '<option value="all">All Batches</option>'+data.batches.map(b=>`<option value="${e(b.id)}">${e(dashboardTitle(b.title))}</option>`).join('');}
export function maskOwnerEmail(email){
 const value=String(email??''),at=value.lastIndexOf('@');
 const local=Array.from(value.slice(0,at));
 return at>0&&at<value.length-1?(local.length>1?local[0]:'')+'***@'+value.slice(at+1):'Signed-in account';
}
export function dashboardHeading(org,email){
 if(!org)return '<h1>Business Pilot Dashboard 🏢</h1><p>Private testing portal for your organization. Track batches, candidate speed, and evaluation metrics.</p>';
 const name=dashboardTitle(org.name);
 const initials=name.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
 const label=org.kind==='institute'?'Active institute':'Active organization';
 return `<h1>Business Pilot Dashboard</h1><div class="biz-identity">
 <span class="biz-monogram" aria-hidden="true">${e(initials||name[0])}</span>
 <div class="biz-owner"><span class="biz-identity-label">${label}</span><h2 dir="auto">${e(name)}</h2>
 <div class="biz-owner-email"><bdi>${e(maskOwnerEmail(email))}</bdi> · Owner</div></div>
 ${action('Sign Out','logout')}</div>`;
}
const demo={organization:null,batches:[],invites:[]};
export const businessDashboardPage=`<div class="mint-growth-page biz-dashboard" id="business-dashboard"><section class="mint-growth-hero biz-hero"><a href="/for-business/" class="biz-crumb no-underline hover:underline font-semibold">← Business Hub</a><div id="biz-heading">${dashboardHeading(null)}</div><div class="biz-hero-layout"><p class="mint-status mint-status-live" id="biz-quota">${dashboardQuota(demo)}</p><div class="biz-hero-actions">${action('+ Create New Batch','batch','','primary')}<span id="biz-invite-hint" title="Create a batch first to invite candidates" tabindex="0"><button type="button" class="btn" id="biz-invite" data-biz-action="invite" disabled aria-describedby="biz-invite-tip">+ Invite Candidates</button><span role="tooltip" id="biz-invite-tip">Create a batch first to invite candidates</span></span></div></div></section>
<div id="biz-notice" class="biz-mode-strip" role="status"><span id="monetize-status">Connect your organization to start your free pilot.</span><a href="/auth/business/" id="biz-login" hidden>Connect your account →</a><button type="button" class="btn" data-biz-action="setup" id="biz-setup" hidden>Create organization</button></div>
<div id="biz-quota-warning" class="mint-status mint-status-soon biz-quota-warning" hidden><span><span id="biz-limit-message"></span><span id="biz-warning-price"> Upgrade to Institute Pro for <span data-institute-price></span>.</span></span><button type="button" class="btn biz-pro-button" id="biz-upgrade-cta" aria-controls="business-access">Upgrade to Pro →</button></div><section class="biz-kpi-grid" id="biz-kpis" aria-label="Pilot metrics">${dashboardKPIs(demo)}</section>
<section class="panel mint-bento mint-rainbow biz-batches"><div class="biz-section-head"><h2>Active Testing Batches</h2><button type="button" class="btn" data-biz-action="refresh" id="biz-refresh" hidden>Refresh</button></div><div id="biz-batches">${dashboardBatches(demo)}</div></section>
<section class="panel mint-bento biz-candidates" id="biz-candidates"><div class="biz-section-head"><h2>Recent Candidate Activity</h2><div class="biz-filters" id="biz-filters" hidden><input class="field" id="biz-search" type="search" placeholder="Search candidates..." aria-label="Search candidates"><select class="field" id="biz-batch-filter" aria-label="Filter by batch">${dashboardBatchOptions(demo)}</select><button type="button" class="btn" data-biz-action="export" id="biz-export" aria-label="Export all candidate results as CSV" disabled>Export CSV ↓</button></div></div><p id="biz-copy-status" class="mint-note" role="status"></p><p class="biz-empty" id="biz-empty-activity">No candidate activity yet. Create a batch and invite students to see results here.</p><div id="biz-activity" hidden><div class="biz-table-scroll" tabindex="0" aria-label="Candidate activity, scroll horizontally if needed"><table class="biz-table"><thead><tr><th scope="col">Student name / Roll No</th><th scope="col">Batch / Course Type</th><th scope="col">Net WPM</th><th scope="col">Accuracy %</th><th scope="col">Errors</th><th scope="col">Threshold review</th><th scope="col">Completion Status</th><th scope="col">Action</th></tr></thead><tbody id="biz-rows">${dashboardRows(demo).html}</tbody></table></div><div class="biz-pagination"><span id="biz-count" aria-live="polite">0 candidates</span><div><button class="btn" type="button" data-biz-action="prev" id="biz-prev" disabled>Previous</button><button class="btn" type="button" data-biz-action="next" id="biz-next">Next →</button></div></div><p class="mint-note">Scores support human review; they do not establish identity or unaided performance. Invitations expire after 7 days.</p></div></section>
<section class="panel mint-bento mint-rainbow" id="biz-records" hidden><div class="biz-section-head"><h2>Student progress &amp; certificates</h2><button class="btn primary" data-biz-action="records">Manage results →</button></div><p>Link attempts by student ID and compare scores over time. Institute Pro adds bulk issuance and QR verification.</p></section>
<section class="biz-upgrade" id="biz-upgrade" hidden><div><span class="biz-tag biz-purple">Founding Institute Plan — Early Access</span><h2>Need more than ${PILOT_BATCH_LIMIT} batches or ${PILOT_INVITE_LIMIT} candidate invitations?</h2><p>Free Pilot: ${pilotAllowance}.</p><p>Institute Pro unlocks ${proUpgradeSummary} (<span id="biz-plan-price"></span>).</p></div><div class="biz-upgrade-actions"><button type="button" class="btn primary" id="biz-pay" data-biz-action="pay" hidden>Upgrade</button><div class="biz-upgrade-secondary"><button type="button" class="btn primary" id="biz-request" aria-controls="business-access">Request Pro Access →</button><a class="btn biz-whatsapp" id="biz-whatsapp" target="_blank" rel="noopener noreferrer" hidden>WhatsApp →</a></div><p id="biz-checkout-note" hidden class="mint-note">Request access for secure checkout details.</p></div></section><details id="biz-live-tools" hidden><summary>Organization settings</summary><section class="biz-danger-zone" aria-labelledby="biz-danger-title"><div><h2 id="biz-danger-title">Danger zone</h2><p>Permanently delete your organization, all batches, invitations and candidate results. This cannot be undone.</p></div><button class="btn biz-danger-button bg-white border border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white transition font-medium rounded-lg px-4 py-2 text-sm" type="button" data-biz-action="delete">Delete Organization</button></section></details>
<dialog class="biz-dialog" id="biz-dialog" aria-labelledby="biz-dialog-title"><div class="biz-dialog-head"><h2 id="biz-dialog-title"></h2><button class="btn" type="button" data-biz-action="close" aria-label="Close dialog">✕</button></div><div id="biz-dialog-body"></div><p id="biz-dialog-status" role="status"></p></dialog>${businessAccessDialog}</div>`;
