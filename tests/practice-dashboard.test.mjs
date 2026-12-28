import test from 'node:test';
import assert from 'node:assert/strict';
import {accountPage,myPracticePage} from '../src/growth-view.mjs';
import {initAccountPage,maskPracticeEmail,practicePurchasePresentation,practiceNextStep} from '../src/growth-ui.mjs';
import {initAccount} from '../src/account-client.mjs';
import {cloudPracticeSummary} from '../src/local-practice.mjs';

test('cloud practice uses local calendar dates, distinct lessons and timed WPM',()=>{
 const noon=day=>new Date(2026,11,day,12);
 const history=[18,18,17,15].map((day,i)=>({date:noon(day).toISOString(),mode:i?'words':'game',wpm:i?52:120,accuracy:i?100:92}));
 const data=cloudPracticeSummary({history,lessons:['home-index','home-index']},noon(19));
 assert.deepEqual(data,{streak:2,bestWpm:52,accuracy:98,lessonsCompleted:1,totalLessons:12,lessonHref:'/typing-lessons/?lesson=2'});
 assert.equal(cloudPracticeSummary({}).accuracy,null);
});

test('one dashboard switches from guest to cloud and stays synced on refresh and import',async t=>{
 assert.equal(accountPage.match(/mint-practice-metrics/g).length,1);
 assert.equal(accountPage.match(/>Sign Out<\/button>/g).length,1);
 assert.match(accountPage,/Certificates purchased with another email can be accessed via <a[^>]*>My Certificates<\/a>\./);
 assert.doesNotMatch(accountPage,/TEST MODE|id="practice-settings-logout"|<details[^>]*id="practice-settings"[^>]*open/);
 assert.doesNotMatch(accountPage.split('id="practice-dashboard"')[1],/mint-stat|practice-metrics|practice-refresh|practice-logout/);
 const elements=new Map([...accountPage.matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)].map(([tag,id])=>[id,{
  hidden:tag.includes(' hidden'),classList:{add(){}},replaceChildren(){},append(){},addEventListener(){}
 }]));
 const el=id=>elements.get(id),events={},account={id:'abc',email:'user@example.com'};
 const storage=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
 let session=null,reloaded=false,saved=0;
 let purchases={examPack:'unpaid',certificate:'not_issued',mode:'live'},progressFails=false;
 const history=[{mode:'words',wpm:55,accuracy:96,date:new Date().toISOString(),seconds:60,errors:1}];
 const globals={
  location:{search:'',hash:'',reload(){reloaded=true;}},localStorage:storage(),sessionStorage:storage(),
  document:{getElementById:id=>id==='site-country'?{dataset:{country:'IN'}}:el(id),createElement:()=>({append(){}}),head:{append:s=>s.onload()},addEventListener:(k,fn)=>events[k]=fn},
  window:{addEventListener:(k,fn)=>events[k]=fn,confirm:()=>true},turnstile:{render:()=>1},
  fetch:async url=>{
   const path=url.split('/').pop();
   if(path==='save')saved++;
   if(path==='progress'&&progressFails)return Response.json({error:'Cloud temporarily unavailable.'},{status:503});
   return Response.json({session:{account:session},config:{enabled:true},progress:{history,lessons:['home-index']},purchases,save:{},logout:{}}[path]);
  }
 };
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  globalThis[key]=value;
 }
 localStorage.setItem('typingmint.history.v1',JSON.stringify([{...history[0],wpm:88}]));
 await initAccount(true);await initAccountPage();
 assert.equal(el('local-best-wpm').textContent,88);
 assert.equal(el('local-primary-action').textContent,'Practice Again →');
 for(const id of ['practice-shared','practice-upgrades','practice-cert-upsell','practice-exam-upsell','practice-next'])assert.equal(el(id).hidden,false,id);
 assert.equal(el('practice-exam-unlock').textContent,'Unlock ₹99 →');
 assert.equal(el('practice-next-action').href,'/daily-typing-challenge/');
 const date=new Date();
 localStorage.setItem('typingmint.streak.v1',JSON.stringify([[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')]));
 events.storage({key:'typingmint.streak.v1'});
 assert.equal(el('local-streak').textContent,'Day 1');
 assert.match(el('local-streak-note').textContent,/Practiced today/);
 assert.equal(el('practice-sign-in').hidden,false);
 assert.equal(el('practice-login').hidden,false);
 assert.equal(el('cloud-sync').hidden,true);
 assert.equal(typeof el('cloud-sync-link').onclick,'function');
 session=account;
 await initAccount(true);await initAccountPage();
 assert.equal(el('practice-title').textContent,'Cloud Practice Dashboard');
 assert.equal(el('practice-user').textContent,'us***@example.com');
 assert.equal(el('practice-account-email').textContent,account.email);
 assert.equal(el('practice-settings').hidden,false);
 assert.equal(el('practice-settings').open,true);
 for(const id of ['local-mode-status','practice-login','practice-links','local-utility','practice-sign-in'])assert.equal(el(id).hidden,true,id);
 for(const id of ['cloud-identity','practice-logout','practice-refresh','practice-accuracy-card','practice-dashboard'])assert.equal(el(id).hidden,false,id);
 events.storage({key:'typingmint.history.v1'});
 assert.equal(el('local-best-wpm').textContent,55);
 assert.equal(el('practice-accuracy').textContent,'96%');
 assert.equal(el('practice-secondary').href,'/typing-lessons/?lesson=2');
 assert.equal(el('practice-exam-upsell').hidden,false);
 assert.equal(el('practice-cert-upsell').hidden,false);
 assert.equal(el('practice-exam-action').hidden,true);
 assert.equal(el('practice-cert-action').hidden,true);
 assert.equal(el('practice-exam-unlock').textContent,'Unlock ₹99 →');
 assert.equal(el('practice-cert-price').textContent,'₹99');
 assert.equal(el('practice-next').hidden,true);
 assert.equal(el('local-streak-value').hidden,true);
 assert.equal(el('practice-tests').hidden,false);
 assert.equal(String(el('practice-tests').textContent),'1');
 assert.equal(el('practice-record-action').href,'/certificate-assessment/');
 assert.equal(el('practice-sync-toast').hidden,true);
 assert.equal(el('practice-baseline').hidden,true);
 events['typingmint:regionchange']({detail:{country:'US'}});
 assert.equal(el('practice-exam-unlock').textContent,'Unlock $4.99 →');
 assert.equal(el('practice-cert-price').textContent,'$4.99');
 assert.match(el('practice-exam-copy').textContent,/US Civil Service/);
 events['typingmint:regionchange']({detail:{country:'IN'}});
 assert.match(el('practice-exam-copy').textContent,/SSC CGL DEST/);
 purchases={examPack:'paid',certificate:'issued',mode:'live'};
 history[0].wpm=60;
 el('practice-settings').open=false;
 history.push({...history[0],mode:'daily'});
 await el('practice-refresh').onclick();
 assert.equal(el('local-best-wpm').textContent,60);
 assert.equal(el('practice-sync-toast').textContent,'Progress synced ✓ Just now');
 assert.equal(el('practice-sync-toast').hidden,false);
 assert.equal(el('practice-settings').open,false);
 assert.equal(el('practice-exam-action').hidden,false);
 assert.equal(el('practice-cert-action').hidden,false);
 assert.equal(String(el('practice-tests').textContent),'2');
 assert.equal(el('practice-exam-action').href,'/exam-pro/#pro-history-wrap');
 assert.equal(el('practice-cert-action').textContent,'View certificates →');
 assert.equal(el('practice-upgrades').hidden,true);
 history.pop();
 const last=history.pop();
 purchases={examPack:'ordered',certificate:'not_issued'};
 await el('practice-refresh').onclick();
 assert.equal(el('practice-baseline').hidden,false);
 assert.equal(el('practice-accuracy').textContent,'—');
 assert.equal(el('practice-accuracy-note').textContent,'Take 1 test to unlock');
 assert.equal(el('practice-next').hidden,true);
 assert.equal(String(el('practice-tests').textContent),'0');
 assert.equal(el('practice-record-action').href,'/certificate-assessment/#skill-record-preview');
 assert.equal(el('practice-record-action').textContent,'Preview sample Skill Record →');
 assert.equal(el('practice-exam-status').className,'practice-pending');
 assert.equal(el('practice-exam-action').textContent,'Complete Order →');
 history.push(last);
 progressFails=true;
 purchases={examPack:null,certificate:'ordered',mode:'live'};
 await el('practice-refresh').onclick();
 assert.equal(el('progress-status').textContent,'Cloud temporarily unavailable.');
 assert.equal(el('practice-sync-toast').hidden,true);
 assert.equal(el('practice-exam-status').textContent,'Status unavailable');
 assert.equal(el('practice-cert-status').textContent,'Payment pending');
 assert.equal(el('practice-upgrades').hidden,true);
 progressFails=false;
 await el('practice-import').onclick();
 assert.equal(saved,2);
 await el('practice-logout').onclick();
 assert.ok(reloaded);
});


test('masked identity never exposes the full local part and product status fails closed',()=>{
 assert.equal(maskPracticeEmail('abhay22123@gmail.com'),'abhay22***@gmail.com');
 assert.equal(maskPracticeEmail('a@example.com'),'***@example.com');
 assert.equal(maskPracticeEmail(null),'Signed in');
 for(const country of ['IN','US','GB']){
  const unpaid=practicePurchasePresentation({examPack:'unpaid',certificate:'not_issued'},country);
  assert.equal(unpaid.exam[3],true);assert.equal(unpaid.certificate[3],true);
  for(const data of [null,{}, {examPack:'ordered',certificate:'ordering'}, {examPack:'revoked',certificate:'revoked'}, {examPack:'paid',certificate:'issued'}]){
   const {exam,certificate}=practicePurchasePresentation(data,country);
   assert.equal(exam[3],false);assert.equal(certificate[3],false);
  }
 }
});


test('next step requires a timed baseline and a completed daily challenge today before suggesting purchases',()=>{
 const now=new Date(2026,11,24,12),yesterday=new Date(2026,11,23,12);
 const record=(mode,changes={})=>({mode,date:now.toISOString(),seconds:60,wpm:35,accuracy:96,...changes});
 const offers={examPack:'unpaid',certificate:'not_issued'};
 const next=(history,purchases=offers,country='IN')=>practiceNextStep(history,purchases,country,now);
 assert.equal(next([]).href,'/1-minute-typing-test/');
 assert.equal(next([record('game')]).href,'/1-minute-typing-test/');
 assert.equal(next([record('words',{assisted:true})]).href,'/1-minute-typing-test/');
 const baseline=record('words'),daily=record('daily');
 for(const extra of [[],[record('daily',{date:yesterday.toISOString()})],[record('daily',{seconds:20})],[record('daily',{accuracy:0})],[record('words')]])
  assert.equal(next([baseline,...extra]).href,'/daily-typing-challenge/');
 assert.equal(next([baseline,daily]).href,'/certificate/');
 assert.match(next([baseline,daily]).label,/₹99/);
 assert.match(next([baseline,daily],offers,'US').label,/\$4\.99/);
 const beginner=[record('words',{wpm:20,accuracy:91}),daily];
 assert.equal(next(beginner).href,'/exam-pro/');
 assert.match(next(beginner).label,/₹99/);
 // Do not combine speed from one session with accuracy from another.
 assert.equal(next([record('words',{wpm:45,accuracy:85}),record('words',{wpm:25,accuracy:100}),daily]).href,'/exam-pro/');
 assert.equal(next(beginner,{examPack:'paid',certificate:'not_issued'}).href,'/certificate/');
 assert.equal(next([baseline,daily],{examPack:'unpaid',certificate:'issued'}).href,'/exam-pro/');
 assert.equal(next([baseline,daily],{examPack:'paid',certificate:'issued'}).label,'Continue Exam Pro →');
 assert.equal(next([baseline,daily],{examPack:'ordered',certificate:'ordering'}).href,'/1-minute-typing-test/');
 assert.equal(next([baseline,daily],null).href,'/1-minute-typing-test/');
});

test('My Practice serves usable actions before session resolution and keeps statistics hidden',()=>{
 assert.match(myPracticePage,/id="practice-summary">/);
 assert.match(myPracticePage,/id="local-primary-action" href="\/1-minute-typing-test\/"/);
 assert.match(myPracticePage,/id="practice-metrics"[^>]* hidden>/);
 assert.match(accountPage,/id="practice-summary" hidden>/);
});
