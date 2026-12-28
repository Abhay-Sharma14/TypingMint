import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoBusiness,summarizeBusiness,filterCandidates,candidateStatus,businessCSV} from '../src/business-dashboard-core.mjs';
import {dashboardKPIs,dashboardRows,dashboardBatches,dashboardBatchOptions, dashboardQuota} from '../src/business-dashboard-view.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('demo metrics reconcile with 28 generated sample invitations and 24 completed results',()=>{
 const d=demoBusiness(),s=summarizeBusiness(d);
 assert.equal(s.batches,2);assert.equal(s.invited,28);assert.equal(s.completed,24);assert.equal(s.wpm.toFixed(1),'48.2');assert.equal(s.accuracy.toFixed(1),'97.1');
 assert.equal(summarizeBusiness(d,'demo-a').wpm.toFixed(1),'41.8');assert.equal(summarizeBusiness(d,'demo-a').accuracy.toFixed(1),'96.5');assert.match(dashboardQuota(d),/2 \/ 2 Batches • 28 \/ 25 Candidates/);
});
test('search, batch filtering, pagination and candidate status use actual source data',()=>{
 const d=demoBusiness();assert.equal(filterCandidates(d,{batch:'demo-b'}).length,16);assert.equal(filterCandidates(d,{batch:'demo-a',query:'STUDENT A-01'}).length,1);
 const first=dashboardRows(d,'','all',0);assert.equal(first.pages,4);assert.equal((first.html.match(/<tr>/g)||[]).length,8);
 assert.equal((dashboardRows(d,'','all',3).html.match(/<tr>/g)||[]).length,4);
 assert.equal(dashboardRows(d,'not found').total,0);assert.equal(candidateStatus(d.invites.find(i=>i.label==='Student A-11')),'Pending');assert.match(dashboardRows(d,'Student A-11').html,/Resend/);
});
test('live zero-state metrics do not reuse sample stats or invented comparisons',()=>{
 const data={organization:null,batches:[],invites:[]};assert.equal(summarizeBusiness(data).wpm,null);assert.match(dashboardKPIs(data),/No results yet/);assert.doesNotMatch(dashboardKPIs(data),/48.2|\+2.4|High Precision/);assert.match(dashboardBatches(data),/No testing batches yet/);
});
test('sample export is marked and real data is escaped in HTML and CSV',()=>{
 const d=demoBusiness();assert.match(businessCSV(d,true),/DEMO \/ SAMPLE/);assert.doesNotMatch(businessCSV(d,false),/DEMO \/ SAMPLE/);
 d.invites[0].label='=<img src=x onerror=alert(1)>';d.batches[0].title='<script>alert(1)</script>';assert.doesNotMatch(dashboardRows(d).html,/<img|<script>/);assert.doesNotMatch(dashboardBatchOptions(d),/<script>/);assert.match(businessCSV(d),/"'=<img/);
});
test('both dashboard paths ship an empty private dashboard, noindex and dashboard modules',()=>{
 for(const route of ['dashboard/business','business-portal']){const html=read('dist/'+route+'/index.html');assert.match(html,/Business Pilot Dashboard/);assert.match(html,/Connect your organization/);assert.doesNotMatch(html,/Demo preview|48.2 WPM/);assert.match(html,/id="biz-search"/);assert.match(html,/noindex,follow/);assert.doesNotMatch(html.split('</header>')[0],/>Sign in</);assert.ok(!read('dist/sitemap.xml').includes('/'+route+'/'));}
 assert.match(read('dist/for-business/index.html'),/href="\/dashboard\/business\/"/);assert.doesNotMatch(read('dist/business-dashboard-ui.mjs'),/preview only|read-only demo/);
});
test('business hero identifies the active institute without exposing its name before login',async()=>{
 const {dashboardHeading}=await import('../src/business-dashboard-view.mjs');
 const org={kind:'institute',name:'Apex coaching'};
 const html=dashboardHeading(org,'owner@example.org');
 assert.match(html,/Active institute.*<h2 dir="auto">Apex Coaching<\/h2>/);
 assert.match(html,/o\*\*\*@example.org<\/bdi> · Owner/);
 assert.doesNotMatch(html,/owner@example.org/);
 assert.match(html,/data-biz-action="logout">Sign Out/);
 assert.doesNotMatch(dashboardHeading(null),/Owner|Sign Out/);
 assert.match(dashboardHeading(org),/>AC<\/span>/);
 assert.doesNotMatch(dashboardHeading(null),/Apex coaching|Active institute/);
 const employer=dashboardHeading({kind:'employer',name:'<img> & Team'});
 assert.match(employer,/Active organization/);
 assert.doesNotMatch(employer,/<img>/);
});
test('pass rate badge requires both accuracy and pass rate, and counts agree',()=>{
 const batch={id:'a',title:'ssc batch c',min_wpm:35,min_accuracy:90};
 const invite=(wpm,accuracy=100)=>({label:'A',batch_id:'a',result:{wpm,accuracy,errors:0}});
 const data={batches:[batch],invites:[invite(32)]};
 assert.match(dashboardKPIs(data),/class="biz-tag\s*">0 passed</);
 assert.doesNotMatch(dashboardKPIs(data),/High Precision|1 completed tests/);
 assert.match(dashboardKPIs(data),/1 completed test</);
 assert.match(dashboardBatches(data),/1<\/b> Candidate</);
 for(const html of [dashboardRows(data).html,dashboardBatches(data),dashboardBatchOptions(data)])assert.match(html,/SSC Batch C/);
 data.invites.push(invite(40),invite(40),invite(40));
 assert.match(dashboardKPIs(data),/biz-amber">Needs Review</);
 assert.doesNotMatch(dashboardKPIs(data),/High Precision/);
 data.invites.push(invite(40));
 assert.match(dashboardKPIs(data),/biz-emerald">High Precision</);
 data.invites=data.invites.map(i=>invite(i.result.wpm,95));
 assert.match(dashboardKPIs(data),/biz-emerald">High Precision</);
 assert.match(dashboardKPIs(data),/Across 5 completed tests/);
 assert.match(dashboardBatches(data),/5<\/b> Candidates</);
 data.invites=data.invites.map(i=>invite(i.result.wpm,94));
 assert.match(dashboardKPIs(data),/biz-amber">Needs Review</);
 assert.doesNotMatch(dashboardKPIs(data),/High Precision/);
});
test('CSV export is in the activity toolbar and outside the hero',()=>{
 const html=read('dist/dashboard/business/index.html');
 assert.doesNotMatch(html.split('id="biz-notice"')[0],/Export CSV/);
 assert.match(html,/id="biz-batch-filter".*?<\/select><button[^>]*data-biz-action="export"/);
});
test('pilot quota bars, remaining slots and Pro hero reflect the current plan',()=>{
 const d=demoBusiness();
 d.organization={plan:'free_pilot'};
 assert.match(dashboardKPIs(d),/value="25" max="25"/);
 assert.match(dashboardKPIs(d),/0 invitations remaining/);
 d.invites.length=24;
 d.batches.length=1;
 assert.match(dashboardKPIs(d),/1 slot remaining/);
 assert.match(dashboardKPIs(d),/1 invitation remaining/);
 assert.match(dashboardKPIs(d),/value="1" max="2"/);
 assert.match(dashboardKPIs(d),/value="24" max="25"/);
 d.organization.plan='pro';
 assert.equal(dashboardQuota(d),'Pro Plan Active');
 assert.match(dashboardKPIs(d),/1,000/);
 assert.match(dashboardKPIs(d),/Invited This Month/);
 assert.doesNotMatch(dashboardKPIs(d),/slots remaining/);
 for(const route of ['dashboard/business','for-business']){
  const html=read('dist/'+route+'/index.html');
  if(route==='dashboard/business')assert.match(html,/id="biz-upgrade" hidden/);
  else {
   assert.match(html,/id="biz-upgrade">/);
   assert.match(html,/id="biz-plans">/);
   assert.match(html,/aria-controls="business-access">Request Pro access →/);
  }
  assert.match(html,/2 batches &(?:amp;)? 25 candidate invitations/);
  assert.doesNotMatch(html,/5 batches|50 invitations/);
 }
});

test('batch-limit CTA respects the actual plan and only the batch quota',async()=>{
 const {pilotLimits}=await import('../src/business-dashboard-core.mjs');
 const d=demoBusiness();d.organization.plan='free_pilot';
 assert.equal(pilotLimits(d).batchLimit,true);
 assert.equal(pilotLimits({...d,batches:d.batches.slice(0,1)}).batchLimit,false);
 assert.equal(pilotLimits({...d,batches:[]}).usage>1,true);
 assert.deepEqual(pilotLimits({...d,organization:{plan:'pro'}}),{free:false,batchLimit:false,usage:0});
 assert.equal(pilotLimits({...d,organization:null}).batchLimit,false);
 const ui=read('src/business-dashboard-ui.mjs');
 assert.match(ui,/if\(pilotLimits\(data\).batchLimit\)return openUpgrade\(\)/);
 assert.match(ui,/Upgrade to Add Batch/);
 assert.match(ui,/if\(err.status===429\)\{await refresh\(\);openUpgrade\(\)/);
});
test('same candidate reference gets chronological attempt labels in table, filtered view and export',()=>{
 const d=demoBusiness();
 const original=d.invites[0],repeated=d.invites[1];
 Object.assign(original,{label:'Candidate 123f90d0',created_at:2000});
 Object.assign(repeated,{label:'Candidate 123f90d0',created_at:1000});
 assert.match(dashboardRows(d,'Candidate 123f90d0').html,/Candidate 123f90d0 · Attempt 2.*Candidate 123f90d0 · Attempt 1/);
 assert.match(dashboardRows(d,'Candidate 123f90d0',repeated.batch_id).html,/Candidate 123f90d0 · Attempt 1/);
 assert.match(businessCSV(d),/Candidate 123f90d0 · Attempt 2/);
 const pending=d.invites.find(i=>candidateStatus(i)==='Pending');
 assert.match(dashboardRows(d,pending.label).html,/data-biz-action="copy-pending"[^>]*>Copy Link<\/button>.*>Resend<\/button>/);
 assert.doesNotMatch(dashboardRows(d,original.label).html,/Copy Link/);
});
test('dashboard has shared regional upgrade modal, sentence layout, active Business nav and compact footer',()=>{
 for(const route of ['dashboard/business','business-portal']){
  const html=read('dist/'+route+'/index.html'),header=html.split('</header>')[0];
  assert.match(header,/<a aria-current="page" href="\/for-business\/">For Business/);
  assert.doesNotMatch(header,/aria-current="page" id="practice-account-nav"/);
  assert.match(html,/<span><span id="biz-limit-message"><\/span><span id="biz-warning-price"> Upgrade to Institute Pro for <span data-institute-price><\/span>.<\/span>/);
  assert.match(html,/id="biz-upgrade-cta" aria-controls="business-access">Upgrade to Pro →/);
  assert.match(html,/id="business-access"/);
  assert.match(html,/aria-controls="business-access">Request Pro Access →/);
 }
 const css=read('src/site-design.css');
 assert.match(css,/body\[data-mode=business-portal\]\{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column\}/);
 assert.match(css,/body\[data-mode=business-portal\]>main\{[^}]+padding:24px 16px 16px;flex:1 1 0%/);
 assert.match(css,/body\[data-mode=business-portal\]>footer\{margin-top:auto;padding-bottom:0\}/);
});

test('dashboard click handlers open upgrade at limit, copy pending links and confirm legacy replacement',async t=>{
 const {initBusinessDashboard}=await import('../src/business-dashboard-ui.mjs');
 const data=demoBusiness();data.organization.plan='free_pilot';
 const pending=data.invites.find(i=>candidateStatus(i)==='Pending'),elements=new Map(),handlers={};
 function el(id){
  if(!elements.has(id))elements.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,open:false,
   addEventListener(type,fn,capture){handlers[id+type+(capture?'capture':'')]=fn;},
   querySelector(sel){return el(id+sel);},showModal(){this.open=true;},close(){this.open=false;},focus(){},select(){}});
  return elements.get(id);
 }
 el('biz-batch-filter').value='all';
 const requests=[],clipboard=[];
 let legacy=false,upgradeClicks=0;
 const bizModal=el('business-access');bizModal.querySelector('form').elements={orgName:{value:''},email:{value:''}};
 el('biz-upgrade-cta').click=()=>{
  upgradeClicks++;
  handlers['business-dashboardclickcapture']({target:{closest:()=>el('biz-upgrade-cta')}});
  bizModal.showModal();
 };
 const globals={document:{getElementById:el,hidden:false,addEventListener:(type,fn)=>{handlers[type]=fn;}},window:{addEventListener(){}},setInterval:()=>1,
  navigator:{clipboard:{writeText:async link=>clipboard.push(link)}}};
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 const token='a'.repeat(64),link='https://typingmint.com/invite/'+token;
 el('site-country').dataset={country:'IN'};
 let owner=null,checks=0;
 await initBusinessDashboard(async (path,input)=>{
  requests.push({path,input});
  if(path==='config')return {business:true,businessCommerce:{checkoutIN:'https://rzp.io/l/test-merchant',checkoutGlobal:'https://buy.stripe.com/test-merchant',whatsapp:'https://wa.me/911234567890'}};
  if(path==='business/dashboard'){if(checks===2)throw Error('offline');return data;}
  if(path==='business/invite-link')return legacy&&!input.replace?{replacementRequired:true}:{link,token};
  throw Error('Unexpected API request: '+path);
 },()=>owner,async()=>{if(++checks>1)owner={email:'owner@example.org'};});
 const click=(act,id)=>handlers['business-dashboardclick']({target:{closest:()=>({dataset:{bizAction:act,id},disabled:false})}});
 assert.equal(checks,1);
 await click('invite');
 assert.equal(checks,2);
 assert.equal(el('biz-dialog-title').textContent,'Could not load your dashboard');
 assert.equal(el('biz-login').hidden,true);
 assert.doesNotMatch(el('biz-dialog-body').innerHTML,/Sign in to manage/);
 el('biz-dialog').close();
 await click('invite');
 assert.equal(checks,3);
 assert.doesNotMatch(el('biz-dialog-body').innerHTML,/Sign in to manage/);
 el('biz-dialog').close();bizModal.close();upgradeClicks=0;
 assert.equal(el('biz-limit-message').textContent,'Free pilot limit reached.');
 assert.equal(el('biz-quota-warning').hidden,false);
 assert.equal(el('business-dashboard[data-biz-action=batch]').textContent,'🔒 Upgrade to Add Batch');
 await click('batch');
 assert.equal(upgradeClicks,1);assert.equal(bizModal.open,true);assert.equal(el('biz-dialog').open,false);
 assert.equal(bizModal.querySelector('form').elements.email.value,'owner@example.org');
 assert.ok(!requests.some(r=>r.path==='business/batch'));
 bizModal.close();
 assert.equal(el('biz-pay').textContent,'Upgrade — Pay ₹999/month (UPI/Razorpay)');
 assert.equal(el('biz-whatsapp').hidden,false);
 await click('pay');
 assert.match(el('biz-dialog-body').innerHTML,/https:\/\/rzp.io\/l\/test-merchant/);
 assert.match(el('biz-dialog-body').innerHTML,/after payment verification/);
 el('biz-dialog').close();
 handlers['typingmint:regionchange']({detail:{country:'US'}});
 assert.equal(el('biz-pay').textContent,'Upgrade — Pay $19/month');
 await click('copy-pending',pending.id);
 assert.equal(clipboard[0],link);assert.equal(el('biz-copy-status').textContent,'Link copied. Share privately.');
 legacy=true;
 await click('copy-pending',pending.id);
 assert.equal(el('biz-dialog').open,true);
 assert.match(el('biz-dialog-body').innerHTML,/old link will stop working/);
 assert.equal(clipboard.length,1);
 await click('replace-link',pending.id);
 assert.equal(requests.at(-1).input.replace,true);assert.equal(clipboard.length,2);assert.equal(el('biz-dialog').open,false);
});

test('warning distinguishes batch-only, invite-only, both-full and Pro monthly limits',async()=>{
 const {quotaWarning,invitationQuota}=await import('../src/business-dashboard-core.mjs');
 const now=Date.UTC(2026,11,23),d={...demoBusiness(),serverNow:now,organization:{plan:'free_pilot'}};
 d.invites=d.invites.slice(0,4);
 assert.equal(quotaWarning(d),'Batch limit reached (2/2). 21 candidate invites remaining.');
 d.invites=Array.from({length:25},(_,i)=>({...d.invites[0],id:String(i)}));
 assert.equal(quotaWarning(d),'Free pilot limit reached.');
 d.batches.length=1;
 assert.equal(quotaWarning(d),'Candidate invitation limit reached (25/25). 1 batch slot remaining.');
 d.organization.plan='pro';
 d.invites=Array.from({length:1000},(_,i)=>({id:String(i),created_at:now}));
 d.invites.push({id:'previous-month',created_at:Date.UTC(2026,10,30)});
 assert.equal(invitationQuota(d).used,1000);
 assert.match(quotaWarning(d),/Monthly invitation limit reached/);
 assert.match(dashboardKPIs(d),/1,000 \/ 1,000/);
 assert.equal(invitationQuota(d,Date.UTC(2027,0,1)).used,0);
});
test('candidate identity, threshold comparisons and averages use completed results only',()=>{
 const batch={id:'a',title:'SSC Batch',min_wpm:35,min_accuracy:95};
 const mk=(label,identity,started,result)=>({label,candidate_identity:identity,batch_id:'a',started_at:started,expires_at:Date.now()+600000,result});
 const data={batches:[batch],invites:[mk('Candidate 123f90d0','Priya Sharma',1,{wpm:32,accuracy:100,errors:0}),mk('Candidate abcd','Roll 42',0,null),mk('Candidate efgh',null,1,null),mk('Candidate again','Priya Sharma',1,{wpm:20,accuracy:91,errors:5})]};
 assert.equal(summarizeBusiness(data).completed,2);
 assert.equal(summarizeBusiness(data).wpm,26);
 assert.equal(summarizeBusiness(data).accuracy,95.5);
 assert.match(dashboardKPIs(data),/26.0 WPM/);
 assert.match(dashboardBatches(data),/4<\/b> Candidates/);
 assert.match(dashboardBatches(data),/26.0 WPM/);
 assert.match(dashboardBatches(data),/95.5%/);
 assert.match(dashboardBatches(data),/2 completed tests/);
 const html=dashboardRows(data).html;
 assert.match(html,/Priya Sharma · Attempt 1/);
 assert.match(html,/32\/35 WPM · 100%\/95%/);
 assert.match(html,/Below threshold/);
 assert.match(html,/Target: 35 WPM · 95%/);
 assert.match(html,/Roll 42/);
 assert.doesNotMatch(html,/Candidate 123f90d0|>Fail</);
 assert.equal(dashboardRows(data,'Priya').total,2);
 assert.match(businessCSV(data),/Priya Sharma/);
 const blank={batches:[batch],invites:data.invites.slice(1,3)};
 assert.equal(summarizeBusiness(blank).wpm,null);
 assert.equal(summarizeBusiness(blank).accuracy,null);
});
test('Pro copy, danger zone and candidate form are shipped consistently',()=>{
 const html=read('dist/dashboard/business/index.html');
 const upsell=html.match(/<section class="biz-upgrade"[\s\S]*?<\/section>/)[0];
 assert.match(upsell,/unlimited batches, up to 1,000 invitations\/month, and priority support\/onboarding \(<span id="biz-plan-price"><\/span>\)/);
 assert.equal((upsell.match(/priority support/g)||[]).length,1);
 assert.match(upsell,/id="biz-pay"/);assert.match(upsell,/id="biz-whatsapp"/);
 assert.match(html,/<details id="biz-live-tools" hidden><summary>Organization settings<\/summary><section class="biz-danger-zone"[^>]*><div><h2[^>]*>Danger zone/);
 assert.match(read('dist/for-business/index.html'),/Up to 1,000 invitations\/month/);
 assert.match(read('dist/assessment/index.html'),/Student Name \/ Roll No<input[^>]*required/);
 assert.ok(read('dist/business-commerce.mjs'));
 assert.match(read('dist/privacy/index.html'),/candidate|Candidates provide a student name or roll number/);
});
test('regional checkout and WhatsApp destinations fail closed unless configured',async()=>{
 const {businessCommerceConfig,businessUpgrade}=await import('../src/business-commerce.mjs');
 const env={BUSINESS_CHECKOUT_IN_URL:'https://rzp.io/l/merchant-test',BUSINESS_CHECKOUT_GLOBAL_URL:'https://buy.stripe.com/merchant-test',BUSINESS_WHATSAPP_NUMBER:'+919123456789'};
 const notLive=businessCommerceConfig({...env,CERTIFICATE_MODE:'test'});
 assert.equal(notLive.checkoutIN,null);assert.equal(notLive.checkoutGlobal,null);
 const config=businessCommerceConfig({...env,CERTIFICATE_MODE:'live'});
 assert.equal(businessUpgrade('IN',config).cta,'Upgrade — Pay ₹999/month (UPI/Razorpay)');
 assert.equal(businessUpgrade('US',config).cta,'Upgrade — Pay $19/month');
 assert.match(config.whatsapp,/^https:\/\/wa.me\/919123456789\?/);
 assert.equal(businessUpgrade('IN',{}).cta,'Upgrade — ₹999/month');
 const dodo=businessCommerceConfig({CERTIFICATE_MODE:'live',BUSINESS_CHECKOUT_IN_URL:'https://checkout.dodopayments.com/plan'});
 assert.equal(businessUpgrade('IN',dodo).checkout,'https://checkout.dodopayments.com/plan');
 assert.equal(businessUpgrade('IN',dodo).cta,'Upgrade — Pay ₹999/month');
 const bad=businessCommerceConfig({CERTIFICATE_MODE:'live',BUSINESS_CHECKOUT_IN_URL:'https://rzp.io.evil.test/steal',BUSINESS_CHECKOUT_GLOBAL_URL:'javascript:alert(1)',BUSINESS_WHATSAPP_NUMBER:'bad'});
 assert.deepEqual(bad,{checkoutIN:null,checkoutGlobal:null,whatsapp:null});
});

test('pilot starts with the first batch action, no invitation or deletion shortcut',()=>{
 const html=read('dist/dashboard/business/index.html');
 assert.match(html,/id="biz-invite"[^>]* disabled/);
 assert.match(html,/Create a batch first to invite candidates/);
 assert.match(html,/Create First Batch →/);
 assert.match(html,/id="biz-filters" hidden/);
 assert.match(html,/id="biz-activity" hidden/);
 assert.match(html,/No candidate activity yet/);
 assert.match(html,/id="biz-pay"[^>]* hidden/);
 assert.match(html,/<details id="biz-live-tools" hidden>[\s\S]*?>Delete Organization<\/button>/);
});
