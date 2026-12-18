import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localPracticeSummary,streakCount} from '../src/local-practice.mjs';
import {lessons} from '../src/learning.mjs';
import {filterMocks,mockCatalogPage,mockPreviewHref} from '../src/monetize-core.mjs';
import {examPackPrice} from '../src/pricing.mjs';
import {monetizationAPI} from '../src/monetize-api.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('local dashboard uses existing storage safely, ignores assisted attempts and unknown lessons',()=>{
 const now=new Date(2026,11,18,12);
 const summary=localPracticeSummary([{mode:'words',wpm:42},{mode:'challenge',wpm:56},{mode:'words',wpm:200,assisted:true},{mode:'words',wpm:'999'},null],{[lessons[0].id]:{accuracy:100},fake:true},['2026-12-17','2026-12-16'],now);
 assert.deepEqual(summary,{bestWpm:56,lessonsCompleted:1,totalLessons:12,streak:2});
 assert.equal(streakCount(['2026-12-15'],now),0);
 assert.deepEqual(localPracticeSummary(null,[],false,now),{bestWpm:0,lessonsCompleted:0,totalLessons:12,streak:0});
});
test('catalog filters combine without altering 25 paid mock identifiers and free previews use correct language',()=>{
 assert.equal(filterMocks().length,25);assert.equal(filterMocks('cgl','hi').length,0);assert.ok(filterMocks('chsl','hi').length>0);
 for(const m of filterMocks('rrb','hi'))assert.equal(mockPreviewHref(m),'/exam-typing-practice/?country=IN&profile=rrb&lang=hi');
});
test('Exam Pro regional display pricing is separate from supported checkout',async()=>{
 assert.deepEqual(examPackPrice('IN'),{amount:9900,currency:'INR',label:'₹99'});assert.equal(examPackPrice('US').label,'$4.99');
 const r=new Request('https://typingmint.com/api/growth/config');Object.defineProperty(r,'cf',{value:{country:'US'}});const j=await (await monetizationAPI(r,{})).json();assert.equal(j.examPack,false);assert.equal(j.priceLabel,'$4.99');
});
test('redesigned routes have shared navbar and local dashboard, private routes are noindex',()=>{
 for(const route of ['exam-pro','for-business','my-practice','account']){const html=read('dist/'+route+'/index.html');assert.match(html,/mint-growth-hero/);assert.match(html,/id="home-streak"/);assert.match(html,/id="practice-account-nav" href="\/my-practice\/">My Practice/);assert.doesNotMatch(html.split('</header>')[0],/>Sign in</);}
 const exam=read('dist/exam-pro/index.html');assert.equal((exam.match(/class="mint-mock-card"/g)||[]).length,6);assert.match(exam,/View All 25 Mocks ↓/);assert.match(exam,/One-time fee • Lifetime access/);assert.match(exam,/Checkout unavailable • Free Practice Live Now/);
 const practice=read('dist/my-practice/index.html');assert.match(practice,/noindex,follow/);assert.match(practice,/Local Mode Active/);assert.match(practice,/href="\/my-certificates\//);assert.match(read('dist/my-certificates/index.html'),/certificate-assessment\/#cert-account/);
});

test('compact catalog shows six then expands all matching mocks, including combined filters',()=>{
 const collapsed=mockCatalogPage(),expanded=mockCatalogPage('all','all',true);
 assert.equal(collapsed.items.length,6);assert.equal(collapsed.total,25);assert.equal(collapsed.canExpand,true);assert.equal(expanded.items.length,25);assert.deepEqual(expanded.items.slice(0,6),collapsed.items);
 const filtered=mockCatalogPage('rrb','hi');assert.deepEqual(filtered.items,filterMocks('rrb','hi'));assert.equal(filtered.canExpand,false);assert.equal(mockCatalogPage('cgl','hi').total,0);
});
test('business highlights, portal action and zero streak encouragement ship in HTML',()=>{
 const business=read('dist/for-business/index.html');for(const label of ['24+ Languages','Zero Candidate Sign-Up','Instant CSV Export'])assert.ok(business.includes(label));
 assert.match(business,/class="mint-pilot-link">Open Pilot Portal →/);
 assert.match(read('dist/my-practice/index.html'),/id="local-streak-note">Complete 1 test today to start your streak!/);
 assert.match(read('dist/exam-pro-policy/index.html'),/while TypingMint offers it/);
});
