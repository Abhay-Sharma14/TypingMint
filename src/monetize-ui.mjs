import {examPackPrice} from './pricing.mjs';
import {activeAccount} from './account-client.mjs';
import {mockCatalog,businessLanguages,csvCell,mockCatalogPage,mockPreviewHref} from './monetize-core.mjs';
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
 const wrap=$('pro-run'),input=$('pro-input'),prompt=$('pro-prompt'),assist=practiceInput(input),submit=$('pro-submit');let timer,deadline=0,total=0,text='',last='',target=[],done=false,sending=false,composing=false;
 function draw(){const typed=graphemes(normalize(input.value));const start=Math.max(0,typed.length-50),end=Math.min(target.length,typed.length+220),frag=document.createDocumentFragment();let correct=0;for(let i=0;i<typed.length;i++)if(typed[i]===target[i])correct++;
 for(let i=start;i<end;i++){const el=node('span',target[i]);el.className=i<typed.length?(typed[i]===target[i]?'correct':'wrong'):i===typed.length?'cursor':'';frag.append(el)}prompt.replaceChildren(frag);const caret=prompt.querySelector('.cursor');if(caret){const a=prompt.getBoundingClientRect(),b=caret.getBoundingClientRect();if(b.bottom>a.bottom-8)prompt.scrollTop+=b.bottom-a.bottom+8;}const elapsed=Math.max(1,total-Math.max(0,(deadline-performance.now())/1000));say('pro-live',assist.assisted?'Assisted attempt':Math.round(correct*12/elapsed)+' WPM · '+(typed.length?Math.round(correct/typed.length*100):100)+'% accuracy');}
 async function finish(){if(sending)return;sending=true;submit.disabled=true;try{const result=await onFinish({typed:last,assisted:assist.assisted});say('pro-run-status',scoreLabel(result));submit.hidden=true;}catch(e){say('pro-run-status',e.message);submit.disabled=false;}finally{sending=false;}}
 function tick(){let left=Math.max(0,Math.ceil((deadline-performance.now())/1000));say('pro-time',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));if(left===0&&!done){done=true;clearInterval(timer);input.value=last;input.disabled=true;submit.hidden=false;void finish();}}
 input.oninput=()=>{if(done||composing)return;if(performance.now()>=deadline){input.value=last;tick();return;}input.value=normalize(input.value).slice(0,text.length+100);last=input.value;draw();};
 input.addEventListener('compositionstart',()=>composing=true);input.addEventListener('compositionend',()=>{composing=false;input.dispatchEvent(new Event('input'));});submit.onclick=finish;document.addEventListener('visibilitychange',()=>{if(!wrap.hidden&&!done)tick()});window.addEventListener('pagehide',()=>clearInterval(timer));
 return data=>{clearInterval(timer);deadline=performance.now()+Math.max(0,data.deadline-data.serverNow);total=data.seconds;text=data.prompt;target=graphemes(normalize(text));last='';done=false;composing=false;assist.reset();input.value='';input.disabled=false;input.lang=data.language;prompt.lang=data.language;prompt.dir=data.language==='ur'?'rtl':'ltr';input.dir=prompt.dir;prompt.scrollTop=0;wrap.hidden=false;submit.hidden=true;say('pro-run-status','');draw();tick();timer=setInterval(tick,100);input.focus();};
}
async function exam(){
 const mocks=$('pro-mocks');let attempt='',state='unpaid',busy=false,available=false,profile='all',language='all',expanded=false,config;
 const run=makeRunner(async payload=>{const data=await api('exam/finish',{id:attempt,...payload});await refresh();return data.result;});
 const statusBadge=(text,kind='soon')=>{message(text);status().className='mint-status mint-status-'+kind;};
 const comingSoon=()=>statusBadge('🚀 Coming Soon — Free Practice Live Now');
 function price(country){const q=examPackPrice(country);say('exam-price',q.label);say('exam-price-note','One-time fee • Lifetime access');}
 const selectedCountry=()=>document.getElementById('site-country')?.dataset.country;
 if(selectedCountry())price(selectedCountry());
 document.addEventListener('typingmint:regionchange',e=>{if(!config?.countryKnown)price(e.detail.country);});
 function draw(){
  const {items,total,canExpand}=mockCatalogPage(profile,language,expanded);const toggle=$('mock-toggle');toggle.hidden=!canExpand;toggle.setAttribute('aria-expanded',String(expanded&&canExpand));toggle.textContent=expanded?'Show Fewer Mocks ↑':'View All '+total+' Mocks ↓';say('mock-count',items.length<total?'Showing '+items.length+' of '+total+' mocks':total+' '+(total===1?'mock':'mocks'));$('mock-empty').hidden=total>0;
  mocks.replaceChildren(...items.map(m=>{
   const row=node('article'),info=node('h3',m.name),meta=node('div'),actions=node('div');row.className='mint-mock-card';row.dataset.profile=m.profile;row.dataset.language=m.language;meta.className='mint-mock-meta';actions.className='mint-mock-actions';
   const l=node('span',lang(m.language)),duration=node('span',m.seconds/60+'m');l.className='mint-tag mint-sky';duration.className='mint-tag';meta.append(l,duration);
   const preview=node('a','Start Preview →');preview.className='btn';preview.href=mockPreviewHref(m);
   if(state==='paid'){const start=button('Start mock →',async()=>{if(busy)return;busy=true;try{const d=await api('exam/start',{mockId:m.id});attempt=d.id;run(d);$('pro-run').scrollIntoView({block:'start'});statusBadge('Timer is running. Submit the full attempt.','live');}catch(e){statusBadge(e.message);}finally{busy=false;}});start.classList.add('primary');actions.append(start);}
   else {actions.append(preview);if(available&&['unpaid','ordered'].includes(state)&&(!activeAccount()||!$('pro-order').hidden)){const unlock=button('🔒 Unlock',()=>{const target=activeAccount()?$('pro-order'):$('growth-login');target.scrollIntoView({block:'center'});target.querySelector('button,a,input')?.focus();});unlock.classList.add('mint-unlock');actions.append(unlock);}}
   row.append(info,meta,actions);return row;
  }));
 }
 function filters(id,update){const el=$(id);el.addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b||!el.contains(b))return;for(const x of el.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));update(b.dataset.filter);expanded=false;draw();});}
 $('mock-toggle').onclick=()=>{expanded=!expanded;draw();if(!expanded)$('mock-toggle').focus({preventScroll:true});};
 filters('mock-profiles',x=>profile=x);filters('mock-languages',x=>language=x);draw();
 async function refresh(){
  try{const s=await api('exam/status');state=s.state;$('pro-order').hidden=!['unpaid','ordered'].includes(state);draw();$('pro-refresh').hidden=false;$('pro-history-wrap').hidden=state!=='paid';statusBadge((config.mode==='test'?'TEST MODE · ':'')+(state==='paid'?'✓ Your mock pack is unlocked.':state==='ordered'?'Payment pending — complete or resume checkout.':state==='ordering'?'Checkout is being reconciled. Contact support if it remains pending.':state==='revoked'?'Pack access was revoked. Contact support for questions.':'✓ Checkout ready — unlock your 25 mocks.'),['paid','unpaid'].includes(state)?'live':'soon');
   $('pro-history').replaceChildren(...s.attempts.filter(x=>x.result).map(a=>{const row=node('div');row.append(node('strong',mockCatalog.find(m=>m.id===a.mock_id)?.name||a.mock_id),node('span',scoreLabel(a.result)));return row;}));
   $('pro-buy').textContent=state==='ordered'?'Resume checkout':'Buy mock pack';return s;
  }catch{statusBadge('Checkout could not be confirmed. Refresh to retry or use free practice.');$('pro-refresh').hidden=false;}
 }
 try{config=await api('config');}catch{comingSoon();return;}
 available=!!config.examPack;
 if(config.countryKnown&&config.priceLabel){say('exam-price',config.priceLabel);say('exam-price-note','One-time fee • Lifetime access');}
 if(!available){comingSoon();return;}
 draw();
 if(!activeAccount()){$('growth-login').hidden=false;statusBadge((config.mode==='test'?'TEST MODE · ':'')+'✓ Checkout available — sign in to unlock.','live');return;}
 const sync=()=>{$('pro-buy').disabled=!$('pro-terms').checked||!$('pro-authorized').checked};$('pro-terms').onchange=sync;$('pro-authorized').onchange=sync;sync();
 $('pro-refresh').onclick=refresh;$('pro-buy').onclick=async()=>{const b=$('pro-buy');b.disabled=true;try{const d=await api('exam/order',{terms:$('pro-terms').checked,purchaseAuthorized:$('pro-authorized').checked});if(d.checkoutUrl)location.assign(d.checkoutUrl);else await refresh();}catch(e){statusBadge(e.message);sync();}};
 const args=new URLSearchParams(location.search),ref=args.get('payment_id');if(ref){history.replaceState(null,'',location.pathname);try{await api('exam/reconcile',{paymentId:ref})}catch{statusBadge('Payment confirmation pending. Refresh before paying again.');}}
 await refresh();
}
async function business(){
 const config=await api('config');if(!config.business){message('The business pilot is not available yet. Contact TypingMint to join the pilot.');return;}
 if(!activeAccount()){$('growth-login').hidden=false;message('Sign in to create or access your organization.');return;}
 let data={};$('batch-lang').replaceChildren(...businessLanguages.map(l=>option(l,lang(l))));
 async function refresh(){
  data=await api('business/dashboard');$('org-form').hidden=!!data.organization;$('org-dashboard').hidden=!data.organization;message(data.organization?'Your private pilot dashboard':'Create your organization to begin.');if(!data.organization)return;
  say('org-title',data.organization.name);
  const complete=data.invites.filter(i=>i.result),pending=data.invites.length-complete.length;
  $('org-metrics').replaceChildren(...[['Batches',data.batches.length+'/5'],['Invitations',data.invites.length+'/50'],['Completed',complete.length],['Not completed',pending]].map(([l,v])=>{const el=node('div');el.append(node('span',l),node('strong',v));return el;}));
  const old=$('invite-batch').value;$('invite-batch').replaceChildren(...data.batches.map(b=>option(b.id,b.title+' · '+lang(b.language))));if(data.batches.some(b=>b.id===old))$('invite-batch').value=old;$('invite-create').disabled=!data.batches.length;
  $('org-results').replaceChildren(...data.invites.map(i=>{const b=data.batches.find(b=>b.id===i.batch_id),row=node('div'),name=node('strong',i.label+' · '+(b?.title||'Assessment')),qualified=i.result&&i.result.wpm>=b.min_wpm&&i.result.accuracy>=b.min_accuracy;row.append(name,node('span',i.result?scoreLabel(i.result)+' · '+(qualified?'Meets thresholds':'Needs review'):i.expires_at<Date.now()?'Expired / revoked':i.started_at?'Started':'Invited'));if(!i.result&&i.expires_at>Date.now())row.append(button('Revoke',async()=>{try{await api('business/revoke',{inviteId:i.id});await refresh();}catch(e){message(e.message)}}));return row;}));
 }
 function submit(id,fn){$(id).onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{await fn();await refresh();}catch(e){message(e.message)}finally{if(b)b.disabled=false;}};}
 submit('org-form',()=>api('business/create',{name:$('org-name').value,kind:$('org-kind').value,terms:$('org-terms').checked}));
 submit('batch-form',()=>api('business/batch',{title:$('batch-title').value,language:$('batch-lang').value,seconds:Number($('batch-seconds').value),minWpm:Number($('batch-wpm').value),minAccuracy:Number($('batch-accuracy').value)}));
 submit('invite-form',async()=>{const d=await api('business/invite',{batchId:$('invite-batch').value,label:$('invite-label').value});$('invite-link').value=d.link;$('invite-created').hidden=false;});
 $('invite-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('invite-link').value);message('Link copied. Share privately.')}catch{$('invite-link').select();}};
 $('org-refresh').onclick=()=>refresh().catch(e=>message(e.message));
 $('org-export').onclick=()=>{const rows=[['Candidate reference','Assessment','Language','WPM','Accuracy','Errors','Review']];for(const i of data.invites||[]){const b=data.batches.find(b=>b.id===i.batch_id);rows.push([i.label,b?.title,b?.language,i.result?.wpm,i.result?.accuracy,i.result?.errors,i.result?(i.result.wpm>=b.min_wpm&&i.result.accuracy>=b.min_accuracy?'Meets thresholds':'Needs review'):'Not completed']);}const blob=new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='TypingMint-assessment-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 $('org-delete').onclick=async()=>{if(!confirm('Delete this organization, batches and all candidate results permanently?'))return;try{await api('business/delete');$('invite-created').hidden=true;$('invite-link').value='';await refresh();}catch(e){message(e.message)}};
 await refresh();
}
async function candidate(){
 const token=/^#invite=([a-f0-9]{64})$/.exec(location.hash)?.[1];if(!token){message('Open your individual invitation link.');return;}
 const d=await api('business/candidate/info',{token},false);say('candidate-title',d.title);say('candidate-info',d.organization+' · '+lang(d.language)+' · '+d.seconds/60+' minute assessment');message(d.completed?'This invitation was completed.':d.started?'Your session has already started. Resume before the timer expires.':'Ready when you are.');if(d.completed)return;
 $('candidate-form').hidden=false;
 const run=makeRunner(async payload=>{const result=await api('business/candidate/finish',{token,...payload},false);message('Result submitted to your inviting organization.');return result.result;});
 $('candidate-form').onsubmit=async e=>{e.preventDefault();try{const d=await api('business/candidate/start',{token,consent:$('candidate-consent').checked},false);$('candidate-form').hidden=true;run(d);}catch(e){message(e.message);}};
}
export async function initMonetize(mode){try{if(mode==='exam-pro')await exam();else if(mode==='business-portal')await business();else if(mode==='candidate-assessment')await candidate();}catch(e){message(mode==='exam-pro'?'🚀 Coming Soon — Free Practice Live Now':e.message);}}
