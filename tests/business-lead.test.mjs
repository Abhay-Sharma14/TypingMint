import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initMonetize} from '../src/monetize-ui.mjs';
import {initEarlyAccess} from '../src/early-access.mjs';

test('landing page ships consistent pilot terms, CTA and protected lead form',()=>{
 const html=readFileSync(new URL('../dist/for-business/index.html',import.meta.url),'utf8');
 assert.equal(html.match(/2 batches &amp; 25 candidate invitations/g)?.length,2);
 assert.match(html,/24\+ supported languages/);
 assert.match(html,/Start Free Pilot →/);
 assert.match(html,/type="hidden" name="region"/);
 assert.match(html,/id="business-captcha"/);
 assert.match(html,/activation link and secure checkout within 24 hours/);
 assert.doesNotMatch(html,/₹999|\$19\/month|Do not transfer money/);
});

test('navbar selection controls the visible price and submitted region through a Turnstile reset',async t=>{
 const field={},price={},button={disabled:true},status={},captcha={clientWidth:270};
 const form={dataset:{earlyAccess:'business'},querySelector:sel=>sel==='button'?button:sel==='#business-captcha'?captcha:status,reset(){field.value=field.defaultValue;}};
 let onChange,widget,body,resets=0;
 const mocks={
  document:{
   getElementById:id=>id==='site-country'?{dataset:{country:'US'}}:field,
   querySelectorAll:sel=>sel==='[data-institute-price]'?[price]:[form],
   addEventListener:(type,fn)=>{assert.equal(type,'typingmint:regionchange');onChange=fn;}
  },
  turnstile:{render:(container,options)=>{assert.equal(container,captcha);widget=options;return 1;},reset:()=>resets++},
  FormData:class { *[Symbol.iterator](){yield ['region',field.value];} },
  fetch:async(url,options)=>{
   if(url==='/api/growth/config')return Response.json({leadSiteKey:'key'});
   assert.equal(url,'/api/growth/leads');body=JSON.parse(options.body);return Response.json({ok:true});
  }
 };
 for(const [key,value] of Object.entries(mocks)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  globalThis[key]=value;
 }
 await initMonetize('business-landing');
 assert.equal(price.textContent,'$19/month');
 assert.equal(field.value,'GLOBAL');
 await initEarlyAccess();
 assert.equal(widget.action,'business_lead');
 assert.equal(widget.size,'compact');
 assert.ok(button.disabled);
 widget.callback('first');
 widget['expired-callback']();
 assert.ok(button.disabled);
 widget.callback('second');
 assert.equal(button.disabled,false);
 onChange({detail:{country:'IN'}});
 assert.equal(price.textContent,'₹999/month');
 await form.onsubmit({preventDefault(){}});
 assert.deepEqual(body,{region:'IN',product:'business',turnstileToken:'second'});
 assert.equal(field.value,'IN');
 assert.ok(button.disabled);
 assert.equal(resets,1);
 onChange({detail:{country:'GB'}});
 assert.equal(field.value,'GLOBAL');
 assert.equal(price.textContent,'$19/month');
});
