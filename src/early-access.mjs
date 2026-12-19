import {mountTurnstile} from './turnstile.mjs';

export const examContactLabel=region=>region==='IN'?'WhatsApp (optional)':'Phone / Messaging (optional)';

export function earlyAccessForm(product){
 const business=product==='business';
 const exam=product==='exam_pack';
 const note=exam?"Submit your email and we'll send your Early Access invite and secure checkout link within 24 hours."
  :business?"Submit your details to request Pro activation and receive secure checkout instructions via email.":'We will share verified payment instructions if access is available. Do not transfer money until you receive those instructions.';
 return `<section class="panel mint-bento" id="early-access"><h2>${business?'Request Pro access / Contact Sales':'Join Early Access'}</h2>
 <form class="biz-form" data-early-access="${product}">
 ${business?'<input type="hidden" name="region" id="business-region"><label>Organization name<input class="field" name="orgName" maxlength="80" required></label><label>Contact name<input class="field" name="contactName" maxlength="80" required></label>':''}
 <label>Email<input class="field" type="email" name="email" maxlength="254" required></label>
 <label>${exam?`<span id="exam-contact-label">${examContactLabel("US")}</span>`:business?'<span id="business-contact-label">Phone / Messaging (optional)</span>':"WhatsApp (optional)"}<input class="field" name="whatsapp" maxlength="40" type="tel"></label>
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
   status.textContent=product==='exam_pack'?'Request received. Look for your Early Access invite and secure checkout link within 24 hours.':business?'Request received. We will email you with activation and secure checkout instructions.':'Request received. We will contact you with access and payment instructions.';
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
