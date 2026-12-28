import {examPackPrice,certificateDisplayPrice} from './pricing.mjs';
import {localDate} from './advanced.mjs';
import {mountTurnstile} from './turnstile.mjs';
import {viralPrompt,viralToken,parseViral} from './viral-core.mjs';
import {cloudPracticeSummary,readLocalPractice,readPracticeAction,exportLocalPractice,restoreLocalPractice} from './local-practice.mjs';
import {score,normalize} from './engine.mjs';
import {practiceInput} from './assisted.mjs';
import {challengePrompt,decodeChallenge,encodeChallenge,compareChallenge,CHALLENGE_SECONDS} from './challenge-core.mjs';
import {historyEntry,activeAccount,accountAPI,redeemAccount,signOut,flushProgress,fetchProgress,importLocalProgress} from './account-client.mjs';
const $=id=>document.getElementById(id);
const challengeLink=x=>location.origin+'/typing-challenge/#challenge='+encodeChallenge(x);
const show=(el,text)=>{if(el)el.textContent=text;};
function button(text,handler){const el=document.createElement('button');el.type='button';el.className='btn';el.textContent=text;el.onclick=handler;return el;}
async function copy(value,status){try{await navigator.clipboard.writeText(value);show(status,'Link copied! Share on WhatsApp / Telegram');}catch{const input=document.createElement('input');input.className='field';input.readOnly=true;input.value=value;status.replaceChildren(input);input.select();}}
async function share(data,status){try{if(navigator.share){await navigator.share(data);return;}}catch(e){if(e.name==='AbortError')return;}await copy(data.url||data.text,status);}
function languageName(code){try{return new Intl.DisplayNames(['en'],{type:'language'}).of(code)||code;}catch{return code||'English';}}
function resultCard(result){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext('2d');
 const gradient=ctx.createLinearGradient(0,0,1080,1080);gradient.addColorStop(0,'#062e26');gradient.addColorStop(1,'#076648');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1080);
 ctx.textAlign='center';function text(s,y,size,color='#fff',weight=700){ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.fillText(s,540,y,950);}
 text('TypingMint',130,60,'#80f5bd');text('MY TYPING RESULT',255,38,'#c7eadd');text(String(result.wpm),465,190,'#80f5bd');text('WORDS PER MINUTE',530,40);
 ctx.fillStyle='#dff8ea';ctx.fillRect(90,610,900,190);text(result.accuracy+'% accuracy  ·  '+result.seconds+' seconds',690,46,'#064b35');text(languageName(result.language||'en'),755,38,'#064b35',500);
 text('Can you beat my score?',895,47);text('typingmint.com',968,39,'#80f5bd');text('Personal practice • not a verified certificate',1040,25,'#c7eadd',500);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Image export unavailable.')),'image/png'));
}
async function downloadCard(result,status){try{const blob=await resultCard(result),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='TypingMint-scorecard.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);show(status,'Scorecard downloaded.');}catch{show(status,'Could not export scorecard.');}}
async function shareCard(result,status){try{const blob=await resultCard(result),file=new File([blob],'TypingMint-scorecard.png',{type:'image/png'}),data={files:[file],title:'My TypingMint score',text:'I typed '+result.wpm+' WPM with '+result.accuracy+'% accuracy. Try typingmint.com!'};
 if(navigator.canShare?.({files:[file]})){try{await navigator.share(data);return;}catch(e){if(e.name==='AbortError')return;}}
 await copy(data.text,status);await downloadCard(result,status);show(status,'Scorecard downloaded. Upload it to your social app.');
 }catch{show(status,'Could not share scorecard.');}}
export function clearResultShare(){document.getElementById('growth-result-actions')?.remove();}
export function addResultShare(container,result,milestone=false){
 clearResultShare();if(!container||!Number.isInteger(result.wpm)||result.wpm<0||result.seconds<10)return;
 const wrap=document.createElement('div');wrap.id='growth-result-actions';wrap.className='growth-toolbar';const status=document.createElement('p');status.setAttribute('role','status');
 wrap.append(button('Share score',()=>shareCard(result,status)),button('Download scorecard',()=>downloadCard(result,status)));
 const friend=document.createElement('a');friend.className='btn primary';friend.href='/typing-challenge/';friend.textContent='Challenge a Friend →';if(result.challenge){const url='https://typingmint.com/challenge/'+viralToken({...result.challenge,wpm:result.wpm,accuracy:result.accuracy});friend.href=url;friend.onclick=e=>{e.preventDefault();void copy(url,status)};}wrap.append(friend,status);
 if(milestone){
  const offer=document.createElement('aside');offer.className='tm-record';
  const title=document.createElement('strong'),note=document.createElement('p'),link=document.createElement('a');
  title.textContent='Personal best · '+result.wpm+' WPM at '+result.accuracy+'% accuracy';
  const price=certificateDisplayPrice($('site-country')?.dataset.country).replace(/\.00$/,'');
  note.textContent='Want a shareable skill record? Take a separate 10-minute English assessment for free. The optional PDF with QR verification costs '+price+'.';
  link.className='btn primary';link.href='/certificate-assessment/';link.textContent='Start free assessment →';
  offer.append(title,note,link);wrap.append(offer);
 }
 container.append(wrap);
}
function newChallenge(){return {v:1,seed:crypto.getRandomValues(new Uint32Array(1))[0]};}
export function initChallenge(){
 const input=$('challenge-input'),prompt=$('challenge-prompt'),assist=practiceInput(input);let spec=decodeChallenge(location.hash.slice('#challenge='.length))||newChallenge(),target,start=null,timer=null,finished=false,composing=false,final=null,previous='';
 let viral=parseViral(location.pathname.split('/').filter(Boolean).at(-1));if(viral)spec=viral;let seconds=viral?.seconds||CHALLENGE_SECONDS;const status=$('growth-share-status');if(location.pathname.startsWith('/challenge/')&&!viral){show($('challenge-opponent'),'Invalid challenge link. Start a new challenge below.');input.disabled=true;$('challenge-reset').disabled=true;$('challenge-new').onclick=()=>location.assign('/typing-challenge/');return;}
 function render(){const text=normalize(input.value),offset=Math.max(0,text.length-80),fragment=document.createDocumentFragment();for(let i=offset;i<Math.min(target.length,text.length+260);i++){const span=document.createElement('span');span.textContent=target[i];if(i<text.length)span.className=text[i]===target[i]?'correct':'wrong';else if(i===text.length)span.className='cursor';fragment.append(span);}prompt.replaceChildren(fragment);const cursor=prompt.querySelector('.cursor');if(cursor){const a=prompt.getBoundingClientRect(),b=cursor.getBoundingClientRect();if(b.bottom>a.bottom-8)prompt.scrollTop+=b.bottom-a.bottom+8;else if(b.top<a.top+8)prompt.scrollTop+=b.top-a.top-8;}}
 function update(){const elapsed=start===null?0:Math.min(seconds,(performance.now()-start)/1000),result=score(target,normalize(input.value),elapsed);show($('challenge-time'),Math.ceil(seconds-elapsed)+'s');show($('challenge-wpm'),assist.assisted?'—':String(result.wpm));show($('challenge-accuracy'),result.accuracy+'%');return result;}
 function reset(){input.lang=viral?.lang||'en';prompt.lang=input.lang;clearInterval(timer);prompt.scrollTop=0;target=viral?viralPrompt(viral):challengePrompt(spec.seed);finished=false;start=null;final=null;composing=false;previous='';assist.reset();input.disabled=false;input.value='';$('challenge-result').hidden=true;show($('challenge-opponent'),spec.wpm===undefined?'Create your score, then send the same challenge to a friend.':'Can you beat '+spec.wpm+' WPM @ '+spec.accuracy+'% Acc? · '+seconds+' seconds · self-reported score');show(status,'');render();update();}
 function finish(){if(finished||start===null)return;finished=true;clearInterval(timer);input.disabled=true;update();final=score(target,normalize(input.value),seconds);$('challenge-result').hidden=false;show($('challenge-result-text'),assist.assisted?'Assisted practice — score not shared':final.wpm+' WPM · '+final.accuracy+'% accuracy');show($('challenge-compare'),!assist.assisted&&spec.wpm!==undefined?['Your friend scored higher.','It’s a tie!','You beat your friend!'][compareChallenge(final,spec)+1]:'');for(const id of ['challenge-share','challenge-copy','challenge-image'])$(id).disabled=assist.assisted||!final.typed;
 if(!assist.assisted&&final.typed){const h=historyEntry('challenge',seconds,{...final,language:viral?.lang||'en'});try{const old=JSON.parse(localStorage.getItem('typingmint.history.v1')||'[]');localStorage.setItem('typingmint.history.v1',JSON.stringify([h,...(Array.isArray(old)?old:[])].slice(0,100)))}catch{}}
 }
 function handle(){if(finished||composing)return;const value=normalize(input.value).slice(0,target.length);if(start!==null&&performance.now()-start>=seconds*1000){input.value=previous;finish();return;}input.value=value;if(start===null&&value){start=performance.now();timer=setInterval(()=>{if(performance.now()-start>=seconds*1000){if(composing)input.value=previous;finish();}else update();},100);}previous=value;render();update();}
 input.addEventListener('input',handle);input.addEventListener('compositionstart',()=>composing=true);input.addEventListener('compositionend',()=>{composing=false;handle()});prompt.onclick=()=>input.focus();
 const link=()=>viral?'https://typingmint.com/challenge/'+viralToken({...viral,wpm:final.wpm,accuracy:final.accuracy}):challengeLink({v:1,seed:spec.seed,wpm:final.wpm,accuracy:final.accuracy});
 $('challenge-share').onclick=()=>{if(final&&!assist.assisted)void share({title:'TypingMint challenge',text:'Can you beat my '+final.wpm+' WPM? Same words, '+seconds+' seconds.',url:link()},status)};
 $('challenge-copy').onclick=()=>{if(final&&!assist.assisted)void copy(link(),status)};
 $('challenge-image').onclick=()=>{if(final&&!assist.assisted)void downloadCard({...final,seconds,language:viral?.lang||'en'},status)};
 $('challenge-reset').onclick=()=>{reset();input.focus()};$('challenge-new').onclick=()=>{viral=null;seconds=60;spec=newChallenge();history.replaceState(null,'','/typing-challenge/#challenge='+encodeChallenge(spec));reset();input.focus()};window.addEventListener('pagehide',()=>clearInterval(timer));reset();
}
function verifyBusinessLink(token,card,status,confirm,manual){
 const button=$('practice-confirm');
 card.hidden=false;
 card.classList.add('mint-rainbow','business-verification');
 card.querySelector('h2').hidden=true;
 confirm.querySelector('p').hidden=true;
 const fresh=document.createElement('a');
 fresh.href='/auth/business/';
 fresh.textContent='Request a new sign-in link';
 fresh.hidden=true;
 card.append(fresh);
 if(!/^[0-9a-f]{64}$/.test(token)){
  show(status,'This sign-in link is invalid.');
  fresh.hidden=false;
  return;
 }
 async function verify(){
  if(button.disabled)return;
  button.disabled=true;
  confirm.hidden=true;
  fresh.hidden=true;
  status.classList.add('business-signing');
  show(status,'Signing you in to Business Portal…');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),5000);
  try{
   if(!await redeemAccount(token,controller.signal))throw Error();
   location.replace('/dashboard/business/');
  }catch(error){
   status.classList.remove('business-signing');
   const expired=error.message==='Invalid or expired sign-in link.';
   show(status,expired?error.message:'Sign-in could not finish. Try again or request a new link.');
   fresh.hidden=false;
   confirm.hidden=expired;
   button.disabled=false;
  }finally{clearTimeout(timer);}
 }
 button.onclick=verify;
 if(manual){
  show(status,'Confirm your email sign-in.');
  confirm.hidden=false;
 }else void verify();
}

