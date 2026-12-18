import {downloadExamReport} from './exam-report.mjs';
import {examPackPrice} from './pricing.mjs';
import {activeAccount} from './account-client.mjs';
import {allMockCatalog,mockCatalogPage,mockPreviewHref,mockModeLabel,EXAM_PACK_REGIONS,examPackRegion,catalogForRegion} from './monetize-core.mjs';
import {graphemes,normalize} from './engine.mjs';
import {practiceInput} from './assisted.mjs';
const $=id=>document.getElementById(id),status=()=> $('monetize-status'),message=s=>{status().textContent=s;};
const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const say=(id,v)=>{$(id).textContent=v;};
async function api(path,data={},auth=true){
 const r=await fetch('/api/growth/'+path,{method:path==='config'?'GET':'POST',cache:'no-store',credentials:'same-origin',...(path==='config'?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,...(auth?{accountId:activeAccount()?.id}:{} )})})});
 let j;try{j=await r.json()}catch{throw Error('Service unavailable. Free practice remains available.')}if(!r.ok)throw Error(j.error||'Request failed.');return j;
}
function button(label,fn){const b=node('button',label);b.type='button';b.className='btn';b.onclick=fn;return b;}
function option(value,text){const el=node('option',text);el.value=value;return el;}
function lang(code){try{return new Intl.DisplayNames(['en'],{type:'language'}).of(code)||code}catch{return code}}
function scoreLabel(s){return s.wpm+' WPM · '+s.accuracy+'% accuracy · '+s.errors+' errors · '+s.correct+' correct characters';}
function makeRunner(onFinish){
 const wrap=$('pro-run'),input=$('pro-input'),prompt=$('pro-prompt'),assist=practiceInput(input),submit=$('pro-submit');let timer,deadline=0,total=0,text='',last='',target=[],done=false,sending=false,composing=false,strict=false;const strictToggle=$('pro-strict');
 function draw(){const typed=graphemes(normalize(input.value));const start=Math.max(0,typed.length-50),end=Math.min(target.length,typed.length+220),frag=document.createDocumentFragment();let correct=0;for(let i=0;i<typed.length;i++)if(typed[i]===target[i])correct++;
 for(let i=start;i<end;i++){const el=node('span',target[i]);el.className=i<typed.length?(strict&&!done?'':typed[i]===target[i]?'correct':'wrong'):i===typed.length?'cursor':'';frag.append(el)}prompt.replaceChildren(frag);const caret=prompt.querySelector('.cursor');if(caret){const a=prompt.getBoundingClientRect(),b=caret.getBoundingClientRect();if(b.bottom>a.bottom-8)prompt.scrollTop+=b.bottom-a.bottom+8;}const elapsed=Math.max(1,total-Math.max(0,(deadline-performance.now())/1000));say('pro-live',strict&&!done?typed.length+' / 2,000 Keys':assist.assisted?'Assisted attempt':Math.round(correct*12/elapsed)+' WPM · '+(typed.length?Math.round(correct/typed.length*100):100)+'% accuracy');}
 async function finish(){if(sending)return;sending=true;submit.disabled=true;try{const result=await onFinish({typed:last,assisted:assist.assisted});say('pro-run-status',scoreLabel(result));submit.hidden=true;}catch(e){say('pro-run-status',e.message);submit.disabled=false;}finally{sending=false;}}
 function tick(){let left=Math.max(0,Math.ceil((deadline-performance.now())/1000));say('pro-time',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));if(left===0&&!done){done=true;if(strictToggle)strictToggle.disabled=false;clearInterval(timer);input.value=last;draw();input.disabled=true;submit.hidden=false;void finish();}}
 input.oninput=()=>{if(done||composing)return;if(performance.now()>=deadline){input.value=last;tick();return;}input.value=normalize(input.value).slice(0,text.length+100);if(strict){if(!input.value.startsWith(last))input.value=last;input.value=graphemes(input.value).slice(0,2000).join('');}last=input.value;draw();};
 input.addEventListener('beforeinput',e=>{if(strict&&!done&&!composing&&e.inputType.startsWith('delete')&&e.cancelable)e.preventDefault()});input.addEventListener('keydown',e=>{if(strict&&!done&&!composing&&['Backspace','Delete'].includes(e.key))e.preventDefault()});input.addEventListener('compositionstart',()=>composing=true);input.addEventListener('compositionend',()=>{composing=false;input.dispatchEvent(new Event('input'));});submit.onclick=finish;document.addEventListener('visibilitychange',()=>{if(!wrap.hidden&&!done)tick()});window.addEventListener('pagehide',()=>clearInterval(timer));
 return data=>{clearInterval(timer);deadline=performance.now()+Math.max(0,data.deadline-data.serverNow);total=data.seconds;strict=!!strictToggle?.checked;if(strictToggle)strictToggle.disabled=true;text=data.prompt;target=graphemes(normalize(text));if(strict)target=target.slice(0,2000);last='';done=false;composing=false;assist.reset();input.value='';input.disabled=false;input.lang=data.language;prompt.lang=data.language;prompt.dir=data.language==='ur'?'rtl':'ltr';input.dir=prompt.dir;prompt.scrollTop=0;wrap.hidden=false;submit.hidden=true;say('pro-run-status','');draw();tick();timer=setInterval(tick,100);input.focus();};
}
async function exam(){
 const mocks=$('pro-mocks');let attempt='',state='unpaid',busy=false,available=false,profile='all',language='all',expanded=false,config,region='US',attempts=[];
 const run=makeRunner(async payload=>{const data=await api('exam/finish',{id:attempt,...payload});await refresh();return data.result;});
 const statusBadge=(text,kind='soon')=>{message(text);status().className='mint-status mint-status-'+kind;};
 const comingSoon=()=>statusBadge('Coming Soon • Free Practice Live Now');
 const selectedCountry=()=>document.getElementById('site-country')?.dataset.country;
 function fillFilters(id,items,label){
  const group=$(id);group.setAttribute('aria-label',label);group.replaceChildren(...items.map(([key,name])=>{const b=node('button',name);b.type='button';b.className='mint-filter';b.dataset.filter=key;b.setAttribute('aria-pressed',String(key==='all'));return b;}));
 }
 function syncCheckout(){
  const quote=examPackPrice(region);
  available=!!config?.examPack&&config.currency===quote.currency;
  const paid=state==='paid',canOrder=available&&['unpaid','ordered'].includes(state);
  $('pro-unavailable').hidden=paid||canOrder||['ordering','revoked'].includes(state);
  $('growth-login').hidden=!canOrder||!!activeAccount();
  $('pro-order').hidden=!canOrder||!activeAccount();
  say('pro-login-link','Unlock All 25 Mocks — '+quote.label);
  say('pro-buy',state==='ordered'?'Resume checkout':'Unlock All 25 Mocks — '+quote.label);
  if(!config?.examPack&&!paid&&state==='unpaid')comingSoon();
  else if(!available&&!paid&&state==='unpaid')statusBadge('Regional checkout differs from this preview • Free Practice Live Now');
  else statusBadge((config?.mode==='test'?'TEST MODE · ':'')+(paid?'✓ Your mock pack is unlocked.':state==='ordered'?'Payment pending — complete or resume checkout.':state==='ordering'?'Checkout is being reconciled. Contact support if it remains pending.':state==='revoked'?'Pack access was revoked. Contact support for questions.':activeAccount()?'✓ Checkout ready — unlock your 25 mocks.':'✓ Checkout available — sign in to unlock.'),paid||canOrder?'live':'soon');
 }
 function changeRegion(country){
  region=examPackRegion(country);const pack=EXAM_PACK_REGIONS[region],other=EXAM_PACK_REGIONS[region==='IN'?'US':'IN'];
  profile=language='all';expanded=false;
  say('exam-pro-subtitle',pack.subtitle);say('exam-price',examPackPrice(region).label);say('exam-pack-duration',pack.duration);say('pro-strict-label',pack.strictLabel);say('mock-region-label','Viewing: '+pack.label);say('mock-region-switch','Switch to '+other.label);
  $('exam-pro-free-link').href='/exam-typing-practice/?country='+region;
  fillFilters('mock-profiles',pack.profiles,'Exam filter');fillFilters('mock-languages',pack.modes,region==='IN'?'Language filter':'Practice mode filter');
  syncCheckout();draw();drawHistory();
 }
 $('mock-region-switch').onclick=()=>changeRegion(region==='IN'?'US':'IN');
 document.addEventListener('typingmint:regionchange',e=>changeRegion(e.detail.country));
 function draw(){
  const {items,total,canExpand}=mockCatalogPage(profile,language,expanded,region);const toggle=$('mock-toggle');toggle.hidden=!canExpand;toggle.setAttribute('aria-expanded',String(expanded&&canExpand));toggle.textContent=expanded?'Show Fewer Mocks ↑':'View All '+total+' Mocks ↓';say('mock-count',items.length<total?'Showing '+items.length+' of '+total+' mocks':total+' '+(total===1?'mock':'mocks'));$('mock-empty').hidden=total>0;
  mocks.replaceChildren(...items.map(m=>{
   const row=node('article'),info=node('h3',m.name),meta=node('div'),actions=node('div');row.className='mint-mock-card';row.dataset.profile=m.profile;row.dataset.language=m.language;row.dataset.mode=m.mode||m.language;meta.className='mint-mock-meta';actions.className='mint-mock-actions';
   const l=node('span',mockModeLabel(m,region)),duration=node('span',m.seconds/60+'m');l.className='mint-tag mint-sky';duration.className='mint-tag';meta.append(l,duration);
   const preview=node('a','Start Preview →');preview.className='btn';preview.href=mockPreviewHref(m);
   if(state==='paid'){const start=button('Start mock →',async()=>{if(busy)return;busy=true;try{const d=await api('exam/start',{mockId:m.id});attempt=d.id;run(d);$('pro-run').scrollIntoView({block:'start'});statusBadge('Timer is running. Submit the full attempt.','live');}catch(e){statusBadge(e.message);}finally{busy=false;}});start.classList.add('primary');actions.append(start);}
   else {actions.append(preview);if(available&&['unpaid','ordered'].includes(state)&&(!activeAccount()||!$('pro-order').hidden)){const unlock=button('🔒 Unlock',()=>{const target=activeAccount()?$('pro-order'):$('growth-login');target.scrollIntoView({block:'center'});target.querySelector('button,a,input')?.focus();});unlock.classList.add('mint-unlock');actions.append(unlock);}}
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
  $('pro-history').replaceChildren(...history.map(a=>{const row=node('div'),name=allMockCatalog.find(m=>m.id===a.mock_id)?.name||a.mock_id;row.append(node('strong',name),node('span',scoreLabel(a.result)));if(a.result.report)row.append(button('Download PDF report',async()=>{try{await downloadExamReport(a.result.report,a.result,name)}catch{statusBadge('Unable to generate PDF report.')}}));return row;}));
 }
 async function refresh(){
  try{const s=await api('exam/status');state=s.state;attempts=s.attempts||[];$('pro-refresh').hidden=false;syncCheckout();draw();drawHistory();return s;}
  catch{statusBadge('Checkout could not be confirmed. Refresh to retry or use free practice.');$('pro-refresh').hidden=false;}
 }
 try{config=await api('config');}catch{comingSoon();return;}
 syncCheckout();draw();
 if(!config.examPack&&!(config.examService&&activeAccount()))return;
 if(!activeAccount())return;
 const sync=()=>{$('pro-buy').disabled=!$('pro-terms').checked||!$('pro-authorized').checked};$('pro-terms').onchange=sync;$('pro-authorized').onchange=sync;sync();
 $('pro-refresh').onclick=refresh;$('pro-buy').onclick=async()=>{if(!available)return;const b=$('pro-buy');b.disabled=true;try{const d=await api('exam/order',{expectedCurrency:examPackPrice(region).currency,terms:$('pro-terms').checked,purchaseAuthorized:$('pro-authorized').checked});if(d.checkoutUrl)location.assign(d.checkoutUrl);else if(d.orderId&&d.keyId){if(!globalThis.Razorpay)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=resolve;script.onerror=reject;document.head.append(script)});new globalThis.Razorpay({key:d.keyId,amount:d.amount,currency:d.currency,order_id:d.orderId,name:'TypingMint',description:'Exam Pro Pass',handler:async r=>{try{await api('exam/reconcile',{orderId:r.razorpay_order_id,paymentId:r.razorpay_payment_id,signature:r.razorpay_signature});await refresh();}catch(e){statusBadge('Payment confirmation pending. Refresh before paying again.');}},modal:{ondismiss:()=>{sync();void refresh()}}}).open();}else await refresh();}catch(e){statusBadge(e.message);sync();}};
 const args=new URLSearchParams(location.search),ref=args.get('payment_id');if(ref){history.replaceState(null,'',location.pathname);try{await api('exam/reconcile',{paymentId:ref})}catch{statusBadge('Payment confirmation pending. Refresh before paying again.');}}
 await refresh();
}
async function business(){const {initBusinessDashboard}=await import('./business-dashboard-ui.mjs');await initBusinessDashboard(api,activeAccount);}
async function candidate(){
 const batchId=/^\/invite\/([a-f0-9]{32})\/?$/.exec(location.pathname)?.[1];
 if(batchId){const d=await api('business/public/info',{batchId},false);say('candidate-title',d.title);say('candidate-info',d.organization+' · '+lang(d.language)+' · '+d.seconds/60+' minutes');message('Enter your name to join. Your name and score will be shared with the inviting organization. No account needed.');const form=$('candidate-form'),label=node('label','Your name'),input=node('input');input.className='field';input.required=true;input.maxLength=60;label.append(input);form.prepend(label);form.hidden=false;form.onsubmit=async e=>{e.preventDefault();try{const result=await api('business/public/join',{batchId,name:input.value,consent:$('candidate-consent').checked},false);location.assign(result.link)}catch(e){message(e.message)}};return;}
 const token=/^#invite=([a-f0-9]{64})$/.exec(location.hash)?.[1];if(!token){message('Open your individual invitation link.');return;}
 const d=await api('business/candidate/info',{token},false);say('candidate-title',d.title);say('candidate-info',d.organization+' · '+lang(d.language)+' · '+d.seconds/60+' minute assessment');message(d.completed?'This invitation was completed.':d.started?'Your session has already started. Resume before the timer expires.':'Ready when you are.');if(d.completed)return;
 $('candidate-form').hidden=false;
 const run=makeRunner(async payload=>{const result=await api('business/candidate/finish',{token,...payload},false);message('Result submitted to your inviting organization.');if(result.branding){const panel=node('section');panel.className='panel growth-report';panel.append(node('h2',result.branding.name+' · Practice Certificate'),node('p',result.branding.candidate+' · '+scoreLabel(result.result)),node('p','Practice participation record — not a TypingMint verified credential.'));if(result.branding.logo){const img=node('img');img.src=result.branding.logo;img.alt='Organization logo';img.width=100;panel.prepend(img)}panel.append(button('Print practice certificate',()=>{const w=window.open('','_blank');if(w){w.document.body.append(panel.cloneNode(true));w.print()}}));$('pro-run').after(panel);}return result.result;});
 $('candidate-form').onsubmit=async e=>{e.preventDefault();try{const d=await api('business/candidate/start',{token,consent:$('candidate-consent').checked},false);$('candidate-form').hidden=true;run(d);}catch(e){message(e.message);}};
}
export async function initMonetize(mode){try{if(mode==='exam-pro')await exam();else if(mode==='business-portal')await business();else if(mode==='candidate-assessment')await candidate();}catch(e){message(mode==='exam-pro'?'Coming Soon • Free Practice Live Now':mode==='business-portal'?'Demo preview · Sample data, read-only. Refresh to reconnect.':e.message);}}
