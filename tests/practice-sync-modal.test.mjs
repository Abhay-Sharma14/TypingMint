import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accountPage} from '../src/growth-view.mjs';
import {initAccountPage} from '../src/growth-ui.mjs';

test('My Practice keeps the sign-in form inside one closed, labeled dialog',()=>{
 const html=readFileSync(new URL('../dist/my-practice/index.html',import.meta.url),'utf8');
 const dialog=html.match(/<dialog id="practice-sync-dialog"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(dialog);
 assert.doesNotMatch(dialog.split('>')[0],/\sopen(?:\s|$)/);
 assert.match(dialog,/CROSS-DEVICE SYNC/);
 assert.match(dialog,/Sync Your Progress/);
 assert.match(dialog,/Sign in with a one-time email link to back up your WPM, streaks, and lessons across desktop and mobile\. No password needed\./);
 assert.match(dialog,/type="email"[^>]+required[^>]+placeholder="you@example.com"/);
 assert.match(dialog,/id="practice-captcha"/);
 assert.match(dialog,/Send Sign-In Link →/);
 assert.match(dialog,/href="\/privacy\/">Privacy notice/);
 assert.equal((html.match(/aria-controls="practice-sync-dialog"/g)||[]).length,3);
 assert.doesNotMatch(html.replace(dialog,''),/id="practice-login-form"|id="practice-captcha"/);
 assert.match(html,/id="cloud-sync" hidden/);
 const css=readFileSync(new URL('../src/site-design.css',import.meta.url),'utf8');
 assert.match(css,/#practice-sign-in\{[^}]+text-decoration:none/);
 assert.match(css,/#practice-sign-in:is\(:hover,:focus-visible\)\{text-decoration:underline/);
 assert.match(css,/#practice-sync-dialog\)\{background-image:linear-gradient[^}]+background-size:100% 4px/);
 assert.match(css,/#practice-sync-dialog\)::backdrop\{[^}]+backdrop-filter:blur/);
});

function setup(t,{search='',hash='',enabled=true,configError=false}={}){
 const elements=new Map();
 for(const [tag,id] of accountPage.matchAll(/<[^>]* id="([^"]+)"[^>]*>/g)){
  elements.set(id,Object.assign(new EventTarget(),{
   hidden:tag.includes(' hidden'),disabled:tag.includes(' disabled'),classList:new Set(),
   querySelector:sel=>element(id+sel),closest:sel=>element(id+sel),
   prepend(){},append(child){child.parent=this;},replaceChildren(){},focus(){this.focused=true;}
  }));
  elements.get(id).classList.remove=elements.get(id).classList.delete;
 }
 function element(id){
  if(!elements.has(id))elements.set(id,{hidden:true,querySelector:selector=>element(id+selector),prepend(){}});
  return elements.get(id);
 }
 const modal=element('practice-sync-dialog'),cloud=element('cloud-sync'),login=element('practice-login');
 modal.open=false;modal.showModal=function(){this.open=true;};modal.close=function(){this.open=false;};
 let widget,renderCount=0,resetCount=0,fail=false,finish,pause=false;
 const requests=[],redirects=[];
 const globals={
  location:{search,hash,pathname:'/account/',replace:url=>redirects.push(url)},
  history:{replaceState(){}},
  localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null},
  document:{getElementById:element,createElement:()=>({})},window:{addEventListener(){}},
  turnstile:{render(container,options){
   assert.equal(container,element('practice-captcha'));
   assert.ok(modal.open||!cloud.hidden);
   widget=options;renderCount++;return 1;
  },reset(){resetCount++;}},
  fetch:async(url,options)=>{
   if(url.endsWith('/config'))return configError?Response.json({error:'Unavailable'},{status:503}):Response.json({enabled,siteKey:'test'});
   assert.equal(url,'/api/account/request');
   requests.push(JSON.parse(options.body));
   if(pause)await new Promise(resolve=>{finish=resolve;});
   return fail?Response.json({error:'Try again later.'},{status:503}):Response.json({sent:true});
  }
 };
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 element('practice-email').value='person@example.org';
 element('practice-captcha').clientWidth=270;
 return {element,modal,cloud,login,requests,redirects,widget:()=>widget,renders:()=>renderCount,resets:()=>resetCount,
  fail:v=>{fail=v;},pause:v=>{pause=v;},finish:()=>finish()};
}
const event=()=>({preventDefault(){}});
test('guest triggers open the same popup and load one CAPTCHA only when visible',async t=>{
 const ui=setup(t);
 await initAccountPage();
 assert.ok(ui.cloud.hidden);
 assert.equal(ui.modal.open,false);
 assert.equal(ui.renders(),0);
 assert.equal(ui.element('practice-sign-in').hidden,false);
 assert.equal(ui.element('cloud-sync-link').hidden,false);
 await ui.element('practice-sign-in').onclick(event());
 assert.ok(ui.modal.open);
 assert.equal(ui.renders(),1);
 assert.equal(ui.widget().action,'practice_login');
 assert.equal(ui.widget().size,'compact');
 ui.element('practice-sync-close').onclick();
 assert.equal(ui.modal.open,false);
 await ui.element('cloud-sync-link').onclick(event());
 assert.ok(ui.modal.open);
 assert.equal(ui.renders(),1);
 const form=ui.element('practice-login-form'),button=ui.element('practice-send');
 await form.onsubmit(event());
 assert.equal(ui.requests.length,0);
 ui.widget().callback('expired');
 ui.widget()['expired-callback']();
 assert.ok(button.disabled);
 ui.widget().callback('valid');
 assert.equal(button.disabled,false);
 ui.pause(true);
 const submission=form.onsubmit(event());
 await form.onsubmit(event());
 assert.equal(ui.requests.length,1);
 assert.ok(button.disabled);
 ui.modal.close();
 ui.finish();await submission;
 assert.match(ui.element('practice-login-status').textContent,/Check your inbox/);
 assert.equal(ui.resets(),0);
 await ui.element('practice-sign-in').onclick(event());
 assert.equal(ui.resets(),1);
 assert.ok(button.disabled);
 assert.deepEqual(ui.requests,[{email:'person@example.org',turnstileToken:'valid',purpose:null}]);
});
test('legacy cloud-sync link opens modal, and failed request can be retried',async t=>{
 const ui=setup(t,{hash:'#cloud-sync'});
 await initAccountPage();
 assert.ok(ui.modal.open);
 ui.fail(true);ui.widget().callback('one');
 await ui.element('practice-login-form').onsubmit(event());
 assert.equal(ui.element('practice-login-status').textContent,'Try again later.');
 assert.ok(ui.element('practice-send').disabled);
 ui.fail(false);ui.widget().callback('two');
 await ui.element('practice-login-form').onsubmit(event());
 assert.match(ui.element('practice-login-status').textContent,/Check your inbox/);
 assert.equal(ui.requests.length,2);
});
for(const purpose of ['business','checkout']){
 test('dedicated '+purpose+' sign-in still displays the form and sends its purpose',async t=>{
  const ui=setup(t,{search:'?purpose='+purpose,hash:'#cloud-sync'});
  await initAccountPage();
  assert.equal(ui.modal.open,false);
  assert.equal(ui.cloud.hidden,false);
  assert.equal(ui.login.parent,ui.cloud);
  assert.equal(ui.renders(),1);
  ui.widget().callback('valid');
  await ui.element('practice-login-form').onsubmit(event());
  assert.equal(ui.requests[0].purpose,purpose);
  assert.match(ui.element('account-sync-status').textContent,/Check your inbox/);
 });
}
test('magic-link confirmation remains available outside the dialog without rendering CAPTCHA',async t=>{
 const ui=setup(t,{hash:'#login='+'a'.repeat(64)});
 await initAccountPage();
 assert.equal(ui.modal.open,false);
 assert.equal(ui.cloud.hidden,false);
 assert.equal(ui.element('practice-redeem').hidden,false);
 assert.equal(ui.login.hidden,true);
 assert.equal(ui.renders(),0);
});
for(const configError of [false,true])test('guest practice stays available when cloud account config '+(configError?'fails':'is disabled'),async t=>{
 const ui=setup(t,{enabled:false,configError});
 await initAccountPage();
 assert.equal(ui.modal.open,false);
 assert.equal(ui.cloud.hidden,true);
 assert.equal(ui.element('practice-summary').hidden,false);
 for(const id of ['practice-nav-login','practice-sign-in','cloud-sync-link'])assert.equal(ui.element(id).hidden,false);
 await ui.element('practice-nav-login').onclick(event());
 assert.ok(ui.modal.open);
 assert.match(ui.element('practice-login-status').textContent,/unavailable|could not load/);
 assert.equal(ui.element('practice-retry').hidden,false);
 assert.equal(ui.element('local-primary-action').textContent,'Start 1-Min Test →');
 assert.equal(ui.renders(),0);
});

test('checkout with disabled login has a free preview fallback',async t=>{
 const ui=setup(t,{search:'?purpose=checkout',enabled:false});
 await initAccountPage();
 assert.equal(ui.cloud.hidden,false);
 assert.match(ui.element('account-sync-status').textContent,/free previews/);
 assert.equal(ui.element('practice-summary').hidden,true);
});
