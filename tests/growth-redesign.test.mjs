import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localPracticeSummary,streakCount} from '../src/local-practice.mjs';
import {lessons} from '../src/learning.mjs';
import {filterMocks,mockCatalogPage,mockPreviewHref,mockPrompt,catalogForRegion,examPackRegion,EXAM_PACK_REGIONS,allMockCatalog,freePreviewMock,freePreviewMocks,mockCountLabel,examCheckoutState} from '../src/monetize-core.mjs';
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
 for(const route of ['exam-pro','for-business','my-practice','account']){const html=read('dist/'+route+'/index.html');assert.match(html,/mint-growth-hero/);assert.match(html,/id="home-streak"/);assert.match(html,/id="practice-account-nav" href="\/my-practice\/">My Practice/);const header=html.split('</header>')[0];if(['my-practice','account'].includes(route))assert.match(header,/id="practice-nav-login"[^>]*>Sign in</);else assert.doesNotMatch(header,/>Sign in</);}
 const exam=read('dist/exam-pro/index.html');assert.equal((exam.match(/class="mint-mock-card"/g)||[]).length,8);assert.match(exam,/Show All 25 Mocks ↓/);assert.match(exam,/Founding price/);assert.match(exam,/One-time payment · Lifetime access to all 25 mocks/);assert.match(exam,/Checking checkout availability/);
 const practice=read('dist/my-practice/index.html');assert.match(practice,/noindex,follow/);assert.match(practice,/Local Mode Active/);assert.match(practice,/href="\/my-certificates\//);assert.match(read('dist/my-certificates/index.html'),/certificate-assessment\/#cert-account/);
});

test('compact catalog shows eight then expands all matching mocks, including combined filters',()=>{
 const collapsed=mockCatalogPage(),expanded=mockCatalogPage('all','all',true);
 assert.equal(collapsed.items.length,8);assert.equal(collapsed.total,25);assert.equal(collapsed.canExpand,true);assert.equal(expanded.items.length,25);assert.deepEqual(expanded.items.slice(0,8),collapsed.items);
 const filtered=mockCatalogPage('rrb','hi');assert.deepEqual(filtered.items,filterMocks('rrb','hi'));assert.equal(filtered.canExpand,false);assert.equal(mockCatalogPage('cgl','hi').total,0);
});
test('business highlights, portal action and zero streak encouragement ship in HTML',()=>{
 const business=read('dist/for-business/index.html');for(const label of ['24+ supported languages','Zero student sign-up','Instant CSV export'])assert.ok(business.includes(label));
 assert.match(business,/class="btn primary mint-pilot-cta">Start Free Pilot \(No Card Required\) →/);
 assert.match(read('dist/my-practice/index.html'),/id="local-streak-note">Complete 1 test today to start your streak!/);
 assert.match(read('dist/exam-pro-policy/index.html'),/while TypingMint offers it/);
});

test('region-aware Exam Pro catalogs are isolated, complete, and deterministic',()=>{
 const india=catalogForRegion('IN'),global=catalogForRegion('US');
 assert.equal(india.length,25);assert.equal(global.length,25);assert.equal(new Set(allMockCatalog.map(m=>m.id)).size,50);
 assert.deepEqual(catalogForRegion('GB'),global);assert.deepEqual(catalogForRegion(null),global);assert.equal(examPackRegion('in'),'IN');
 assert.ok(india.every(m=>['cgl','chsl','rrb','cpct'].includes(m.profile)));
 assert.ok(global.every(m=>['us_state','us_postal','us_court','us_admin'].includes(m.profile)&&m.language==='en'&&m.seconds===300));
 assert.equal(new Set(global.map(m=>mockPrompt(m.id))).size,25);
 assert.ok(global.every(m=>mockPrompt(m.id).length>100&&mockPrompt(m.id)===mockPrompt(m.id)));
 assert.equal(mockCatalogPage('all','all',false,'US').items.length,8);
 assert.equal(mockCatalogPage('all','all',true,'US').total,25);
 assert.equal(filterMocks('cgl','all','US').length,0);assert.equal(filterMocks('all','hi','US').length,0);assert.equal(filterMocks('us_court','all','IN').length,0);
 const data=filterMocks('all','data','US');assert.ok(data.length>0&&data.every(m=>m.profile==='us_postal'&&mockPrompt(m.id).startsWith('CASE-')));
 assert.ok(filterMocks('all','prose','US').every(m=>m.profile!=='us_postal'));
 for(const m of global)assert.equal(mockPreviewHref(m),'/exam-typing-practice/?country=US&profile='+m.profile+'&lang=en'+(freePreviewMock(m.id)?'&preview='+m.id:''));
 assert.deepEqual(EXAM_PACK_REGIONS.US.modes,[['all','All'],['prose','Standard Prose'],['data','Alphanumeric Data']]);
 assert.equal(examPackPrice('IN').label,'₹99');assert.equal(examPackPrice('US').label,'$4.99');
});
test('static default Exam Pro is global, free preview copy is truthful, and no India-specific catalog flashes',()=>{
 const main=read('dist/exam-pro/index.html').split('<main')[1].split('</main>')[0];
 assert.match(main,/State Civil Service, USPS Data Conversion, Court Clerk, and Federal Admin/);
 assert.match(main,/id="exam-price">\$4\.99/);assert.match(main,/Join Early Access/);assert.equal((main.match(/Start Preview →/g)||[]).length,4);assert.match(main,/Viewing: US Exams/);assert.match(main,/Switch to India Exams/);
 assert.doesNotMatch(main,/SSC CGL|SSC CHSL|RRB NTPC|MP CPCT|>Hindi<|data-filter="hi"/);
 assert.match(main,/Standard Prose/);assert.match(main,/Alphanumeric Data/);
});

