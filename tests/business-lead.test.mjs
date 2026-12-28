import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initMonetize,renderBusinessSales} from '../src/monetize-ui.mjs';
import {initEarlyAccess} from '../src/early-access.mjs';

test('landing page ships consistent pilot terms and a protected request dialog',()=>{
 const html=readFileSync(new URL('../dist/for-business/index.html',import.meta.url),'utf8');
 const dialog=html.match(/<dialog id="business-access"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(dialog);
 assert.equal(html.match(/2 batches &amp; 25 candidate invitations/g)?.length,1);
 assert.match(html,/24\+ supported languages/);
 assert.match(html,/Start Free Pilot →/);
 assert.match(html,/aria-controls="business-access">Contact Sales \/ Demo/);
 assert.match(html,/aria-controls="business-access">Request Pro access →/);
 assert.match(dialog,/INSTITUTE \/ TEAM PRO/);
 assert.match(dialog,/Request Pro Access/);
 assert.match(dialog,/type="hidden" name="region" id="business-region" value="GLOBAL"/);
 for(const name of ['orgName','contactName','email']) assert.match(dialog,new RegExp('name="'+name+'"[^>]*required'));
 assert.match(dialog,/Phone \/ Messaging \(optional\)/);
 assert.match(dialog,/id="business-captcha"/);
 assert.match(dialog,/email secure checkout and onboarding details after reviewing your request/);
 assert.match(dialog,/\$19\/month/);
 assert.match(dialog,/id="business-access-success" hidden/);
 assert.doesNotMatch(html.replace(dialog,''),/data-early-access="business"|id="business-captcha"|href="#early-access"/);
 const css=readFileSync(new URL('../src/site-design.css',import.meta.url),'utf8');
 assert.match(css,/#business-captcha\{min-height:76px;width:100%;overflow:visible;margin-block:12px\}/);
 assert.match(css,/#business-access(?:,#practice-sync-dialog\))?\{background-image:linear-gradient[^}]+background-size:100% 4px/);
});

function setup(t,hash=''){
 const field={},price={},modalPrice={},contact={},button={disabled:true},status={},captcha={clientWidth:270};
 const hero={},card={},close={},done={focus(){this.focused=true}};
 const success={hidden:true,querySelector:()=>done};
 const dialog=Object.assign(new EventTarget(),{
  open:false,showModal(){this.open=true;},close(){this.open=false;},
  querySelector:()=>success,querySelectorAll:()=>[close,done]
 });
 const form={dataset:{earlyAccess:'business'},hidden:false,closest:()=>dialog,
  querySelector:sel=>sel==='button'?button:sel==='#business-captcha'?captcha:status,reset(){field.value=field.defaultValue;}};
 let onChange,widget,body,resets=0,configCalls=0,submissions=0,fail=false;
 const byId={'site-country':{dataset:{country:'US'}},'business-region':field,'business-contact-label':contact};
 const mocks={
  location:{hash},
  document:{
   getElementById:id=>byId[id],
   querySelectorAll:sel=>sel==='[data-institute-price]'?[price,modalPrice]:sel==='[aria-controls="business-access"]'?[hero,card]:[form],
   addEventListener:(type,fn)=>{assert.equal(type,'typingmint:regionchange');onChange=fn;}
  },
  turnstile:{render:(container,options)=>{assert.ok(dialog.open);assert.equal(container,captcha);widget=options;return 1;},reset:()=>resets++},
  FormData:class { *[Symbol.iterator](){yield ['region',field.value];} },
  fetch:async(url,options)=>{
   if(url==='/api/growth/config'){configCalls++;return Response.json({leadSiteKey:'key'});}
   assert.equal(url,'/api/growth/leads');body=JSON.parse(options.body);submissions++;
   return fail?Response.json({error:'Please retry.'},{status:503}):Response.json({ok:true});
  }
 };
 for(const [key,value] of Object.entries(mocks)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 return {field,price,modalPrice,contact,button,status,hero,card,close,done,success,dialog,form,
  change:country=>onChange({detail:{country}}),
  widget:()=>widget,body:()=>body,resets:()=>resets,configCalls:()=>configCalls,submissions:()=>submissions,fail:value=>{fail=value;}};
}

test('both CTAs open the same dialog, lazy Turnstile gates submission, and region stays synced',async t=>{
 const ui=setup(t);
 await initMonetize('business-landing');
 await initEarlyAccess();
 assert.equal(ui.price.textContent,'$19/month');
 assert.equal(ui.modalPrice.textContent,'$19/month');
 assert.equal(ui.contact.textContent,'Phone / Messaging (optional)');
 assert.equal(ui.field.value,'GLOBAL');
 assert.equal(ui.configCalls(),0);
 assert.equal(ui.dialog.open,false);
 await ui.hero.onclick();
 assert.ok(ui.dialog.open);
 assert.equal(ui.status.textContent,'Verifying security check...');
 assert.equal(ui.widget().action,'business_lead');
 assert.equal(ui.widget().size,'compact');
 assert.equal(ui.configCalls(),1);
 assert.ok(ui.button.disabled);
 await ui.form.onsubmit({preventDefault(){}});
 assert.equal(ui.submissions(),0);
 ui.close.onclick();
 assert.equal(ui.dialog.open,false);
 await ui.card.onclick();
 assert.ok(ui.dialog.open);
 assert.equal(ui.configCalls(),1);
 ui.widget().callback('first');
 assert.equal(ui.status.textContent,'');
 ui.widget()['expired-callback']();
 assert.equal(ui.status.textContent,'Verifying security check...');
 assert.ok(ui.button.disabled);
 ui.widget().callback('second');
 assert.equal(ui.button.disabled,false);
 ui.change('IN');
 assert.equal(ui.price.textContent,'₹999/month');
 assert.equal(ui.modalPrice.textContent,'₹999/month');
 assert.equal(ui.contact.textContent,'WhatsApp (optional)');
 await ui.form.onsubmit({preventDefault(){}});
 assert.deepEqual(ui.body(),{region:'IN',product:'business',turnstileToken:'second'});
 assert.equal(ui.field.value,'IN');
 assert.ok(ui.button.disabled);
 assert.equal(ui.form.hidden,true);
 assert.equal(ui.success.hidden,false);
 assert.equal(ui.done.focused,true);
 ui.done.onclick();
 await ui.hero.onclick();
 assert.equal(ui.form.hidden,false);
 assert.equal(ui.success.hidden,true);
 assert.equal(ui.resets(),1);
 assert.equal(ui.status.textContent,'Verifying security check...');
 ui.change('GB');
 assert.equal(ui.field.value,'GLOBAL');
 assert.equal(ui.price.textContent,'$19/month');
 assert.equal(ui.modalPrice.textContent,'$19/month');
 assert.equal(ui.contact.textContent,'Phone / Messaging (optional)');
});

test('old dashboard link opens the modal, and submission failure preserves the form for retry',async t=>{
 const ui=setup(t,'#early-access');
 await initMonetize('business-landing');
 await initEarlyAccess();
 assert.ok(ui.dialog.open);
 ui.fail(true);
 ui.widget().callback('first');
 await ui.form.onsubmit({preventDefault(){}});
 assert.equal(ui.status.textContent,'Please retry.');
 assert.equal(ui.form.hidden,false);
 assert.ok(ui.success.hidden);
 assert.equal(ui.resets(),1);
 assert.ok(ui.button.disabled);
 ui.fail(false);
 ui.widget().callback('second');
 assert.equal(ui.status.textContent,'Please retry.');
 await ui.form.onsubmit({preventDefault(){}});
 assert.equal(ui.success.hidden,false);
});

test('Exam Pro still uses its own success state without loading Turnstile',async t=>{
 const button={disabled:false},status={},done={focus(){}},success={hidden:true,querySelector:()=>done};
 const dialog={open:true,querySelector:selector=>{assert.equal(selector,'#exam-access-success');return success;}};
 const form={dataset:{earlyAccess:'exam_pack'},hidden:false,closest:()=>dialog,querySelector:selector=>selector==='button'?button:status,reset(){}};
 const globals={
  document:{querySelectorAll:()=>[form]},
  FormData:class extends Map{constructor(){super([['email','test@example.org']]);}},
  fetch:async(url,options)=>{assert.equal(url,'/api/growth/leads');assert.deepEqual(JSON.parse(options.body),{product:'exam_pack',email:'test@example.org'});return Response.json({ok:true});}
 };
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 await initEarlyAccess();
 await form.onsubmit({preventDefault(){}});
 assert.equal(form.hidden,true);
 assert.equal(success.hidden,false);
});

test('landing CTAs, audience, plan comparison and dashboard preview describe actual features',()=>{
 const html=readFileSync(new URL('../dist/for-business/index.html',import.meta.url),'utf8');
 const hero=html.match(/<section class="mint-growth-hero business-landing-hero">[\s\S]*?<\/section>/)[0];
 const free=html.match(/<article class="mint-bento mint-emerald business-plan-card">[\s\S]*?<\/article>/)[0];
 const pro=html.match(/<article class="mint-bento mint-purple business-plan-card" id="biz-upgrade">[\s\S]*?<\/article>/)[0];
 const sharedModal=html.match(/<dialog id="business-access"[\s\S]*?<\/dialog>/)[0];
 assert.match(hero,/href="\/dashboard\/business\/">Start Free Pilot →/);
 assert.match(hero,/href="\/auth\/business\/">Institute Login →/);
 assert.match(hero,/No credit card required · Setup in 2 minutes · Works on mobile &amp; desktop/);
 assert.match(hero,/Built for Coaching Institutes &amp; Training Centers/);
 assert.match(hero,/<a[^>]*id="business-sales-whatsapp"[^>]*hidden>Chat on WhatsApp →/);
 assert.match(hero,/hidden>Usually replies within 2–4 working hours on WhatsApp/);
 assert.equal((html.match(/Start Free Pilot →/g)||[]).length,3);
 assert.match(html,/SSC CGL DEST, SSC CHSL, RRB NTPC, MP CPCT, State Clerk/);
 assert.match(html,/Hiring Teams/);
 for(const label of ['Basic individual and reusable invite links','Basic score view and instant CSV export','Exam presets and configurable WPM/accuracy thresholds'])assert.ok(free.includes(label));
 assert.match(pro,/Everything in Free Pilot/);
 assert.match(pro,/Unlimited batches/);assert.match(pro,/Up to 1,000 invitations\/month/);assert.match(pro,/data-institute-price>\$19\/month/);
 assert.doesNotMatch(pro,/reusable|CSV export/i);assert.doesNotMatch(sharedModal,/reusable links, CSV export/);
 assert.match(html,/Compare results across more batches/);
 assert.match(html,/What you get in dashboard/);
 const preview=html.match(/<section class="panel mint-bento business-dashboard-preview">[\s\S]*?<\/section>/)[0];
 assert.ok(preview.indexOf('report-preview-link')<preview.indexOf('business-preview-grid'));
 assert.equal(preview.match(/<li>/g).length,6);
 assert.match(free,/class="business-plan-price">Free<\/strong>/);
 assert.match(pro,/class="business-popular">POPULAR<\/span>/);
 for(const card of [free,pro])assert.match(card,/<\/ul><div class="business-plan-actions">/);
 assert.match(hero,/business-start-actions">\s*<a[^>]+>Start Free Pilot →<\/a>\s*<button[^>]+>Contact Sales \/ Demo<\/button>\s*<\/div>\s*<p[^>]+>No credit card required[^<]+<\/p>\s*<p[^>]+>Already registered\?/);
 assert.match(pro,/Institute-branded QR Skill Records &amp; PDF reports/);
 assert.match(html,/aria-controls="report-preview">Preview sample institute report →/);
 assert.match(html,/<dialog id="report-preview"[\s\S]*?<iframe title="Institute-branded certificate preview"/);
 for(const classes of ['min-h-screen flex flex-col','flex-1','mt-auto'])assert.ok(html.includes('class="'+classes+'"'));
 for(const label of ['Net WPM','Accuracy','Errors','Threshold review (Pass / Needs Review / Below threshold)','Student name / Roll No','Instant CSV export'])assert.ok(html.includes(label));
 assert.match(html,/No credit card required for pilot · Invitations expire after 7 days · Unproctored scores support human review only\./);
 assert.doesNotMatch(html,/Free Pilot includes up to|24 hours/);
});
test('WhatsApp CTA and response estimate appear only for configured valid sales destinations',()=>{
 const link={hidden:true,removeAttribute(name){delete this[name];}},reply={hidden:true},support={};
 const root={getElementById:id=>({'business-sales-whatsapp':link,'business-sales-response':reply,'business-pro-support':support}[id])};
 renderBusinessSales(null,root);
 assert.equal(link.hidden,true);assert.equal(reply.hidden,true);
 assert.equal(support.textContent,'Priority support & onboarding');
 renderBusinessSales({whatsapp:'https://wa.me/919123456789?text=Hello'},root);
 assert.equal(link.hidden,false);assert.equal(link.href,'https://wa.me/919123456789?text=Hello');assert.equal(reply.hidden,false);
 assert.equal(support.textContent,'Priority WhatsApp support & onboarding');
 for(const whatsapp of ['https://wa.me.evil.test/919123456789','javascript:alert(1)','https://wa.me/91XXXXXXXXXX']){
  renderBusinessSales({whatsapp},root);
  assert.equal(link.hidden,true);assert.equal(reply.hidden,true);assert.equal(link.href,undefined);
 }
});
test('anonymous visitors load public WhatsApp sales config, even if the pilot is disabled',async t=>{
 const {monetizationAPI}=await import('../src/monetize-api.mjs');
 const env={CERTIFICATE_MODE:'live',BUSINESS_WHATSAPP_NUMBER:'919123456789',BUSINESS_CHECKOUT_IN_URL:'https://rzp.io/l/merchant-demo'};
 const response=await monetizationAPI(new Request('https://typingmint.com/api/growth/config'),env),config=await response.json();
 assert.equal(config.business,false);assert.equal(config.businessCommerce.checkoutIN,null);
 assert.match(config.businessCommerce.whatsapp,/^https:\/\/wa.me\/919123456789\?/);
 const link={hidden:true,removeAttribute(name){delete this[name];}},reply={hidden:true},support={};
 const byId={'business-sales-whatsapp':link,'business-sales-response':reply,'business-pro-support':support,'site-country':{dataset:{country:'IN'}}};
 let requests=0;
 const mocks={document:{getElementById:id=>byId[id],querySelectorAll:()=>[],addEventListener(){}},
  fetch:async(url,options)=>{requests++;assert.equal(url,'/api/growth/config');assert.equal(options.method,'GET');return Response.json(config);}};
 for(const [key,value] of Object.entries(mocks)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 await initMonetize('business-landing');
 assert.equal(requests,1);assert.equal(link.hidden,false);assert.equal(reply.hidden,false);
});
