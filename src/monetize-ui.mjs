import {examAccessSubtitle} from './early-access.mjs';
import {downloadExamReport,renderExamResultOffers} from './exam-report.mjs';
import {examPackPrice,priceFor,institutePrice} from './pricing.mjs';
import {activeAccount} from './account-client.mjs';
import {businessUpgrade} from './business-commerce.mjs';
import {allMockCatalog,mockCatalogPage,mockPreviewHref,mockModeLabel,EXAM_PACK_REGIONS,examPackRegion,catalogForRegion,freePreviewMock,freePreviewMocks,mockCountLabel,examCheckoutState} from './monetize-core.mjs';
import {graphemes,normalize} from './engine.mjs';
import {practiceInput} from './assisted.mjs';
const $=id=>document.getElementById(id),status=()=> $('monetize-status'),message=s=>{status().textContent=s;};
const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const say=(id,v)=>{$(id).textContent=v;};
async function api(path,data={},auth=true){
 const r=await fetch('/api/growth/'+path,{method:path==='config'?'GET':'POST',cache:'no-store',credentials:'same-origin',...(['config','exam/status'].includes(path)?{signal:AbortSignal.timeout(8000)}:{}),...(path==='config'?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,...(auth?{accountId:activeAccount()?.id}:{} )})})});
 let j;try{j=await r.json()}catch{throw Error('Could not connect. Please retry.')}if(!r.ok)throw Object.assign(Error(j.error||'Request failed.'),{status:r.status});return j;
}
function button(label,fn){const b=node('button',label);b.type='button';b.className='btn';b.onclick=fn;return b;}
function option(value,text){const el=node('option',text);el.value=value;return el;}
function lang(code){try{return new Intl.DisplayNames(['en'],{type:'language'}).of(code)||code}catch{return code}}
function scoreLabel(s){return s.wpm+' WPM · '+s.accuracy+'% accuracy · '+s.errors+' errors · '+s.correct+' correct characters';}
function makeRunner(onFinish,onFirstKey=null,onBusyChange=()=>{}){
 const wrap=$('pro-run'),input=$('pro-input'),prompt=$('pro-prompt'),assist=practiceInput(input),submit=$('pro-submit');let timer,deadline=0,total=0,text='',last='',target=[],done=false,sending=false,composing=false,strict=false,waiting=false,starting=false,india=false;const strictToggle=$('pro-strict');
 function draw(){const typed=graphemes(normalize(input.value));const start=Math.max(0,typed.length-50),end=Math.min(target.length,typed.length+220),frag=document.createDocumentFragment();let correct=0;for(let i=0;i<typed.length;i++)if(typed[i]===target[i])correct++;
 for(let i=start;i<end;i++){const el=node('span',target[i]);el.className=i<typed.length?(strict&&!done?'':typed[i]===target[i]?'correct':'wrong'):i===typed.length?'cursor':'';frag.append(el)}prompt.replaceChildren(frag);const caret=prompt.querySelector('.cursor');if(caret){const a=prompt.getBoundingClientRect(),b=caret.getBoundingClientRect();if(b.bottom>a.bottom-8)prompt.scrollTop+=b.bottom-a.bottom+8;}const elapsed=Math.max(1,total-Math.max(0,(deadline-performance.now())/1000));say('pro-live',strict&&!done?typed.length+(india?' / 2,000 Keys':' Keys'):assist.assisted?'Assisted attempt':Math.round(correct*12/elapsed)+' WPM · '+(typed.length?Math.round(correct/typed.length*100):100)+'% accuracy');}
 async function finish(){if(sending)return;sending=true;onBusyChange(true);submit.disabled=true;try{const result=await onFinish({typed:last,assisted:assist.assisted});say('pro-run-status',scoreLabel(result));submit.hidden=true;renderExamResultOffers($('pro-result-next'),india?'IN':'US');}catch(e){say('pro-run-status',e.message);submit.disabled=false;}finally{sending=false;onBusyChange(false);}}
 function tick(){if(waiting||starting)return;let left=Math.max(0,Math.ceil((deadline-performance.now())/1000));say('pro-time',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));if(left===0&&!done){done=true;if(strictToggle)strictToggle.disabled=false;clearInterval(timer);input.value=last;draw();input.disabled=true;submit.hidden=false;void finish();}}
 input.oninput=async()=>{if(done||composing||starting)return;if(waiting){if(!input.value)return;starting=true;input.disabled=true;try{const d=await onFirstKey();deadline=performance.now()+Math.max(0,d.deadline-d.serverNow);waiting=false;}catch(e){say("pro-run-status",e.message);input.value="";return;}finally{starting=false;input.disabled=false;input.focus();}}if(performance.now()>=deadline){input.value=last;tick();return;}input.value=normalize(input.value).slice(0,text.length+100);if(strict){if(!input.value.startsWith(last))input.value=last;input.value=graphemes(input.value).slice(0,india?2000:target.length).join('');}last=input.value;draw();};
 input.addEventListener('beforeinput',e=>{if(strict&&!done&&!composing&&e.inputType.startsWith('delete')&&e.cancelable)e.preventDefault()});input.addEventListener('keydown',e=>{if(strict&&!done&&!composing&&['Backspace','Delete'].includes(e.key))e.preventDefault()});input.addEventListener('compositionstart',()=>composing=true);input.addEventListener('compositionend',()=>{composing=false;input.dispatchEvent(new Event('input'));});submit.onclick=finish;document.addEventListener('visibilitychange',()=>{if(!wrap.hidden&&!done)tick()});window.addEventListener('pagehide',()=>clearInterval(timer));
 return data=>{clearInterval(timer);waiting=!!onFirstKey&&!data.deadline;starting=false;deadline=waiting?Infinity:performance.now()+Math.max(0,data.deadline-data.serverNow);total=data.seconds;strict=!!strictToggle?.checked;india=data.region==='IN';if(strictToggle)strictToggle.disabled=true;text=data.prompt;target=graphemes(normalize(text));if(strict&&india)target=target.slice(0,2000);last='';done=false;composing=false;assist.reset();input.value='';input.disabled=false;input.lang=data.language;prompt.lang=data.language;prompt.dir=data.language==='ur'?'rtl':'ltr';input.dir=prompt.dir;prompt.scrollTop=0;wrap.hidden=false;submit.hidden=true;say('pro-run-status','');$('pro-result-next').hidden=true;$('pro-result-next').replaceChildren();draw();if(waiting)say('pro-time',Math.floor(total/60)+':00');tick();timer=setInterval(tick,100);input.focus();};
}
export async function exam(){
 const mocks=$('pro-mocks');let order={},attempt='',state=activeAccount()?'checking':'unpaid',busy=false,purchaseBusy=false,refreshing=false,profile='all',language='all',expanded=false,config=null,configLoaded=false,region='US',attempts=[],runActive=false;
 const run=makeRunner(async payload=>{const data=await api('exam/finish',{id:attempt,...payload});await refresh();return data.result;},null,active=>{runActive=active;draw();});
 const statusBadge=(text,kind='soon')=>{message((config?.mode==='test'&&(config.examPack||state==='paid')?'TEST MODE · ':'')+text);status().className='mint-status mint-status-'+kind;};
 const dialog=$('exam-access'),form=dialog.querySelector('form');
 $('pro-unavailable').onclick=()=>dialog.showModal();
 for(const close of dialog.querySelectorAll('[data-close]'))close.onclick=()=>dialog.close();
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{
  form.hidden=false;
  $('exam-access-success').hidden=true;
  if(!form.querySelector('button').disabled)form.querySelector('[role=status]').textContent='';
 });
 const selectedCountry=()=>document.getElementById('site-country')?.dataset.country;
 const waitlist=()=>configLoaded&&config?.examLeads===true&&!config.examPack&&state==='unpaid';
 function openAccess(e){e.preventDefault();if(waitlist()&&!dialog.open)dialog.showModal()}
 const checkout=()=>examCheckoutState(config,state,region,!!activeAccount(),order);
 function fillFilters(id,items,label){
  const group=$(id);group.setAttribute('aria-label',label);group.replaceChildren(...items.map(([key,name])=>{const b=node('button',name);b.type='button';b.className='mint-filter';b.dataset.filter=key;b.setAttribute('aria-pressed',String(key==='all'));return b;}));
 }
 function syncBuy(){
  const c=checkout(),ref=$('pro-manual-reference').value.trim();
  $('pro-buy').disabled=purchaseBusy||!c.canPay||!$('pro-terms').checked||!$('pro-authorized').checked||(c.manual&&!/^[A-Za-z0-9-]{6,64}$/.test(ref));
 }
 function syncCheckout(){
  const {quote,available,canOrder,canPay,canSignIn,manual}=checkout(),paid=state==='paid';
  if(paid&&dialog.open)dialog.close();
  $('pro-unavailable').hidden=!waitlist()||purchaseBusy;
  $('exam-history-note').hidden=!paid&&!config?.examService;
  $('exam-pro-unlock-link').hidden=!paid&&!available&&!waitlist()&&!config?.examPack;
  $('growth-login').hidden=!canSignIn;
  $('pro-order').hidden=!canPay;
  $('pro-manual').hidden=!manual;
  $('pro-recover').hidden=!paid&&(!!activeAccount()||!config?.examService);
  Object.assign($('pro-recover'),paid?{href:'#pro-history-wrap',textContent:'View my mock results →'}:{href:'/account/?purpose=checkout',textContent:'Sign in with purchase email →'});
  Object.assign($('exam-pro-unlock-link'),paid?{href:'#pro-history-wrap',textContent:'View My Mock Results →'}:{href:'#pro-panel',textContent:'Unlock All 25 Mocks — '+quote.label});
  const hero=$('exam-pro-unlock-link');
  hero.onclick=waitlist()?openAccess:null;
  if(waitlist()){hero.textContent='Join Early Access →';hero.href='#exam-access'}
  else if(!paid&&!available)hero.textContent='View checkout options →';
  say('pro-login-link',manual?'Pay '+quote.label+' via UPI — Sign in': 'Pay '+quote.label+' & Unlock Instantly');
  say('pro-buy',purchaseBusy?'Confirming checkout…':manual?'Submit UTR / Reference →':state==='ordered'?'Resume checkout →':'Pay '+quote.label+' & Unlock Instantly');
  const support=$('pro-payment-support'),whatsapp=$('pro-whatsapp'),billing=$('pro-billing-region');
  billing.hidden=!(config?.examPack&&config.currency!==quote.currency&&state==='unpaid');
  if(!billing.hidden)billing.textContent='Switch to '+(config.currency==='INR'?'India':'US')+' checkout →';
  support.hidden=!configLoaded||(!order.manualPending&&!order.manualRejected&&!['ordering','revoked','unknown'].includes(state)&&!(state==='ordered'&&!canOrder)&&!(state==='unpaid'&&!available&&config?.examPack));
  say('pro-support-copy',order.manualPending?'Your reference has been submitted. Access will unlock after our operator verifies the actual payment. Do not transfer again.':order.manualRejected?'The reference could not be verified. Contact support before making another payment.':state==='ordered'||state==='ordering'?'An existing order needs review. Do not pay again until its status is confirmed.':state==='revoked'?'Contact support if you have questions about your purchase.':state==='unknown'?'We could not confirm your purchase status. Refresh before paying again.':'Your billing region differs from the selected exam catalog.');
  whatsapp.hidden=!(order.manualPending||order.manualRejected)||!config?.examWhatsapp;
  if(!whatsapp.hidden)whatsapp.href=config.examWhatsapp;else whatsapp.removeAttribute('href');
  if(!configLoaded||state==='checking')statusBadge('Checking checkout and purchase status…');
  else if(paid)statusBadge('✓ Your mock pack is unlocked.','live');
  else if(order.manualRejected)statusBadge('Payment reference needs review. Contact support.');
  else if(order.manualPending)statusBadge('Payment reference received — awaiting manual verification.');
  else if(state==='unknown')statusBadge('Could not confirm purchase status. Refresh to retry.');
  else if(state==='ordering')statusBadge('Checkout is being reconciled. Contact support if it remains pending.');
  else if(state==='revoked')statusBadge('Pack access was revoked.');
  else if(state==='ordered')statusBadge(canOrder?'Payment pending — resume secure checkout.':'Existing order needs support before paying again.');
  else if(!available)statusBadge(config?.examPack?'Checkout quote differs from this preview. Check your billing region and refresh.':config?'4 free previews available · Paid checkout is currently closed':'Could not load checkout. Refresh to retry.');
  else statusBadge(manual?'UPI / payment link · Manual verification required':'Secure checkout available · Instant unlock after confirmed payment','live');
  $('pro-refresh').hidden=!activeAccount()&&(!configLoaded||!!config);
  syncBuy();
 }
 function changeRegion(country){
  region=examPackRegion(country);const pack=EXAM_PACK_REGIONS[region],other=EXAM_PACK_REGIONS[region==='IN'?'US':'IN'];
  profile=language='all';expanded=false;
  say('exam-access-subtitle',examAccessSubtitle(region));
  const contact=form.elements.whatsapp;
  contact.disabled=contact.closest('label').hidden=region!=='IN';
  if(contact.disabled)contact.value='';
  say('exam-pro-subtitle',pack.subtitle);say('exam-price',examPackPrice(region).label);say('exam-pack-duration',pack.duration);say('pro-strict-label',pack.strictLabel);say('mock-region-label',pack.label+' · Practice catalog');say('mock-region-switch','View '+other.label+' →');
  $('exam-pro-free-link').href=mockPreviewHref(freePreviewMocks(region)[0]);
  fillFilters('mock-profiles',pack.profiles,'Exam filter');fillFilters('mock-languages',pack.modes,region==='IN'?'Language filter':'Practice mode filter');
  syncCheckout();draw();drawHistory();
 }
 $('mock-region-switch').onclick=()=>changeRegion(region==='IN'?'US':'IN');
 $('pro-billing-region').onclick=()=>changeRegion(config?.currency==='INR'?'IN':'US');
 document.addEventListener('typingmint:regionchange',e=>changeRegion(e.detail.country));
 function draw(){
  const page=mockCatalogPage(profile,language,expanded,region),{items,total,canExpand}=page;const toggle=$('mock-toggle');toggle.hidden=!canExpand;toggle.setAttribute('aria-expanded',String(expanded&&canExpand));toggle.textContent=expanded?'Show Fewer Mocks ↑':'Show All '+total+' Mocks ↓';say('mock-count',mockCountLabel(page));$('mock-empty').hidden=total>0;
  mocks.replaceChildren(...items.map(m=>{
   const row=node('article'),info=node('h3',m.name),meta=node('div'),actions=node('div');row.className='mint-mock-card';row.dataset.profile=m.profile;row.dataset.language=m.language;row.dataset.mode=m.mode||m.language;meta.className='mint-mock-meta';actions.className='mint-mock-actions';
   const tags=[mockModeLabel(m,region),...(region==='US'?['English']:[]),m.seconds/60+'m',...(state!=='paid'&&freePreviewMock(m.id)?['Free preview']:[])];
   for(const [i,text] of tags.entries()){const tag=node('span',text);tag.className='mint-tag'+(i===0?' mint-sky':'');meta.append(tag);}
   if(state==='paid'){
    const start=button('Start mock →',async()=>{if(busy||runActive)return;busy=true;try{const d=await api('exam/start',{mockId:m.id});attempt=d.id;runActive=true;run({...d,region:m.id.startsWith('us-mock-')?'US':'IN'});draw();$('pro-run').scrollIntoView({block:'start'});statusBadge('Timer is running. Submit the full attempt.','live');}catch(e){statusBadge(e.message);}finally{busy=false;}});start.classList.add('primary');start.disabled=runActive;actions.append(start);
   }else if(freePreviewMock(m.id)){
    const preview=node('a','Start Preview →');preview.className='btn';preview.href=mockPreviewHref(m);actions.append(preview);
   }else{
    const locked=node('a',waitlist()?'Join Early Access →':checkout().available?'🔒 Unlock '+examPackPrice(region).label+' →':'🔒 Pro mock');
    locked.className='btn mint-unlock';locked.href=waitlist()?'#exam-access':'#pro-panel';
    if(waitlist())locked.onclick=openAccess;
    actions.append(locked);
   }
   row.append(info,meta,actions);return row;
  }));
 }
 function filters(id,update){const el=$(id);el.addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b||!el.contains(b))return;for(const x of el.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));update(b.dataset.filter);expanded=false;draw();});}
 $('mock-toggle').onclick=()=>{expanded=!expanded;draw();if(!expanded)$('mock-toggle').focus({preventScroll:true});};
 filters('mock-profiles',x=>profile=x);filters('mock-languages',x=>language=x);changeRegion(selectedCountry());
 function drawHistory(){
  const allowed=new Set(catalogForRegion(region).map(m=>m.id)),history=attempts.filter(a=>a.result&&allowed.has(a.mock_id));$('pro-history-wrap').hidden=state!=='paid';document.getElementById('pro-trend')?.remove();
  if(state!=='paid')return;
  const chart=node('div');chart.id='pro-trend';chart.append(node('h3','Historical WPM trend'));const bars=node('div');bars.className='growth-speed-chart';const max=Math.max(1,...history.map(a=>a.result.wpm));
  for(const a of history.slice().reverse()){const bar=node('span');bar.style.height=Math.max(2,a.result.wpm/max*100)+'%';bar.title=new Date(a.started_at).toLocaleDateString()+' · '+a.result.wpm+' WPM';bars.append(bar)}
  chart.append(history.length?bars:node('p','Complete a mock in this region to start your trend.'));$('pro-history').before(chart);
  const wrap=node('div');wrap.className='biz-table-scroll';const table=node('table');table.className='biz-table';const head=node('thead'),header=node('tr');for(const name of ['Mock','Language','Duration','Net WPM','Accuracy','Errors','Practice benchmark','Completed','Report'])header.append(node('th',name));head.append(header);const tbody=node('tbody');for(const a of history){const row=node('tr'),m=allMockCatalog.find(m=>m.id===a.mock_id),name=m?.name||a.mock_id;for(const value of [name,lang(m?.language||'en'),(a.result.seconds/60)+'m',a.result.wpm,a.result.accuracy+'%',a.result.errors,a.result.passed===undefined?'Not recorded':a.result.passed?'Pass':'Below target',new Date(a.result.completedAt||a.started_at).toLocaleDateString()])row.append(node('td',String(value)));const report=node('td');if(a.result.report)report.append(button('PDF',async()=>{try{await downloadExamReport(a.result.report,a.result,name)}catch{statusBadge('Unable to generate PDF report.')}}));row.append(report);tbody.append(row);}table.append(head,tbody);wrap.append(table);$('pro-history').replaceChildren(history.length?wrap:node('p','No saved attempts yet.'));
 }

 async function refresh(){
  if(!activeAccount()||config?.examService===false)return;
  try{const s=await api('exam/status');order=s;state=s.state;attempts=s.attempts||[];syncCheckout();draw();drawHistory();return s;}
  catch{state='unknown';syncCheckout();draw();drawHistory();}
 }
 async function configure(){
  try{config=await api('config');}catch{config=null;}
  configLoaded=true;
  const m=config?.manual,qrBox=$('pro-manual-qr'),upi=$('pro-manual-upi'),link=$('pro-manual-link');
  qrBox.replaceChildren();qrBox.hidden=true;upi.hidden=true;link.hidden=true;$('pro-manual-vpa').hidden=true;
  upi.removeAttribute('href');link.removeAttribute('href');
  if(m){
   say('pro-manual-copy',m.test?'TEST MODE — do not transfer real money. Enter a simulated UTR/reference for operator review.':'Pay ₹99 only to the configured merchant, then submit your UTR/reference.');
   if(m.upi&&!m.test){
    upi.href='upi://pay?'+new URLSearchParams({pa:m.upi,pn:'TypingMint',am:'99',cu:'INR'});upi.hidden=false;say('pro-manual-vpa','Merchant UPI ID: '+m.upi);$('pro-manual-vpa').hidden=false;
    try{const {default:qr}=await import('./qrcode-vendor.mjs');const code=qr(0,'M');code.addData(upi.href);code.make();const img=new Image();img.src=code.createDataURL(5,20);img.alt='Scan to pay ₹99 to the configured TypingMint merchant';qrBox.append(img);qrBox.hidden=false;}catch{/* The UPI payment link is still available. */}
   }
   if(m.link&&!m.test){link.href=m.link;link.hidden=false;}
  }
  syncCheckout();draw();
 }
 $('pro-terms').onchange=syncBuy;$('pro-authorized').onchange=syncBuy;$('pro-manual-reference').oninput=syncBuy;
 $('pro-refresh').onclick=async()=>{if(purchaseBusy||refreshing)return;refreshing=true;$('pro-refresh').disabled=true;try{await configure();await refresh();}finally{refreshing=false;$('pro-refresh').disabled=false;}};
 $('pro-buy').onclick=async()=>{
  const c=checkout();if(!c.canPay||$('pro-buy').disabled||purchaseBusy||refreshing)return;
  const terms=$('pro-terms').checked,purchaseAuthorized=$('pro-authorized').checked;
  purchaseBusy=true;syncCheckout();
  const release=warning=>{purchaseBusy=false;syncCheckout();if(warning)statusBadge(warning);};
  let modalOpen=false,failure='';
  try{
   if(c.manual){
    await api('exam/manual',{reference:$('pro-manual-reference').value,terms,purchaseAuthorized});
    state='ordered';order={manualPending:true,provider:'manual'};$('pro-manual-reference').value='';syncCheckout();
    await refresh();return;
   }
   const d=await api('exam/order',{expectedCurrency:c.quote.currency,terms,purchaseAuthorized});
   if(d.state==='ordered'){state='ordered';order={provider:config.examProvider,currency:c.quote.currency};}
   if(d.checkoutUrl){modalOpen=true;location.assign(d.checkoutUrl);return;}
   if(d.orderId&&d.keyId){
    if(d.amount!==c.quote.amount||d.currency!==c.quote.currency)throw Error('Checkout amount or currency differs. Contact support before paying.');
    if(!globalThis.Razorpay)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=resolve;script.onerror=()=>reject(Error('Secure checkout could not load. Please retry.'));document.head.append(script)});
    let handled=false;
    const widget=new globalThis.Razorpay({key:d.keyId,amount:d.amount,currency:d.currency,order_id:d.orderId,name:'TypingMint',description:'Exam Pro Mock Pack',prefill:{email:activeAccount()?.email},handler:async r=>{
     handled=true;let warning='';
     try{await api('exam/reconcile',{orderId:r.razorpay_order_id,paymentId:r.razorpay_payment_id,signature:r.razorpay_signature});await refresh();}
     catch{await refresh();if(state!=='paid')warning='Payment confirmation pending. Refresh before paying again.';}
     finally{release(warning);}
    },modal:{ondismiss:async()=>{if(!handled){await refresh();release();}}}});
    widget.open();modalOpen=true;
   }else await refresh();
  }catch(e){await refresh();failure=e.message;}
  finally{if(!modalOpen)release(failure);}
 };
 await configure();
 if(!activeAccount())return;
 const args=new URLSearchParams(location.search),ref=args.get('payment_id');
 if(ref){history.replaceState(null,'',location.pathname+location.hash);try{await api('exam/reconcile',{paymentId:ref})}catch{statusBadge('Payment confirmation pending. Refresh before paying again.');}}
 await refresh();
 if(state==='paid'&&location.hash==='#pro-history-wrap')$('pro-history-wrap').scrollIntoView({block:'start'});
}
export function renderBusinessSales(commerce,root=document){
 const link=root.getElementById('business-sales-whatsapp');
 if(!link)return;
 const response=root.getElementById('business-sales-response'),support=root.getElementById('business-pro-support');
 const {whatsapp}=businessUpgrade(null,commerce);
 link.hidden=!whatsapp;
 if(whatsapp)link.href=whatsapp;else link.removeAttribute('href');
 if(response)response.hidden=!whatsapp;
 if(support)support.textContent=whatsapp?'Priority WhatsApp support & onboarding':'Priority support & onboarding';
}
async function businessLanding(){
 const link=$('report-preview-link'),preview=$('report-preview');
 if(link&&preview?.showModal){
  link.onclick=event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   const frame=preview.querySelector('iframe');
   if(!frame.hasAttribute('src'))frame.src=link.href;
   preview.showModal();
  };
  preview.onclick=event=>{
   if(event.target!==preview)return;
   const box=preview.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)preview.close();
  };
 }
 // The sales CTA is available to visitors without a practice account, but only with a configured number.
 const configTask=$('business-sales-whatsapp')?api('config').then(config=>renderBusinessSales(config.businessCommerce)).catch(()=>renderBusinessSales(null)):Promise.resolve();
 if(!activeAccount())return configTask;
 try{
  const {plan}=await api('business/plan');
  $('biz-upgrade').hidden=plan==='pro';
  $('biz-plans').classList.add('mint-grid-two');
  $('biz-plans').hidden=plan==='pro';
  $('biz-pro-active').hidden=plan!=='pro';
  if(plan==='pro'){
   $('business-access-title').textContent='Contact Sales';
   $('business-access-helper').textContent='Tell us how we can help your organization.';
  }
 }catch{}
 await configTask;
}
async function business(){const {initBusinessDashboard}=await import('./business-dashboard-ui.mjs');await initBusinessDashboard(api,activeAccount);}
function certificateCTA(link,country){
 const price=priceFor(country);
 link.textContent='Get TypingMint Certificate — '+price.label.replace(/ [A-Z]{3}$/,'')+' →';
}
function inviteTitle(title){
 return title.trim().replace(/\s*[—–-]?\s*\bassessment$/i,'').replace(/[a-z]+/gi,w=>
  /^(ssc|chsl|cgl|dest|rrb|ntpc|cpct|mp|usps|it|hr|us)$/i.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1).toLowerCase())||title;
}
function displayInviteResult(response,org,prompt,typed,language){
 $('invite-test').hidden=true;
 $('invite-notice').hidden=true;
 message('✓ Result submitted to '+org);
 status().className='submitted';
 for(const key of ['wpm','accuracy','errors','correct'])say('invite-'+key,response.result[key]+(key==='accuracy'?'%':''));
 for(const [id,value] of [['invite-original',prompt],['invite-typed',typed]]){
  const p=$(id);p.textContent=value;p.lang=language;p.dir='auto';
 }
 const brand=response.branding;
 if(brand){
  const panel=$('invite-brand');
  const sheet=node('article');sheet.className='tm-sheet';
  if(brand.logo){const img=new Image();img.src=brand.logo;img.alt='Organization logo';sheet.append(img);}
  sheet.append(node('strong',brand.name),node('h3','Typing Practice Certificate'),node('small','Presented to'),node('h2',brand.candidate||'Participant'));
  const scores=node('div');
  for(const [label,value] of [['Net WPM',response.result.wpm],['Accuracy',response.result.accuracy+'%'],['Errors',response.result.errors]]){
   const metric=node('div');metric.append(node('strong',value),node('small',label));scores.append(metric);
  }
  sheet.append(scores,node('p','Practice participation record · Unproctored · No identity verification'),node('small','Powered by TypingMint'));
  const print=button('Print practice certificate',async()=>{
   const w=window.open('','_blank');
   if(!w){print.textContent='Allow pop-ups to print, then retry';return;}
   w.document.title='Typing Practice Certificate';
   const style=w.document.createElement('link');style.rel='stylesheet';style.href=new URL('/site-design.css',location.origin).href;
   const ready=new Promise(resolve=>{style.onload=style.onerror=resolve;});
   w.document.head.append(style);w.document.body.className='tm-print';
   w.document.body.append(sheet.cloneNode(true));
   await ready;await Promise.allSettled([...w.document.images].map(i=>i.decode()));
   if(!w.closed)w.print();
  });
  panel.replaceChildren(sheet,print);
 }
 const price=country=>certificateCTA($('invite-cert'),country);
 price($('site-country')?.dataset.country);
 document.addEventListener('typingmint:regionchange',e=>price(e.detail.country));
 $('invite-result').hidden=false;
}
function inlineAssessment(data,token,org){
 const input=$('invite-input'),passage=$('invite-passage'),retry=$('invite-retry');
 const submitButton=$('invite-submit');
 const target=graphemes(normalize(data.prompt));
 let deadline=data.deadline?performance.now()+data.deadline-data.serverNow:0;
 let typed='',starting=false,finished=false,composing=false,timer;
 const post=(path,body)=>api('business/candidate/'+path,{token,...body},false);
 input.lang=passage.lang=data.language;
 input.dir=passage.dir=data.language==='ur'?'rtl':'ltr';
 $('invite-test').hidden=false;
 $('invite-editor').onclick=()=>input.focus();
 function draw(){
  const keys=graphemes(typed),fragment=document.createDocumentFragment();
  let correct=0;
  for(let i=0;i<keys.length;i++)if(keys[i]===target[i])correct++;
  for(let i=0;i<target.length;i++){
   const el=node('span',target[i]);
   el.className=i===keys.length?'current':i<keys.length?(keys[i]===target[i]?'hit':'miss'):'';
   fragment.append(el);
  }
  passage.replaceChildren(fragment);
  const caret=passage.querySelector('.current');
  if(caret){const a=passage.getBoundingClientRect(),b=caret.getBoundingClientRect();if(b.bottom>a.bottom-12)passage.scrollTop+=b.bottom-a.bottom+12;else if(b.top<a.top)passage.scrollTop+=b.top-a.top;}
  const elapsed=deadline?Math.max(1,data.seconds-(deadline-performance.now())/1000):1;
  say('invite-live-wpm',Math.round(correct*12/elapsed)+' WPM');
  say('invite-live-accuracy',keys.length?Math.round(correct*100/keys.length)+'% Accuracy':'— Accuracy');
  submitButton.hidden=!keys.length||finished;submitButton.disabled=!deadline||starting||finished;
 }
 async function submit(){
  retry.hidden=true;message('Submitting result…');
  try{
   const response=await post('finish',{typed,assisted:false});
   displayInviteResult(response,org,data.prompt,typed,data.language);
  }catch(e){message(e.message);retry.hidden=false;}
 }
 function tick(){
  const left=deadline?Math.max(0,Math.ceil((deadline-performance.now())/1000)):data.seconds;
  say('invite-time',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));
  if(!left&&!finished){
   finished=true;clearInterval(timer);input.disabled=true;submitButton.hidden=true;void submit();
  }
 }
 function block(e){e.preventDefault();message('Please type the passage manually.');}
 for(const event of ['paste','drop','dragover'])$('invite-editor').addEventListener(event,block,true);
 input.onbeforeinput=e=>{if(/paste|drop/i.test(e.inputType))block(e);};
 input.oncompositionstart=()=>composing=true;
 input.oncompositionend=()=>{composing=false;input.dispatchEvent(new Event('input'));};
 input.oninput=async e=>{
  if(finished||composing)return;
  if(/paste|drop/i.test(e.inputType)){input.value=typed;return;}
  if(deadline&&performance.now()>=deadline){tick();return;}
  typed=normalize(input.value).slice(0,data.prompt.length);
  if(input.value!==typed)input.value=typed;
  draw();
  if(!deadline&&!starting&&typed){
   starting=true;message('');
   try{
    const session=await post('start',{consent:true});
    deadline=performance.now()+session.deadline-session.serverNow;
    tick();draw();
   }catch(error){input.value=typed='';draw();message(error.message);}
   finally{starting=false;draw();}
  }
 };
 input.onkeydown=e=>{if(!composing&&['ArrowLeft','ArrowRight','Home','End','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();};
 submitButton.onclick=()=>{if(finished||starting||!deadline||!typed)return;if(!window.confirm('Submit your assessment now? Your score uses the full allocated duration.'))return;finished=true;clearInterval(timer);input.disabled=true;submitButton.hidden=true;void submit();};
 retry.onclick=submit;
 timer=setInterval(tick,200);
 draw();tick();input.focus();
}
async function candidate(){
 const id=/^\/invite\/([a-f0-9]+)\/?$/.exec(location.pathname)?.[1];
 const batchId=id?.length===32?id:null;
 let token=id?.length===64?id:/^#invite=([a-f0-9]{64})$/.exec(location.hash)?.[1];
 if(!batchId&&!token){message('Open the link from your invitation to start.');return;}
 const d=batchId?await api('business/public/info',{batchId},false):await api('business/candidate/info',{token},false);
 const orgName=d.organization.trim().replace(/\p{L}+/gu,w=>/^(IT|HR|BPO|SSC|RRB|US|UK|AI)$/i.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1).toLowerCase());
 say('invite-org','INVITED BY '+orgName.toUpperCase());$('invite-org').hidden=false;
 say('candidate-title',inviteTitle(d.title)+' — Assessment');
 say('candidate-info','One timed '+d.seconds/60+'-minute '+lang(d.language)+' assessment. Results are sent directly to '+orgName+'.');
 if(d.completed){message('✓ Result submitted to '+orgName);status().className='submitted';$('invite-notice').hidden=true;return;}
 const form=$('candidate-form'),start=form.querySelector('button');
 const identity=$('invite-name'),needsIdentity=!!batchId||(!d.started&&!d.identityCaptured);
 $('invite-name-field').hidden=!needsIdentity;identity.required=needsIdentity;identity.disabled=!needsIdentity;
 form.hidden=false;
 message(d.started?'Your timer is running. Resume before it expires.':'Your timer starts when you type the first character.');
 if(d.started)start.textContent='Resume assessment →';
 form.onsubmit=async e=>{
  e.preventDefault();if(start.disabled)return;
  const name=identity.value.trim();
  if(identity.required&&!name){message('Enter your student name or roll number before starting.');identity.focus();return;}
  start.disabled=true;
  try{
   if(!token){
    const joined=await api('business/public/join',{batchId,name,consent:true},false);
    const path=new URL(joined.link).pathname;
    token=/^\/invite\/([a-f0-9]{64})$/.exec(path)?.[1];
    if(!token)throw Error('Invalid invitation. Contact your organizer.');
    history.replaceState(null,'',path);$('invite-name-field').hidden=true;identity.required=false;identity.disabled=true;
   }
   const data=await api('business/candidate/prepare',{token,name,consent:true},false);
   if(data.deadline&&data.deadline<=data.serverNow)throw Error('Assessment expired. Ask your organizer for a new link.');
   message('');form.hidden=true;inlineAssessment(data,token,orgName);
  }catch(error){message(error.message);start.disabled=false;}
 };
}
export function updateInstitutePrice(country,root=document){
 const {label,region}=institutePrice(country);
 for(const el of root.querySelectorAll('[data-institute-price]'))el.textContent=label;
 const field=root.getElementById('business-region');
 if(field)field.value=field.defaultValue=region;
 const contact=root.getElementById('business-contact-label');if(contact)contact.textContent=region==='IN'?'WhatsApp (optional)':'Phone / Messaging (optional)';
}
export async function initMonetize(mode){
 if(mode==='business-landing'||mode==='business-portal'){
  updateInstitutePrice($('site-country')?.dataset.country);
  document.addEventListener('typingmint:regionchange',event=>updateInstitutePrice(event.detail.country));
 }
 if(mode==='business-landing')return businessLanding().catch(()=>{});try{if(mode==='exam-pro')await exam();else if(mode==='business-portal')await business();else if(mode==='candidate-assessment')await candidate();}catch(e){message(mode==='exam-pro'?'Coming Soon • Free Practice Live Now':mode==='business-portal'?'Pilot early access — request access on the Business page.':e.message);}}