test('Exam Pro early access is secondary; locked cards lead to secure checkout',async()=>{
 const {examAccessSubtitle}=await import('../src/early-access.mjs');
 for(const country of ['US','GB','CA','GLOBAL',undefined,'IN']){
  const region=examPackRegion(country);
  assert.equal(examAccessSubtitle(region),`Get notified when checkout is available for all 25 ${region==='IN'?'India':'US'} simulations (${examPackPrice(region).label} one-time).`);
 }
 const html=read('dist/exam-pro/index.html');
 const dialog=html.match(/<dialog id="exam-access"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(dialog);
 assert.match(dialog,/Join Exam Pro Early Access/);
 assert.match(dialog,/name="email"[^>]*required/);
 assert.match(dialog,/label hidden>WhatsApp \(optional\)<input[^>]+disabled/);
 assert.match(dialog,/Request Early Access/);
 assert.doesNotMatch(html.replace(dialog,''),/data-early-access="exam_pack"|href="#early-access"/);
 assert.match(html,/id="pro-unavailable"[^>]+aria-controls="exam-access"/);
 assert.match(html,/mint-unlock[^>]+href="#pro-panel"/);
 assert.match(html,/id="exam-pro-free-link"[^>]+class="btn primary">Start Free Preview Mock/);
 assert.match(html,/id="exam-pro-unlock-link"[^>]+href="#pro-panel"[^>]+>Unlock All 25 Mocks/);
 assert.match(html,/Pay \$4\.99 &amp; Unlock Instantly/);
 assert.match(html,/I have paid — Enter UTR\/Reference/);
 assert.match(html,/Score history saved under your purchase email — reopen anytime via magic link/);
 assert.match(html,/Included in Pro:/);
 assert.match(html,/Confirm on WhatsApp/);
 assert.match(html,/id="pro-result-next" hidden/);
});

test('Certificate keeps its inline form',async()=>{
 const {earlyAccessForm}=await import('../src/early-access.mjs');
 for(const product of ['certificate']){
  const form=earlyAccessForm(product);
  assert.ok(form.includes('data-early-access="'+product+'"'));
  assert.doesNotMatch(form,/<dialog|Join Exam Pro Early Access/);
 }
});

test('four fixed free previews, one per category, survive filters and 8/25 pagination',()=>{
 for(const region of ['IN','US']){
  const previews=freePreviewMocks(region),full=mockCatalogPage('all','all',true,region),first=mockCatalogPage('all','all',false,region);
  assert.equal(previews.length,4);assert.equal(new Set(previews.map(m=>m.profile)).size,4);
  assert.equal(full.items.filter(m=>freePreviewMock(m.id)).length,4);
  assert.equal(first.items.filter(m=>freePreviewMock(m.id)).length,4);
  assert.equal(mockCountLabel(first),'Showing 8 of 25 mocks');assert.equal(mockCountLabel(full),'Showing 25 of 25 mocks');
  for(const mock of previews){
   assert.equal(freePreviewMock(mock.id),mock);
   assert.match(mockPreviewHref(mock),new RegExp('&preview='+mock.id+'$'));
   assert.equal(filterMocks(mock.profile,'all',region).filter(x=>freePreviewMock(x.id)).length,1);
  }
  assert.equal(full.items.filter(m=>!freePreviewMock(m.id)).length,21);
 }
 assert.ok(freePreviewMocks('IN').some(m=>m.profile==='cpct'));
 assert.equal(freePreviewMock('mock-25'),null);
 assert.ok(filterMocks('all','hi','IN').every(m=>m.language==='hi'));
 const hi=mockCatalogPage('all','hi',false,'IN');assert.equal(hi.items.length,Math.min(8,hi.total));assert.ok(hi.items.every(m=>m.language==='hi'));
});
test('checkout only payable with verified regional price and known nonpaid state',()=>{
 const gateway={examPack:true,examProvider:'razorpay',currency:'INR',price:9900};
 assert.equal(examCheckoutState(gateway,'unpaid','IN',false).canSignIn,true);
 assert.equal(examCheckoutState(gateway,'unpaid','IN',true).canPay,true);
 assert.equal(examCheckoutState(gateway,'unpaid','US',true).canPay,false);
 assert.equal(examCheckoutState({...gateway,price:99},'unpaid','IN',true).canPay,false);
 assert.equal(examCheckoutState(null,'unpaid','IN',true).canPay,false);
 for(const state of ['checking','unknown','paid','revoked','ordering'])assert.equal(examCheckoutState(gateway,state,'IN',true).canPay,false);
 assert.equal(examCheckoutState(gateway,'ordered','IN',true,{provider:'razorpay',currency:'INR'}).canPay,true);
 assert.equal(examCheckoutState(gateway,'ordered','IN',true,{provider:'dodo',currency:'INR'}).canPay,false);
 assert.equal(examCheckoutState(gateway,'ordered','IN',true,{manualPending:true}).canPay,false);
 assert.equal(examCheckoutState(gateway,'ordered','IN',true,{manualRejected:true}).canPay,false);
 const manual={...gateway,examProvider:'manual',manual:{test:false}};
 assert.equal(examCheckoutState(manual,'unpaid','IN',true).manual,true);
 assert.equal(examCheckoutState(manual,'ordered','IN',true,{provider:'razorpay'}).canPay,false);
});