export async function connectPracticeSignIn({config=null,purpose=null,cloud=null,status=$('practice-login-status'),triggers=[]}={}){
 const modal=$('practice-sync-dialog');
 const btn=$('practice-send'),loginStatus=status;
 let captchaToken='',widget=null,mounting=null,busy=false,resetPending=false;
  let cooldown=false;
  const update=()=>{btn.disabled=busy||cooldown||!captchaToken;};
  const visible=()=>purpose?!cloud.hidden:modal.open;
  const resetCaptcha=()=>{captchaToken='';update();globalThis.turnstile?.reset(widget);};
  async function ensureCaptcha(){
   if(widget!=null){
    if(resetPending){resetPending=false;resetCaptcha();}
    return;
   }
   if(mounting)return mounting;
   const retry=$('practice-retry');if(retry){retry.hidden=true;retry.onclick=()=>ensureCaptcha();}
   show(loginStatus,'Loading security check…');
   mounting=(async()=>{
    try{
     config??=await accountAPI('config',{}, {signal:AbortSignal.timeout(5000)});
     if(!config.enabled){config=null;show(loginStatus,'Cloud sign-in is currently unavailable. Local practice is still available.');return;}
     if(!visible()){show(loginStatus,'');return;}
     widget=await mountTurnstile($('practice-captcha'),config.siteKey,'practice_login',
      value=>{captchaToken=value;update();if(value&&loginStatus.textContent==='Loading security check…')show(loginStatus,'');},
      error=>show(loginStatus,error));
     if(loginStatus.textContent==='Loading security check…')show(loginStatus,'');
    }catch{show(loginStatus,'Cloud sign-in could not load. Check your connection and retry. Local practice is still available.');}
    finally{mounting=null;if(retry&&widget==null)retry.hidden=false;}
   })();
   return mounting;
  }
  $('practice-login-form').onsubmit=async e=>{
   e.preventDefault();
   if(busy||cooldown||!captchaToken)return;
   busy=true;update();show(loginStatus,'Sending sign-in link…');
   try{
    await accountAPI('request',{email:$('practice-email').value,turnstileToken:captchaToken,purpose});
    cooldown=true;
    setTimeout(()=>{cooldown=false;update();},60000)?.unref?.();
    show(loginStatus,'Check your inbox. Your one-time link expires in 15 minutes. You can request another in 60 seconds.');
   }catch(e){show(loginStatus,e.message);}
   finally{
    busy=false;captchaToken='';update();
    if(widget!=null){
     if(visible())resetCaptcha();
     else resetPending=true;
    }
   }
  };
 if(purpose){await ensureCaptcha();return;}
 $('practice-login').hidden=false;
  async function open(e){
   e?.preventDefault();
   if(modal.open)return;
   modal.showModal();
   await ensureCaptcha();
  }
  for(const trigger of triggers){
   trigger.hidden=false;trigger.onclick=open;
  }
  $('practice-sync-close').onclick=()=>modal.close();
  modal.addEventListener('click',event=>{
   if(event.target!==modal)return;
   const box=modal.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)modal.close();
  });
  if(location.hash==='#cloud-sync'||location.hash==='#practice-sync-dialog')await open();
}

