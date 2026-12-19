import test from 'node:test';
import assert from 'node:assert/strict';
import {initAccountPage} from '../src/growth-ui.mjs';
import {businessCallback} from '../src/account-client.mjs';

const token='a'.repeat(64);
function setup(t,request){
 const elements=new Map();
 function element(id){
  if(!elements.has(id))elements.set(id,{
   hidden:true,classList:new Set(),querySelector:element,closest:element,prepend(){},append(){}
  });
  const el=elements.get(id);
  el.classList.remove=el.classList.delete;
  return el;
 }
 const redirects=[],calls=[];
 const globals={
  window:{addEventListener(){}},localStorage:{},sessionStorage:{},
  document:{getElementById:element,createElement:element},
  location:{search:'?purpose=business',hash:'',replace:url=>redirects.push(url)},
  fetch:async(url,options)=>{
   calls.push([url,JSON.parse(options.body)]);
   return request(options.signal);
  }
 };
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  Object.defineProperty(globalThis,key,{value,configurable:true});
 }
 return {redirects,calls,status:element('account-sync-status'),confirm:element('practice-redeem'),button:element('practice-confirm')};
}
const success=()=>Response.json({account:{id:'business-user'}});
test('Business link signs in once and redirects without confirmation',async t=>{
 let finish;
 const ui=setup(t,()=>new Promise(resolve=>{finish=resolve}));
 await initAccountPage({token});
 assert.equal(ui.status.textContent,'Signing you in to Business Portal…');
 assert.equal(ui.confirm.hidden,true);
 await ui.button.onclick();
 assert.deepEqual(ui.calls,[['/api/account/redeem',{token}]]);
 finish(success());
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(ui.redirects,['/dashboard/business/']);
});
test('Slow verification stops before allowing manual retry',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const ui=setup(t,signal=>ui.calls.length===1?new Promise((_,reject)=>signal.onabort=()=>reject(Error())):success());
 await initAccountPage({token});
 t.mock.timers.tick(5000);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(ui.confirm.hidden,false);
 await ui.button.onclick();
 assert.equal(ui.calls.length,2);
 assert.deepEqual(ui.redirects,['/dashboard/business/']);
});
test('Manual mode waits for a click and expired links offer recovery',async t=>{
 const ui=setup(t,()=>Response.json({error:'Invalid or expired sign-in link.'},{status:400}));
 await initAccountPage({token,manual:true});
 assert.equal(ui.calls.length,0);
 assert.equal(ui.confirm.hidden,false);
 await ui.button.onclick();
 assert.equal(ui.confirm.hidden,true);
 assert.equal(ui.status.textContent,'Invalid or expired sign-in link.');
 assert.deepEqual(ui.redirects,[]);
});
test('Malformed credentials never call redemption',async t=>{
 const ui=setup(t,success);
 await initAccountPage({token:'invalid'});
 assert.equal(ui.calls.length,0);
 assert.equal(ui.confirm.hidden,true);
});

test('Only Business callbacks accept fragment and query credentials',()=>{
 const base='https://typingmint.com/account/?purpose=business';
 for(const suffix of ['#login=','&token_hash=','&code=']){
  assert.deepEqual(businessCallback(new URL(base+suffix+token)),{token,manual:false});
 }
 assert.deepEqual(businessCallback(new URL(base+'&manual=1#login='+token)),{token,manual:true});
 assert.equal(businessCallback(new URL(base+'#cloud-sync')),null);
 assert.equal(businessCallback(new URL(base.replace('business','checkout')+'#login='+token)),null);
});
