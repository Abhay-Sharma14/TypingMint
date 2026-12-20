import {mountTurnstile} from './turnstile.mjs';

import {examPackPrice} from './pricing.mjs';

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

export function earlyAccessForm(product){
 const business=product==='business';
 const note=business?"Submit your details to get your instant activation link and secure checkout via email.":'We will share verified payment instructions if access is available. Do not transfer money until you receive those instructions.';
 return `<section class="panel mint-bento" id="early-access"><h2>${business?'Request Pro access / Contact Sales':'Join Early Access'}</h2>
 <form class="biz-form" data-early-access="${product}">
 ${business?'<input type="hidden" name="region" id="business-region"><label>Organization name<input class="field" name="orgName" maxlength="80" required></label><label>Contact name<input class="field" name="contactName" maxlength="80" required></label>':''}
 <label>Email<input class="field" type="email" name="email" maxlength="254" required></label>
 <label>${business?'<span id="business-contact-label">Phone / Messaging (optional)</span>':"WhatsApp (optional)"}<input class="field" name="whatsapp" maxlength="40" type="tel"></label>
 <label>Message (optional)<textarea class="field" name="message" maxlength="500"></textarea></label>
 ${business?'<div id="business-captcha"></div><button type="submit" class="btn primary" disabled>Request Pro access</button>':'<button class="btn primary">Request access</button>'}
 <p role="status"></p></form><p class="mint-note">${note}</p></section>`;
}

async function connectForm(form){
 const product=form.dataset.earlyAccess,business=product==='business';
 const button=form.querySelector('button'),status=form.querySelector('[role=status]');
 let token='',widget,busy=false;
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
   if(product==='exam_pack'){
    const dialog=form.closest('dialog'),success=dialog.querySelector('#exam-access-success');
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
   if(business)globalThis.turnstile?.reset(widget);
  }
 };
 if(!business)return;
 try{
  const response=await fetch('/api/growth/config',{cache:'no-store'});
  const {leadSiteKey}=await response.json();
  if(!response.ok||!leadSiteKey)throw Error();
  widget=await mountTurnstile(form.querySelector('#business-captcha'),leadSiteKey,'business_lead',
   value=>{token=value;update();},error=>{status.textContent=error;});
 }catch{status.textContent='Security check could not load. Refresh the page or use Contact us in the footer.';}
}
export function initEarlyAccess(){
 return Promise.all(Array.from(document.querySelectorAll('[data-early-access]'),connectForm));
}