export async function initBusinessAuth(callback){
 const cloud=$('cloud-sync'),status=$('account-sync-status');
 if(callback)return verifyBusinessLink(callback.token,cloud,status,$('practice-redeem'),callback.manual);
 try{
  const config=await accountAPI('config',{}, {signal:AbortSignal.timeout(5000)});
  if(!config.businessEnabled){
   show(status,config.businessMissing?.length?'Local setup required. Check '+config.businessMissing.join(', ')+'. Restart Wrangler after updating configuration.':'Institute sign-in is temporarily offline. Please retry later.');
   $('business-retry').hidden=false;return;
  }
  if(activeAccount()){location.replace('/dashboard/business/');return}
  show(status,'');$('practice-login').hidden=false;
  await connectPracticeSignIn({config,purpose:'business',cloud,status});
 }catch{
  show(status,'Could not reach the sign-in service. Check your connection and retry.');
  $('business-retry').hidden=false;
 }
}

export async function initProgressSync(){
 window.addEventListener('storage',event=>{if(event.key==='typingmint.practice.signed-in')location.reload();});
 if(activeAccount()){
  $('progress-cloud-link').hidden=false;
  return;
 }
 await connectPracticeSignIn({triggers:[$('progress-sync-link')]});
}

export function maskPracticeEmail(email){
 const at=String(email||'').lastIndexOf('@');
 if(at<1)return 'Signed in';
 const name=email.slice(0,at);
 return name.slice(0,Math.min(7,Math.max(0,name.length-2)))+'***'+email.slice(at);
}

