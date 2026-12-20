import test from 'node:test';
import assert from 'node:assert/strict';
import {accountPage} from '../src/growth-view.mjs';
import {initAccountPage} from '../src/growth-ui.mjs';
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
 assert.doesNotMatch(accountPage.split('id="practice-dashboard"')[1],/mint-stat|practice-metrics|practice-refresh|practice-logout/);
 const elements=new Map([...accountPage.matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)].map(([tag,id])=>[id,{
  hidden:tag.includes(' hidden'),classList:{add(){}},replaceChildren(){},append(){},addEventListener(){}
 }]));
 const el=id=>elements.get(id),events={},account={id:'abc',email:'user@example.com'};
 const storage=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
 let session=null,reloaded=false,saved=0;
 const history=[{mode:'words',wpm:55,accuracy:96,date:new Date().toISOString(),seconds:60,errors:1}];
 const globals={
  location:{search:'',hash:'',reload(){reloaded=true;}},localStorage:storage(),sessionStorage:storage(),
  document:{getElementById:el,createElement:()=>({append(){}}),head:{append:s=>s.onload()}},
  window:{addEventListener:(k,fn)=>events[k]=fn,confirm:()=>true},turnstile:{render:()=>1},
  fetch:async url=>{
   const path=url.split('/').pop();
   if(path==='save')saved++;
   return Response.json({session:{account:session},config:{enabled:true},progress:{history,lessons:['home-index']},save:{},logout:{}}[path]);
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
 assert.equal(el('practice-sign-in').hidden,false);
 assert.equal(el('practice-login').hidden,false);
 assert.equal(el('cloud-sync').hidden,true);
 assert.equal(typeof el('cloud-sync-link').onclick,'function');
 session=account;
 await initAccount(true);await initAccountPage();
 assert.equal(el('practice-title').textContent,'Cloud Practice Dashboard');
 assert.equal(el('practice-user').textContent,account.email);
 for(const id of ['local-mode-status','practice-login','practice-links','local-utility','practice-sign-in'])assert.equal(el(id).hidden,true,id);
 for(const id of ['cloud-identity','practice-logout','practice-refresh','practice-accuracy-card','practice-dashboard'])assert.equal(el(id).hidden,false,id);
 events.storage({key:'typingmint.history.v1'});
 assert.equal(el('local-best-wpm').textContent,55);
 assert.equal(el('practice-accuracy').textContent,'96%');
 assert.equal(el('practice-secondary').href,'/typing-lessons/?lesson=2');
 history[0].wpm=60;
 await el('practice-refresh').onclick();
 assert.equal(el('local-best-wpm').textContent,60);
 await el('practice-import').onclick();
 assert.equal(saved,2);
 await el('practice-logout').onclick();
 assert.ok(reloaded);
});
