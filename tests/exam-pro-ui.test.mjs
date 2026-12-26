import test from 'node:test';
import assert from 'node:assert/strict';
import {examProPage} from '../src/monetize-view.mjs';
import {exam} from '../src/monetize-ui.mjs';
import {initAccount} from '../src/account-client.mjs';
import {renderExamResultOffers} from '../src/exam-report.mjs';

class Element{
 constructor(tag='div',text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.classList={add:()=>{}};this.value='';this.hidden=false;this.disabled=false;this.checked=false;}
 addEventListener(k,fn){this.events[k]=fn;}
 setAttribute(k,v){this.attrs[k]=v;}
 removeAttribute(k){delete this.attrs[k];delete this[k];}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 insertAdjacentElement(){}
 before(){}
 remove(){}
 focus(){}
 scrollIntoView(){}
 contains(el){return this.children.includes(el);}
 querySelectorAll(selector){return selector==='button'?this.children.filter(x=>x.tag==='button'):[];}
 closest(){return this;}
}
function fixture(t,{signedIn=false,config={},status={state:'unpaid'},statusFails=false}={}){
 const elements=new Map([...examProPage.matchAll(/<([^ >]+)[^>]* id="([^"]+)"[^>]*>/g)].map(([tag,name,id])=>[id,Object.assign(new Element(name),{hidden:tag.includes(' hidden'),disabled:tag.includes(' disabled')})]));
 const el=id=>elements.get(id),account={id:'account-1',email:'purchase@example.com'},events={},requests=[];
 elements.set('site-country',Object.assign(new Element(),{dataset:{country:'IN'}}));
 const modal=el('exam-access'),form=new Element('form'),contact=new Element('input'),label=new Element('label'),submit=new Element('button'),notice=new Element('p');
 contact.closest=()=>label;form.elements={whatsapp:contact};form.querySelector=sel=>sel==='button'?submit:notice;
 modal.querySelector=()=>form;modal.querySelectorAll=()=>[new Element('button'),new Element('button')];modal.showModal=()=>modal.open=true;modal.close=()=>{modal.open=false;modal.events.close?.();};
 const store=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
 let orderState=status,fail=statusFails,razorOptions;
 const globals={
  document:{getElementById:el,createElement:tag=>new Element(tag),addEventListener:(k,f)=>events[k]=f},
  window:{addEventListener(){}},location:{search:'',hash:'',pathname:'/exam-pro/',assign(){}},
  localStorage:store(),sessionStorage:store(),
  Image:class extends Element{},
  Razorpay:class {constructor(options){razorOptions=options;}open(){}},
  fetch:async(url,options={})=>{
   const path=url.split('/').slice(-2).join('/'),data=options.body?JSON.parse(options.body):null;
   requests.push({path,data});
   if(path==='account/session')return Response.json({account:signedIn?account:null});
   if(path==='growth/config')return Response.json(config);
   if(path==='exam/status')return fail?Response.json({error:'Unavailable'},{status:503}):Response.json(orderState);
   if(path==='exam/order')return Response.json({state:'ordered',orderId:'order_test',keyId:'rzp_test_merchant',amount:9900,currency:'INR'});
   if(path==='exam/reconcile'){orderState={state:'paid',attempts:[]};return Response.json({ok:true});}
   if(path==='exam/manual'){orderState={state:'ordered',provider:'manual',manualPending:true};return Response.json({state:'ordered'});}
   throw Error('Unexpected request '+url);
  }
 };
 for(const [k,v] of Object.entries(globals)){const old=Object.getOwnPropertyDescriptor(globalThis,k);t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k]);Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});}
 return {el,events,requests,razor:()=>razorOptions,setStatus:value=>orderState=value,fail:value=>fail=value,filter:(id,key)=>{const group=el(id),target=group.children.find(x=>x.dataset.filter===key);assert.ok(target);group.events.click({target});}};
}
const gateway={mode:'test',examPack:true,examProvider:'razorpay',price:9900,currency:'INR',examService:true};
const actions=rows=>rows.map(row=>row.children.at(-1).children[0]);
test('guest catalog shows 8/25, expands/collapses, filters Hindi, and directs locked cards to checkout',async t=>{
 const ui=fixture(t,{config:gateway});await initAccount(true);await exam();
 const {el}=ui;
 assert.equal(el('pro-mocks').children.length,8);assert.equal(el('mock-count').textContent,'Showing 8 of 25 mocks');
 assert.equal(actions(el('pro-mocks').children).filter(a=>a.href.includes('preview=')).length,4);
 assert.equal(el('growth-login').hidden,false);assert.equal(el('pro-login-link').textContent,'Pay ₹99 & Unlock Instantly');
 assert.equal(el('pro-order').hidden,true);
 el('mock-toggle').onclick();assert.equal(el('mock-count').textContent,'Showing 25 of 25 mocks');assert.equal(actions(el('pro-mocks').children).filter(a=>a.href==='#pro-panel').length,21);
 el('mock-toggle').onclick();assert.equal(el('pro-mocks').children.length,8);
 ui.filter('mock-languages','hi');assert.ok(el('pro-mocks').children.every(m=>m.dataset.language==='hi'));assert.equal(el('mock-count').textContent,'Showing 8 of 9 mocks');
 el('mock-toggle').onclick();assert.equal(el('mock-count').textContent,'Showing 9 of 9 mocks');
 el('mock-region-switch').onclick();assert.equal(el('exam-price').textContent,'$4.99');assert.equal(el('growth-login').hidden,true);
 assert.equal(el('pro-billing-region').hidden,false);el('pro-billing-region').onclick();assert.equal(el('exam-price').textContent,'₹99');
 el('pro-unavailable').onclick();assert.equal(el('exam-access').open,true);
});
test('Razorpay CTA requires terms, prevents duplicate initiation and unlocks only after server confirmation',async t=>{
 const ui=fixture(t,{signedIn:true,config:gateway});await initAccount(true);await exam();const {el}=ui;
 assert.equal(el('pro-order').hidden,false);assert.equal(el('pro-buy').disabled,true);
 el('pro-terms').checked=true;el('pro-authorized').checked=true;el('pro-terms').onchange();
 assert.equal(el('pro-buy').disabled,false);
 await el('pro-buy').onclick();assert.equal(ui.razor().amount,9900);assert.equal(ui.razor().prefill.email,'purchase@example.com');
 await el('pro-buy').onclick();assert.equal(ui.requests.filter(r=>r.path==='exam/order').length,1);
 assert.equal(el('pro-history-wrap').hidden,true);
 await ui.razor().handler({razorpay_order_id:'order_test',razorpay_payment_id:'pay_test',razorpay_signature:'signature'});
 assert.equal(el('pro-order').hidden,true);assert.equal(el('pro-history-wrap').hidden,false);assert.match(el('monetize-status').textContent,/mock pack is unlocked/);
 assert.ok(actions(el('pro-mocks').children).every(b=>b.textContent==='Start mock →'));
});
test('manual fallback displays configured QR and link, prevents repeat payment, and offers WhatsApp only after reference submission',async t=>{
 const manual={...gateway,mode:'live',examProvider:'manual',manual:{upi:'merchant@bank',link:'https://rzp.io/i/merchant',amount:9900,currency:'INR',test:false},examWhatsapp:'https://wa.me/919876543210'};
 const ui=fixture(t,{signedIn:true,config:manual});await initAccount(true);await exam();const {el}=ui;
 assert.equal(el('pro-manual').hidden,false);assert.equal(el('pro-manual-qr').hidden,false);assert.match(el('pro-manual-upi').href,/am=99/);
 assert.equal(el('pro-manual-link').href,manual.manual.link);
 assert.equal(el('pro-whatsapp').hidden,true);
 el('pro-terms').checked=true;el('pro-authorized').checked=true;el('pro-terms').onchange();assert.equal(el('pro-buy').disabled,true);
 el('pro-manual-reference').value='UTR123456';el('pro-manual-reference').oninput();assert.equal(el('pro-buy').disabled,false);
 await el('pro-buy').onclick();
 assert.equal(ui.requests.filter(r=>r.path==='exam/manual').length,1);
 assert.equal(el('pro-order').hidden,true);assert.equal(el('pro-manual').hidden,true);
 assert.equal(el('pro-whatsapp').href,manual.examWhatsapp);assert.equal(el('pro-whatsapp').hidden,false);
 assert.match(el('monetize-status').textContent,/awaiting manual verification/);
 assert.equal(el('pro-history-wrap').hidden,true);
 ui.setStatus({state:'paid',attempts:[]});await el('pro-refresh').onclick();
 assert.equal(el('pro-history-wrap').hidden,false);assert.equal(el('pro-whatsapp').hidden,true);
});
test('unknown purchase status blocks checkout and result offers remain regional without duplicate links',async t=>{
 const ui=fixture(t,{signedIn:true,config:gateway,statusFails:true});await initAccount(true);await exam();
 assert.equal(ui.el('pro-order').hidden,true);assert.match(ui.el('monetize-status').textContent,/Could not confirm purchase status/);
 ui.fail(false);await ui.el('pro-refresh').onclick();assert.equal(ui.el('pro-order').hidden,false);
 const result=ui.el('pro-result-next');
 renderExamResultOffers(result,'IN');assert.equal(result.children[2].children[0].textContent,'Get TypingMint Certificate — ₹99 →');
 renderExamResultOffers(result,'US');assert.equal(result.children[2].children.length,2);assert.equal(result.children[2].children[0].textContent,'Get TypingMint Certificate — $4.99 →');
 assert.equal(result.children[2].children[1].href,'/for-business/');
});

test('disabled checkout offers previews and working early access without a dead sign-in link',async t=>{
 const {el}=fixture(t,{config:{mode:'test',examPack:false,examService:false,examLeads:true}});
 await initAccount(true);await exam();
 for(const id of ['growth-login','pro-recover','pro-payment-support','exam-history-note','pro-order'])assert.equal(el(id).hidden,true,id);
 assert.doesNotMatch(el('monetize-status').textContent,/TEST MODE|region/);
 assert.equal(el('exam-pro-unlock-link').textContent,'Join Early Access →');
 const locked=actions(el('pro-mocks').children).find(x=>x.href==='#exam-access');
 locked.onclick({preventDefault(){}});assert.equal(el('exam-access').open,true);
});

test('signed-in previews skip status when Exam Pro service is disabled',async t=>{
 const {requests,el}=fixture(t,{signedIn:true,config:{examService:false,examPack:false,examLeads:true}});
 await initAccount(true);await exam();await el('pro-refresh').onclick();
 assert.equal(requests.filter(r=>r.path==='growth/config').length,2);
 assert.equal(requests.some(r=>r.path==='exam/status'),false);
});