export function practicePurchasePresentation(data,country){
 const examPrice=examPackPrice(country).label,certPrice=certificateDisplayPrice(country).replace(/\.00$/,'');
 const exam={
  paid:['Unlocked','View history →','/exam-pro/#pro-history-wrap',false],
  unpaid:['Not unlocked','Unlock '+examPrice+' →','/exam-pro/',true],
  ordered:['Payment pending','Complete Order →','/exam-pro/#pro-panel',false],
  ordering:['Checkout pending','Complete Order →','/exam-pro/#pro-panel',false],
  revoked:['Access revoked','View Exam Pro →','/exam-pro/',false]
 }[data?.examPack]||['Status unavailable','View Exam Pro →','/exam-pro/',false];
 const certificate={
  issued:['Issued','View certificates →','/my-certificates/',false],
  not_issued:['Not issued','Get for '+certPrice+' →','/certificate/',true],
  ordered:['Payment pending','Review certificates →','/my-certificates/',false],
  ordering:['Checkout pending','Review certificates →','/my-certificates/',false],
  revoked:['Certificate revoked','View certificates →','/my-certificates/',false]
 }[data?.certificate]||['Status unavailable','View certificates →','/my-certificates/',false];
 return {exam,certificate,examPrice,certPrice};
}


// Recommendations use only this account's synced, measured history and verified purchase status.
export function practiceNextStep(history,purchases,country,now=new Date()){
 const measured=history.filter(x=>x&&!x.assisted&&x.seconds>0&&Number.isFinite(x.wpm)&&x.wpm>=0&&x.wpm<=2000);
 const baseline=measured.filter(x=>['words','challenge'].includes(x.mode));
 if(!baseline.length)return {copy:'Start a 1-minute test to set your baseline WPM.',label:'Start 1-Min Test →',href:'/1-minute-typing-test/'};
 const today=localDate(now);
 const dailyDone=measured.some(x=>x.mode==='daily'&&x.seconds>=60&&x.accuracy>0&&localDate(new Date(x.date))===today);
 if(!dailyDone)return {copy:'Complete today’s 60-second challenge to keep your practice streak going.',label:'Try Today’s Challenge →',href:'/daily-typing-challenge/'};
 const {exam,certificate,examPrice,certPrice}=practicePurchasePresentation(purchases,country);
 const readyForCertificate=baseline.some(x=>x.wpm>=30&&x.accuracy>=95);
 if(certificate[3]&&(!exam[3]||readyForCertificate))return {copy:'Ready for a new milestone? Take the 10-minute assessment and optionally purchase a verifiable certificate ('+certPrice+').',label:'Get Certificate — '+certPrice+' →',href:'/certificate/'};
 if(exam[3])return {copy:'Build exam confidence with 25 practice mocks for '+examPrice+' one time.',label:'Explore Exam Pro — '+examPrice+' →',href:'/exam-pro/'};
 if(purchases?.examPack==='paid')return {copy:'Today’s challenge is complete. Keep improving with your unlocked Exam Pro mocks.',label:'Continue Exam Pro →',href:'/exam-pro/'};
 return {copy:'Today’s challenge is complete. Keep your momentum with another timed practice session.',label:'Start 1-Min Test →',href:'/1-minute-typing-test/'};
}

