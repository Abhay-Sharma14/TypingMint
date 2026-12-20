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
 assert.match(html,/owner@example.org<\/bdi> · Owner/);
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
 assert.doesNotMatch(dashboardKPIs(d),/remaining|<progress/);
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
