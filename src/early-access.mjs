import {mountTurnstile} from './turnstile.mjs';

import {examPackPrice,institutePrice} from './pricing.mjs';
import {proAllowance} from './plans.mjs';

export function examAccessSubtitle(region){
 return `Get instant notification and checkout access for all 25 ${region==='IN'?'India':'US'} simulations (${examPackPrice(region).label} one-time).`;
}

export const examAccessDialog=`<dialog id="exam-access" class="biz-dialog" aria-labelledby="exam-access-title" aria-describedby="exam-access-subtitle">
 <div class="biz-dialog-head"><h2 id="exam-access-title">Join Exam Pro Early Access</h2>
 <button class="btn" type="button" aria-label="Close" data-close>×</button></div>
 <p id="exam-access-subtitle">${examAccessSubtitle('US')}</p>
 <form class="biz-form" method="dialog" data-early-access="exam_pack">
 <label>Email<input class="field" name="email" type="email" autocomplete="email" maxlength="254" required autofocus></label>
 <label hidden>WhatsApp (optional)<input class="field" type="tel" name="whatsapp" maxlength="40" autocomplete="tel" disabled></label>
 <label>Message (optional)<textarea class="field" name="message" rows="3" maxlength="500"></textarea></label>
 <button class="btn primary" type="submit">Request Early Access</button>
 <p role="status"></p></form>
 <div id="exam-access-success" hidden><p role="status">✓ Request received. We’ll email you when checkout is available.</p>
 <button class="btn primary" type="button" data-close>Done</button></div>
</dialog>`;

export const businessAccessDialog=`<dialog id="business-access" class="biz-dialog" aria-labelledby="business-access-title" aria-describedby="business-access-subtitle">
 <div class="biz-dialog-head"><div><span class="mint-tag mint-purple">INSTITUTE / TEAM PRO</span><h2 id="business-access-title">Request Pro Access</h2></div>
 <button class="btn" type="button" aria-label="Close" data-close>×</button></div>
 <p id="business-access-subtitle">Unlimited batches, up to ${proAllowance}, reusable links, CSV export, and priority support (<span data-institute-price>${institutePrice('US').label}</span>).</p>
 <form class="biz-form" method="dialog" data-early-access="business">
 <input type="hidden" name="region" id="business-region" value="GLOBAL">
 <div class="biz-form-pair business-lead-pair">
 <label>Organization name<input class="field" name="orgName" autocomplete="organization" maxlength="80" required autofocus></label>
 <label>Contact name<input class="field" name="contactName" autocomplete="name" maxlength="80" required></label></div>
 <label>Email<input class="field" type="email" name="email" autocomplete="email" maxlength="254" required></label>
 <label><span id="business-contact-label">Phone / Messaging (optional)</span><input class="field" name="whatsapp" maxlength="40" type="tel" autocomplete="tel"></label>
 <label>Message (optional)<textarea class="field" name="message" rows="2" maxlength="500"></textarea></label>
 <div id="business-captcha"></div>
 <p role="status" id="business-lead-status"></p>
 <button type="submit" class="btn primary" disabled>Request Pro Access →</button>
 <p class="mint-note" id="business-access-helper">We'll email your instant activation link and secure checkout details.</p>
 </form>
 <div id="business-access-success" hidden><p role="status">✓ Request received. We will email you with activation and secure checkout instructions.</p>
 <button class="btn primary" type="button" data-close>Done</button></div>
</dialog>`;

export function earlyAccessForm(product){
 if(product==='business')return businessAccessDialog;
 return `<section class="panel mint-bento" id="early-access"><h2>Join Early Access</h2>
 <form class="biz-form" data-early-access="${product}">
 <label>Email<input class="field" type="email" name="email" maxlength="254" required></label>
 <label>WhatsApp (optional)<input class="field" name="whatsapp" maxlength="40" type="tel"></label>
 <label>Message (optional)<textarea class="field" name="message" maxlength="500"></textarea></label>
 <button class="btn primary">Request access</button>
 <p role="status"></p></form><p class="mint-note">We will share verified payment instructions if access is available. Do not transfer money until you receive those instructions.</p></section>`;
}

async function connectForm(form){
 const product=form.dataset.earlyAccess,business=product==='business';
 const button=form.querySelector('button'),status=form.querySelector('[role=status]');
 let token='',widget,busy=false,mounting=null,resetPending=false;
 const dialog=form.closest('dialog');
 const update=()=>{button.disabled=busy||(business&&!token);};
 form.onsubmit=async event=>{
  event.preventDefault();
  if(button.disabled||busy)return;
  busy=true;update();status.textContent='Submitting…';
  try{
   const payload={product,...Object.fromEntries(new FormData(form))};
   if(business)payload.turnstileToken=token;
   const response=await fetch('/api/growth/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const data=await response.json().catch(()=>null);
   if(!response.ok||!data?.ok)throw Error(data?.error||'Could not submit your request. Please retry.');
   if(dialog){
    const success=dialog.querySelector(business?'#business-access-success':'#exam-access-success');
    status.textContent='';
    if(dialog.open){
     form.hidden=true;
     success.hidden=false;
     success.querySelector('button').focus();
    }
   }else status.textContent=business?'Request received. We will email you with activation and secure checkout instructions.':'Request received. We will contact you with access and payment instructions.';
   form.reset();
  }catch(e){status.textContent=e.message||'Unable to submit. Please retry.';}
  finally{
   busy=false;token='';update();
   if(business&&widget!=null){
    if(dialog.open&&!form.hidden)globalThis.turnstile?.reset(widget);
    else resetPending=true;
   }
  }
 };
 if(!business)return;
 // Render only after showModal: a closed dialog has zero measured width.
 async function ensureCaptcha(){
  if(widget!=null){
   if(resetPending){resetPending=false;token='';update();globalThis.turnstile?.reset(widget);}
   return;
  }
  if(mounting)return mounting;
  status.textContent='Loading security check…';
  mounting=(async()=>{
   try{
    const response=await fetch('/api/growth/config',{cache:'no-store'});
    const {leadSiteKey}=await response.json();
    if(!response.ok||!leadSiteKey)throw Error();
    if(!dialog.open){status.textContent='';return;}
    widget=await mountTurnstile(form.querySelector('#business-captcha'),leadSiteKey,'business_lead',
     value=>{token=value;update();if(value&&(status.textContent==='Loading security check…'||status.textContent.startsWith('Security check could not load')))status.textContent='';},
     error=>{status.textContent=error;});
    if(status.textContent==='Loading security check…')status.textContent='';
   }catch{status.textContent='Security check could not load. Refresh the page or use Contact us in the footer.';}
   finally{mounting=null;}
  })();
  return mounting;
 }
 const success=dialog.querySelector('#business-access-success');
 async function open(){
  if(dialog.open)return;
  form.hidden=false;
  success.hidden=true;
  dialog.showModal();
  await ensureCaptcha();
 }
 for(const trigger of document.querySelectorAll('[aria-controls="business-access"]'))trigger.onclick=open;
 for(const close of dialog.querySelectorAll('[data-close]'))close.onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
 });
 // Existing dashboard links still reach the request form.
 if(location.hash==='#early-access'||location.hash==='#business-access')await open();
}
export function initEarlyAccess(){
 return Promise.all(Array.from(document.querySelectorAll('[data-early-access]'),connectForm));
}