export async function initAccountPage(callback){
 function renderStats(data){
  show($('local-best-wpm'),data.bestWpm);
  $('practice-baseline').hidden=data.bestWpm!==0;
  show($('practice-wpm-note'),data.bestWpm===0?'Goal: 30 WPM at 95% accuracy':'Words per minute');
  show($('local-lessons'),data.lessonsCompleted+' / '+data.totalLessons);
  if(activeAccount())return;
  show($('local-streak'),data.streak+(data.streak===1?' day':' days'));
  show($('local-streak-note'),data.streak?'Consecutive practice days':'Complete 1 test today to start your streak!');
 }
 function renderLocal(){
  if(activeAccount()||purpose||token)return;
  $('practice-checking').hidden=true;
  for(const id of ['local-mode-status','practice-summary','practice-links'])$(id).hidden=false;
  let store;try{store=localStorage}catch{}
  const metrics=readLocalPractice(store);
  show($('practice-title'),'Local Practice Dashboard');
  $('practice-metrics').hidden=false;
  renderStats(metrics);
  let days=[];try{const saved=JSON.parse(store.getItem('typingmint.streak.v1'));if(Array.isArray(saved))days=saved}catch{}
  if(metrics.streak===1&&days.includes(localDate())){
   show($('local-streak'),'Day 1');show($('local-streak-note'),'Practiced today. Come back tomorrow to continue your streak.');
  }
  const history=readHistory().filter(x=>!x.assisted);
  syncedHistory=history;
  $('practice-shared').hidden=false;
  $('local-utility').hidden=false;
  show($('local-primary-action'),history.length?'Practice Again →':'Start 1-Min Test →');
  try{const action=readPracticeAction(localStorage);$('quick-lessons-link').href=action.href.startsWith('/typing-lessons/')?action.href:'/typing-lessons/';}catch{}}
 $('local-export').onclick=()=>{try{const payload=exportLocalPractice(localStorage),blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='TypingMint-local-practice-'+payload.exportedAt.slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);show($('local-export-status'),'Download started.');}catch{show($('local-export-status'),'Could not export local data.');}};
 $('local-restore').onclick=()=>$('local-file').click();
 $('local-file').onchange=async e=>{
  const file=e.target.files?.[0];e.target.value='';
  if(!file||activeAccount())return;
  const status=$('local-export-status');
  try{
   if(file.size>5000000)throw Error('Choose a backup smaller than 5 MB.');
   const data=JSON.parse(await file.text());
   if(activeAccount()||!window.confirm('Replace the local progress included in this backup? Cloud records and purchases will stay unchanged.'))return;
   restoreLocalPractice(localStorage,data);renderLocal();renderPurchases();show(status,'Local progress restored.');
  }catch(err){show(status,err instanceof SyntaxError?'Invalid JSON backup.':err.message)}
 };
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
 window.addEventListener('storage',event=>{
  if(event.key==='typingmint.practice.signed-in')location.reload();
  else if(!activeAccount()){renderLocal();renderPurchases();}
 });
 const cloud=$('cloud-sync'),cloudLink=$('cloud-sync-link');
 const status=$('account-sync-status'),login=$('practice-login'),confirm=$('practice-redeem'),dashboard=$('practice-dashboard');
 let token=/^#login=([0-9a-f]{64})$/.exec(location.hash)?.[1];
 const params=new URLSearchParams(location.search),purpose=params.get('purpose');
 const destination=purpose==='business'?'/dashboard/business/':'/exam-pro/';
 let purchaseData=null,region=$('site-country')?.dataset?.country||'US',syncedHistory=null,toastTimer;
 function hideSyncToast(){
  clearTimeout(toastTimer);
  $('practice-sync-toast').hidden=true;
  show($('practice-sync-toast'),'');
 }
 function showSyncToast(){
  const toast=$('practice-sync-toast');
  toast.hidden=false;
  show(toast,'Progress synced ✓ Just now');
  toastTimer=setTimeout(hideSyncToast,4000);
  toastTimer?.unref?.();
 }
 function renderNextStep(){
  if(activeAccount()||syncedHistory===null)return;
  const next=practiceNextStep(syncedHistory,purchaseData,region);
  show($('practice-next-copy'),next.copy);
  Object.assign($('practice-next-action'),{href:next.href,textContent:next.label});
  $('practice-next').hidden=false;
 }
 function renderPurchases(){
  const guest=!activeAccount();
  const {exam,certificate,examPrice,certPrice}=practicePurchasePresentation(guest?{examPack:'unpaid',certificate:'not_issued'}:purchaseData,region);
  if(guest)show($('practice-wpm-note'),region==='IN'?'SSC CHSL English target · 35 WPM':'First goal · 30 WPM at 95% accuracy');
  const update=(product,values)=>{
   const [state,label,href,offer]=values;
   const badge=$('practice-'+product+'-status');
   show(badge,state);
   badge.className=state==='Payment pending'||state==='Checkout pending'?'practice-pending':'';
   Object.assign($('practice-'+product+'-action'),{href,textContent:label,hidden:offer});
   $('practice-'+product+'-upsell').hidden=!offer;
  };
  update('exam',exam);update('cert',certificate);
  $('practice-cert-empty').hidden=certificate[0]!=='Not issued';
  $('practice-upgrades').hidden=!exam[3]&&!certificate[3];
  show($('practice-exam-price'),examPrice);show($('practice-cert-price'),certPrice);
  show($('practice-exam-unlock'),'Unlock '+examPrice+' →');
  show($('practice-exam-copy'),region==='IN'?'SSC CGL DEST, SSC CHSL, RRB NTPC, MP CPCT — 25 simulations.':'US Civil Service, USPS Data Conversion, Court Clerk, Federal Admin — 25 simulations.');
  show($('practice-plan-status'),exam[0]+(exam[0]==='Unlocked'?' · One-time access':''));
  show($('practice-certificate-setting'),certificate[0]);
  renderNextStep();
 }
 function updateRegion(country){
  region=country||'US';
  $('practice-exam-link').href='/exam-typing-practice/?country='+encodeURIComponent(region==='IN'?'IN':'US');
  renderPurchases();
 }
 if(purpose||token)$('practice-summary').hidden=true;
 if(!purpose){
  renderLocal();
  updateRegion(region);
  document.addEventListener?.('typingmint:regionchange',event=>updateRegion(event.detail.country));
 }
 if(purpose==='business'){
  const hero=$('practice-checking').closest('section');
  hero.querySelector('h1').textContent='Business Account Sign-in';
  hero.querySelector('p').textContent='Sign in to manage your organization, batches and candidate invitations.';
  $('practice-baseline').hidden=true;
  for(const id of ['practice-summary','practice-links','local-mode-status','practice-sign-in'])$(id).hidden=true;
  $('quick-practice-title').closest('section').hidden=true;
  cloud.querySelector('h2').textContent='Sign in to Business Portal';
  login.querySelector('.hint').textContent='Use your organization email. Candidates do not need to sign in.';
  const back=document.createElement('a');back.className='business-back';back.href='/dashboard/business/';back.textContent='← Back to Business Dashboard';hero.prepend(back);
  if(callback){
   $('practice-checking').hidden=true;
   return verifyBusinessLink(callback.token,cloud,status,confirm,callback.manual);
  }
 }else if(token)history.replaceState(null,'',location.pathname+location.search);

 const modal=$('practice-sync-dialog');
 function showOnly(element){for(const el of [login,confirm,dashboard])el.hidden=el!==element;}
 async function display(announce=false){
  const account=activeAccount(),refresh=$('practice-refresh'),progress=$('progress-status');
  if(!account||refresh.disabled)return;
  refresh.disabled=true;
  hideSyncToast();
  if($('cloud-identity').hidden){
   if(modal.open)modal.close();
   showOnly(dashboard);
   if($('practice-nav-login'))$('practice-nav-login').hidden=true;
   $('practice-shared').hidden=false;
   $('practice-settings').open=true;
   $('practice-tag').hidden=$('practice-spark').hidden=false;
   show($('practice-user'),maskPracticeEmail(account.email));
   show($('practice-account-email'),account.email);
   $('practice-baseline').hidden=true;
   $('practice-metrics').hidden=false;
   show($('practice-title'),'Cloud Practice Dashboard');
   for(const id of ['practice-checking','local-mode-status','practice-sign-in','practice-links','local-utility','account-sync-status'])$(id).hidden=true;
   for(const id of ['cloud-identity','practice-logout','practice-summary','practice-accuracy-card','practice-refresh','cloud-sync'])$(id).hidden=false;
   $('practice-summary').classList.add('cloud-summary');
   for(const id of ['practice-next','guest-purchase-note','local-streak-label','local-streak-value','local-streak-note'])$(id).hidden=true;
   for(const id of ['practice-tests-label','practice-tests','practice-tests-note'])$(id).hidden=false;
   for(const id of ['local-best-wpm','local-lessons','practice-tests','practice-accuracy'])show($(id),'—');
   Object.assign($('local-primary-action'),{href:'/1-minute-typing-test/',textContent:'Start 1-Min Test →'});
   Object.assign($('practice-secondary'),{href:'/typing-lessons/',textContent:'Continue Lessons →'});
   $('quick-lessons-link').href='/typing-lessons/';
  }
  show(progress,'Loading your progress…');
  const purchases=accountAPI('purchases',{accountId:account.id},{signal:AbortSignal.timeout(5000)})
   .then(data=>{purchaseData=data;})
   .catch(()=>{purchaseData={};})
   .then(()=>{if(activeAccount()?.id===account.id)renderPurchases();});
  try{
   const synced=await flushProgress(),data=await fetchProgress(),h=data.history||[];
   const summary=cloudPracticeSummary(data);
   renderStats(summary);
   show($('home-streak'),'🔥 '+summary.streak+' Day Streak');
   show($('practice-accuracy'),summary.accuracy===null?'—':summary.accuracy+'%');
   show($('practice-accuracy-note'),summary.accuracy===null?'Take 1 test to unlock':'Across synced sessions');
   const testsCompleted=h.length;
   show($('practice-tests'),testsCompleted);
   const empty=testsCompleted===0;
   $('practice-record-note').hidden=empty;
   show($('practice-record-copy'),empty?'Preview your score for free after a 10-minute assessment. Pay only if you want the QR-verifiable PDF.':'10-minute assessment · Downloadable PDF + verification QR.');
   Object.assign($('practice-record-action'),empty
    ?{href:'/certificate-assessment/#skill-record-preview',textContent:'Preview sample Skill Record →',className:'practice-text-link no-underline hover:underline font-semibold'}
    :{href:'/certificate-assessment/',textContent:'Get Skill Record →',className:'btn primary'});
   $('practice-secondary').href=$('quick-lessons-link').href=summary.lessonHref;
   show(progress,synced?'':'Cloud sync pending. Refresh to retry.');
   if(synced&&announce)showSyncToast();
   const area=$('practice-history');area.replaceChildren();if(!h.length){area.textContent='No synced sessions yet. Take your first test.';return;}for(const x of h.slice(0,100)){const row=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('span');title.textContent=({words:'Typing test',global:'Multilingual',lessons:'Lesson',challenge:'Friend challenge',game:'Word Sprint',race:'Typing Race',meteor:'Word Meteor'})[x.mode]||x.mode;detail.textContent=[new Date(x.date).toLocaleDateString(),x.seconds+'s',Number.isFinite(x.wpm)?x.wpm+' WPM':'',x.accuracy+'% accuracy'].filter(Boolean).join(' · ');row.append(title,detail);area.append(row);}
  }catch(e){show(progress,e.message);}finally{await purchases;refresh.disabled=false;}
 }
 $('practice-refresh').onclick=()=>display(true);
 $('practice-import').onclick=async()=>{if(!window.confirm('Import results and lesson completions from this browser? Only do this if these records belong to you.'))return;try{await importLocalProgress();await display(true);}catch(e){show($('progress-status'),e.message)}};
 for(const id of ['practice-logout','practice-delete'])$(id).onclick=async()=>{const del=id==='practice-delete';if(del&&!window.confirm('Permanently delete your free practice account and cloud records? Exam Pro access and mock history are linked to this account and may be lost. Local results and certificates are not affected.'))return;try{await signOut(del);location.reload();}catch(e){show($('progress-status'),e.message)}};
 function checkoutFallback(){
  const retry=document.createElement('button');retry.type='button';retry.className='btn';retry.textContent='Retry sign-in';retry.onclick=()=>location.reload();
  const back=document.createElement('a');back.className='btn primary';back.href='/exam-pro/#mock-profiles';back.textContent='View free previews →';
  cloud.append(retry);cloud.append(back);
 }
 try{
  if(activeAccount()&&!token){if(purpose)location.replace(destination);else await display();return;}
  if(!purpose&&!token){
   showOnly(login);cloud.hidden=true;
   await connectPracticeSignIn({triggers:[$('practice-nav-login'),$('practice-sign-in'),cloudLink].filter(Boolean)});
   return;
  }
  const config=await accountAPI('config',{}, {signal:AbortSignal.timeout(5000)});
  if(!config.enabled){

   if(purpose||token){
    cloud.hidden=false;show(status,purpose==='checkout'?'Email sign-in is unavailable. You can still take the four free previews.':'Sign-in is currently unavailable. Please retry later.');$('practice-checking').hidden=true;
    if(purpose==='checkout')checkoutFallback();
   }else if(activeAccount())await display();
   return;
  }

  if(token){
   cloud.hidden=false;$('practice-checking').hidden=true;showOnly(confirm);show(status,'Confirm your email sign-in.');
   $('practice-confirm').onclick=async()=>{const b=$('practice-confirm');b.disabled=true;try{await redeemAccount(token);token=null;if(purpose)location.replace(destination);else await display();}catch(e){show(status,e.message);b.disabled=false;}};
   return;
  }
  showOnly(login);
  if(purpose){
   cloud.append(login);cloud.hidden=false;$('practice-checking').hidden=true;
   show(status,'Sign in with your email.');
   if(purpose==='business')$('practice-email').focus({preventScroll:true});
   await connectPracticeSignIn({config,purpose,cloud,status});
   return;
  }

 }catch(e){
  $('practice-checking').hidden=true;
  if(purpose||token){cloud.hidden=false;show(status,'Cloud sign-in could not load. Please retry later.');if(purpose==='checkout')checkoutFallback();}
  else if(!cloud.hidden)show(status,'Cloud sign-in could not load. Local practice is still available.');
 }
}

