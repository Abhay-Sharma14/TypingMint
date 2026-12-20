import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {historyPage} from '../src/growth-view.mjs';
import {learningWidget} from '../src/learning-view.mjs';
import {initHistoryPage,historyCSV,initProgressSync} from '../src/growth-ui.mjs';
import {initLearning} from '../src/learning-ui.mjs';
import {initAccount} from '../src/account-client.mjs';
import {LOCAL_LESSON_KEY} from '../src/local-practice.mjs';
const read=path=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const historyKey='typingmint.history.v1',lessonKey='typingmint.lessons.v1',weakKey='typingmint.weak.v1';
const result={date:'2026-12-20T12:00:00Z',mode:'words',seconds:60,wpm:52,accuracy:97,errors:3};
const click=()=>({preventDefault(){}});

test('both personal routes highlight My Practice and remain private',()=>{
 for(const route of ['typing-progress','typing-history']){
  const html=read(route+'/index.html');
  assert.match(html,/aria-current="page" id="practice-account-nav" href="\/my-practice\/"/);
  assert.match(html,/noindex,follow/);
  assert.doesNotMatch(read('sitemap.xml'),new RegExp('/'+route+'/'));
 }
 assert.match(read('progress/index.html'),/url=\/typing-progress\//);
 assert.match(read('history/index.html'),/url=\/typing-history\//);
 const progress=read('typing-progress/index.html');
 assert.match(progress,/aria-controls="practice-sync-dialog" hidden>Sign in to sync →/);
 assert.match(progress,/id="progress-history-link"[^>]+>Start 1-Min Test →/);
 assert.match(progress,/id="progress-weak-link"[^>]+>Take a Typing Test →/);
 assert.match(progress,/id="clear-learning-dialog" aria-labelledby/);
 const history=read('typing-history/index.html');
 assert.match(history,/← Back to My Practice/);
 assert.match(history,/Your Typing History/);
 assert.match(history,/Review saved results stored in this browser\. Up to 100 completed exercises\./);
 assert.match(history,/class="panel mint-bento mint-rainbow history-card"/);
 assert.match(history,/No typing tests saved yet/);
 assert.match(history,/id="history-export"[^>]+disabled/);
 assert.match(history,/id="clear-history"[^>]+hidden/);
 assert.equal((history.match(/class="history-tool-card"/g)||[]).length,4);
 for(const route of ['keyboard-test','wpm-calculator','daily-typing-challenge','typing-lessons'])assert.ok(history.includes('class="history-tool-card" href="/'+route+'/"'));
});

function setup(t,markup,initial={}){
 class Element extends EventTarget{
  constructor(tag=''){super();this.hidden=tag.includes(' hidden');this.disabled=tag.includes(' disabled');this.children=[];this.style={};this.dataset={};}
  setAttribute(k,v){this[k]=v;}
  append(...els){this.children.push(...els);}
  replaceChildren(...els){this.children=els;this.textContent='';}
  focus(){this.focused=true;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  click(){this.clicked=true;}
  remove(){}
 }
 const elements=new Map([...markup.matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)].map(([tag,id])=>[id,new Element(tag)]));
 const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 const storage=new Map(Object.entries(initial).map(([key,value])=>[key,JSON.stringify(value)]));
 const local={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const events={},downloads=[],requests=[];
 let blob,widget,renderCount=0,session=null;
 const document={getElementById:el,createElement:()=>new Element(),createElementNS:()=>new Element(),body:{append:a=>downloads.push(a)}};
 const url={createObjectURL:value=>{blob=value;return 'blob:mock';},revokeObjectURL(){}};
 const globals={
  document,window:{addEventListener:(key,fn)=>{(events[key]??=[]).push(fn);}},localStorage:local,sessionStorage:local,
  location:{search:'',hash:'',reload(){}},URL:url,
  turnstile:{render:(container,options)=>{assert.ok(el('practice-sync-dialog').open);widget=options;renderCount++;return 1;},reset(){}},
  fetch:async(url,options)=>{
   if(url.endsWith('/config'))return Response.json({enabled:true,siteKey:'test'});
   if(url.endsWith('/session'))return Response.json({account:session});
   assert.equal(url,'/api/account/request');requests.push(JSON.parse(options.body));return Response.json({sent:true});
  }
 };
 for(const [key,value] of Object.entries(globals)){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 return {el,local,get:k=>JSON.parse(local.getItem(k)),put:(k,v)=>local.setItem(k,JSON.stringify(v)),
  fire:(type,event)=>{for(const fn of events[type]||[])fn(event);},downloads,blob:()=>blob,requests,widget:()=>widget,renders:()=>renderCount,session:v=>{session=v;}};
}

test('progress updates empty CTAs, confirms reset, and leaves speed test history intact',t=>{
 const ui=setup(t,learningWidget({mode:'progress'}));
 initLearning('progress');
 assert.equal(ui.el('progress-history-link').href,'/1-minute-typing-test/');
 assert.equal(ui.el('progress-history-link').textContent,'Start 1-Min Test →');
 assert.equal(ui.el('progress-weak-link').textContent,'Take a Typing Test →');
 assert.match(ui.el('progress-weak').textContent,/Complete 1 test/);
 ui.put(historyKey,[result]);ui.put(lessonKey,{'home-index':true});ui.put(weakKey,{a:3});ui.put(LOCAL_LESSON_KEY,'home-index');
 ui.fire('storage',{key:historyKey});
 assert.equal(ui.el('progress-history-link').href,'/typing-history/');
 assert.equal(ui.el('progress-history-link').textContent,'Full history →');
 assert.equal(ui.el('progress-weak-link').href,'/weak-key-practice/');
 ui.el('clear-learning').onclick();assert.ok(ui.el('clear-learning-dialog').open);
 ui.el('clear-learning-dialog-cancel').onclick();assert.deepEqual(ui.get(weakKey),{a:3});
 ui.el('clear-learning').onclick();ui.el('clear-learning-dialog-confirm').onclick();
 assert.equal(ui.el('clear-learning-dialog').open,false);
 assert.deepEqual(ui.get(weakKey),{});assert.deepEqual(ui.get(lessonKey),{});assert.equal(ui.get(LOCAL_LESSON_KEY),null);
 assert.deepEqual(ui.get(historyKey),[result]);
 assert.equal(ui.el('progress-weak-link').textContent,'Take a Typing Test →');
 assert.equal(ui.el('progress-history-link').textContent,'Full history →');
});

test('progress sync opens the shared modal directly, renders CAPTCHA lazily, and sends the same email link',async t=>{
 const ui=setup(t,learningWidget({mode:'progress'}));
 await initProgressSync();
 assert.equal(ui.el('progress-sync-link').hidden,false);
 assert.equal(ui.renders(),0);
 await ui.el('progress-sync-link').onclick(click());
 assert.ok(ui.el('practice-sync-dialog').open);
 assert.equal(ui.widget().action,'practice_login');
 ui.el('practice-email').value='person@example.org';
 ui.widget().callback('token');
 await ui.el('practice-login-form').onsubmit(click());
 assert.deepEqual(ui.requests,[{email:'person@example.org',turnstileToken:'token',purpose:null}]);
 assert.match(ui.el('practice-login-status').textContent,/Check your inbox/);
});

test('signed-in progress offers its cloud dashboard without showing the sign-in trigger',async t=>{
 const ui=setup(t,learningWidget({mode:'progress'}));
 ui.session({id:'user-1',email:'person@example.org'});
 await initAccount(true);
 try{
  await initProgressSync();
  assert.equal(ui.el('progress-sync-link').hidden,true);
  assert.equal(ui.el('progress-cloud-link').hidden,false);
  assert.equal(ui.renders(),0);
 }finally{ui.session(null);await initAccount(true);}
});

test('history switches between empty and populated, exports CSV, and clears only after confirmation',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const ui=setup(t,historyPage,{[lessonKey]:{'home-index':true}});
 initHistoryPage();
 assert.equal(ui.el('empty').hidden,false);
 assert.equal(ui.el('clear-history').hidden,true);
 assert.equal(ui.el('history-export').disabled,true);
 ui.el('history-export').onclick();
 assert.equal(ui.downloads.length,0);
 ui.put(historyKey,[result]);ui.fire('storage',{key:historyKey});
 assert.equal(ui.el('empty').hidden,true);
 assert.equal(ui.el('history-start').hidden,true);
 assert.equal(ui.el('clear-history').hidden,false);
 assert.equal(ui.el('history-export').disabled,false);
 assert.equal(ui.el('history-body').children.length,1);
 ui.el('history-export').onclick();
 assert.equal(ui.downloads[0].download,'typingmint-history.csv');
 assert.equal(await ui.blob().text(),historyCSV([result]));
 t.mock.timers.tick(1000);
 ui.el('clear-history').onclick();assert.ok(ui.el('clear-history-dialog').open);
 ui.el('clear-history-dialog-cancel').onclick();assert.deepEqual(ui.get(historyKey),[result]);
 ui.el('clear-history').onclick();ui.el('clear-history-dialog-confirm').onclick();
 assert.deepEqual(ui.get(historyKey),[]);
 assert.deepEqual(ui.get(lessonKey),{'home-index':true});
 assert.equal(ui.el('empty').hidden,false);
 assert.ok(ui.el('history-start').focused);
 assert.equal(ui.el('history-export').disabled,true);
});

test('history CSV quotes values and neutralizes spreadsheet formulas',()=>{
 assert.match(historyCSV([{...result,mode:'=HYPERLINK("test")'}]),/"'=HYPERLINK\(""test""\)"/);
 assert.match(historyCSV([result]),/"words","60","52","97","3"/);
});
