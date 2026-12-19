import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoBusiness,summarizeBusiness,filterCandidates,candidateStatus,businessCSV} from '../src/business-dashboard-core.mjs';
import {dashboardKPIs,dashboardRows,dashboardBatches,dashboardBatchOptions, dashboardQuota} from '../src/business-dashboard-view.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('demo metrics reconcile with 28 generated sample invitations and 24 completed results',()=>{
 const d=demoBusiness(),s=summarizeBusiness(d);
 assert.equal(s.batches,2);assert.equal(s.invited,28);assert.equal(s.completed,24);assert.equal(s.wpm.toFixed(1),'48.2');assert.equal(s.accuracy.toFixed(1),'97.1');
 assert.equal(summarizeBusiness(d,'demo-a').wpm.toFixed(1),'41.8');assert.equal(summarizeBusiness(d,'demo-a').accuracy.toFixed(1),'96.5');assert.match(dashboardQuota(d),/2 \/ 5 Batches • 28 \/ 50 Candidates/);
});
test('search, batch filtering, pagination and candidate status use actual source data',()=>{
 const d=demoBusiness();assert.equal(filterCandidates(d,{batch:'demo-b'}).length,16);assert.equal(filterCandidates(d,{batch:'demo-a',query:'STUDENT A-01'}).length,1);
 const first=dashboardRows(d,'','all',0);assert.equal(first.pages,4);assert.equal((first.html.match(/<tr>/g)||[]).length,8);
 assert.equal((dashboardRows(d,'','all',3).html.match(/<tr>/g)||[]).length,4);
 assert.equal(dashboardRows(d,'not found').total,0);assert.equal(candidateStatus(d.invites.find(i=>i.label==='Student A-11')),'Pending');assert.match(dashboardRows(d,'Student A-11').html,/Resend/);
});
test('live zero-state metrics do not reuse sample stats or invented comparisons',()=>{
 const data={organization:null,batches:[],invites:[]};assert.equal(summarizeBusiness(data).wpm,null);assert.doesNotMatch(dashboardKPIs(data),/48.2|\+2.4|High Precision/);assert.match(dashboardBatches(data),/No testing batches yet/);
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
 assert.match(dashboardHeading(org),/Active institute.*<h1 dir="auto">Apex coaching<\/h1>/);
 assert.match(dashboardHeading(org),/>AC<\/span>/);
 assert.doesNotMatch(dashboardHeading(null),/Apex coaching|Active institute/);
 const employer=dashboardHeading({kind:'employer',name:'<img> & Team'});
 assert.match(employer,/Active organization/);
 assert.doesNotMatch(employer,/<img>/);
});