const historyKey='typingmint.history.v1';
function readHistory(){
 try{
  const results=JSON.parse(localStorage.getItem(historyKey));
  return Array.isArray(results)?results.filter(row=>row&&typeof row==='object'&&!Array.isArray(row)).slice(0,100):[];
 }catch{return [];}
}
function historyFields(item,localized=false){
 const date=new Date(item.date);
 return [Number.isNaN(date.getTime())?'—':localized?date.toLocaleString():date.toISOString(),item.mode??'—',item.seconds??'—',item.wpm??'—',item.accuracy??'—',item.errors??'—'];
}
export function historyCSV(results){
 const cell=value=>{const s=String(value??'');return '"'+(/^[\s\uFEFF]*[=+\-@]/.test(s)?"'"+s:s).replaceAll('"','""')+'"';};
 return [['Date','Mode','Duration (seconds)','WPM','Accuracy (%)','Errors'],...results.map(row=>historyFields(row))].map(row=>row.map(cell).join(',')).join('\r\n');
}
export function initHistoryPage(){
 const body=$('history-body'),empty=$('empty'),table=$('history-table'),clear=$('clear-history'),exportBtn=$('history-export'),status=$('history-status'),dialog=$('clear-history-dialog');
 let results=[];
 function render(){
  results=readHistory();const has=results.length>0;
  empty.hidden=has;table.hidden=!has;clear.hidden=!has;exportBtn.disabled=!has;
  $('history-start').hidden=has;$('history-results-title').hidden=!has;
  body.replaceChildren();
  for(const item of results){
   const fields=historyFields(item,true);if(fields[2]!=='—')fields[2]+='s';if(fields[4]!=='—')fields[4]+='%';
   const tr=document.createElement('tr');for(const value of fields){const td=document.createElement('td');td.textContent=value;tr.append(td);}body.append(tr);
  }
 }
 clear.onclick=()=>{if(results.length&&!dialog.open)dialog.showModal();};
 $('clear-history-dialog-cancel').onclick=()=>dialog.close();
 $('clear-history-dialog-confirm').onclick=()=>{
  try{localStorage.setItem(historyKey,'[]');show(status,'Local typing history cleared.');}catch{show(status,'Could not clear history. Please try again.');}
  dialog.close();render();if(!results.length)$('history-start').focus();
 };
 exportBtn.onclick=()=>{
  if(!results.length)return;
  try{
   const href=URL.createObjectURL(new Blob([historyCSV(results)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
   a.href=href;a.download='typingmint-history.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
   show(status,'CSV download started.');
  }catch{show(status,'Could not export history. Please try again.');}
 };
 window.addEventListener('pageshow',render);
 window.addEventListener('storage',event=>{if(event.key===historyKey||event.key===null)render();});
 render();
}
