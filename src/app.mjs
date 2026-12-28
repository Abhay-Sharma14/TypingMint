import {viralPrompt} from './viral-core.mjs';
import {uiText,homePracticeLabel} from './i18n.mjs';
import {homeWords} from './localized-words.mjs';
import {validDuration,customDuration,durationLabel,extendWords,PRESET_DURATIONS} from './test-duration.mjs';
import {detailedStats,renderDetails} from './practice-stats.mjs';
import {initGlobal} from './global-ui.mjs';
import {practiceInput} from './assisted.mjs';
import {initAnalytics,trackCompletion} from './analytics.mjs';
import {score,normalize,graphemes,practiceScore} from './engine.mjs';
import {historyEntry,businessCallback,initAccount,loadAccountLessons} from './account-client.mjs';
import {words,english,hindi,code} from './data.mjs';
const $=id=>document.getElementById(id), mode=document.body.dataset.mode;
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const key='typingmint.history.v1';
const candidatePage=mode==='candidate-assessment';
if(mode==='account'&&new URLSearchParams(location.search).get('purpose')==='checkout'){
 document.body.classList.add('exam-signin');
 document.title='Exam Pro sign-in | TypingMint';
 $('practice-account-nav')?.removeAttribute('aria-current');
 document.querySelector('#site-navlinks a[href="/exam-pro/"]')?.setAttribute('aria-current','page');
 const hero=$('practice-checking').closest('section');
 hero.querySelector('h1').textContent='Exam Pro sign-in';
 hero.querySelector('p').textContent='Use your purchase email to continue checkout or access your mock results.';
 $('quick-practice-title').closest('section').hidden=true;
 $('practice-baseline').hidden=true;
 $('cloud-sync').querySelector('h2').textContent='Sign in with email';
 $('practice-sync-subtitle').textContent='We’ll send a one-time link to return you to Exam Pro.';
 const back=document.createElement('a');
 back.className='business-back';back.href='/exam-pro/';back.textContent='← Back to Exam Pro';hero.prepend(back);
}
const dedicatedBusiness=mode==='business-auth';
const businessLogin=mode==='account'&&new URLSearchParams(location.search).get('purpose')==='business';
const callback=(dedicatedBusiness||businessLogin)&&businessCallback(location);
if(dedicatedBusiness&&callback)history.replaceState(null,'','/auth/business/');
if(businessLogin&&!callback)location.replace('/auth/business/');
if(businessLogin){
 $('practice-account-nav')?.removeAttribute('aria-current');
 document.querySelector('#site-navlinks a[href="/for-business/"]')?.setAttribute('aria-current','page');
 if(callback){
  history.replaceState(null,'',location.pathname+'?purpose=business');
  try{
   const {initAccountPage}=await import('./growth-ui.mjs');
   await initAccountPage(callback);
  }catch{
   $('practice-checking').hidden=false;
   $('practice-checking').textContent='Sign-in could not load. Reopen your email link to try again.';
  }
 }
}
if(candidatePage)void import('./monetize-ui.mjs').then(({initMonetize})=>initMonetize(mode));
const practicePage=mode==='account'&&!callback&&!businessLogin;
const practiceSession=practicePage?initAccount(true):null;
if(!practicePage&&!callback&&!candidatePage)await initAccount(['business-auth','account','exam-pro','business-portal','business-landing','progress'].includes(mode));
if(dedicatedBusiness){
 const {initBusinessAuth}=await import('./growth-ui.mjs');
 await initBusinessAuth(callback);
}
if(mode==='lessons')await loadAccountLessons();
function theme(t){document.body.dataset.theme=t;$('theme').querySelector('.theme-sun').toggleAttribute('hidden',t!=='dark');$('theme').querySelector('.theme-moon').toggleAttribute('hidden',t==='dark');$('theme').title=t==='dark'?'Switch to light theme':'Switch to dark theme';$('theme').setAttribute('aria-pressed',String(t==='dark'));$('theme').setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');}
const navToggle=$('nav-toggle'),navLinks=$('site-navlinks');if(navToggle&&navLinks){const nav=navToggle.closest('nav');nav.dataset.menuReady='true';navToggle.hidden=false;const close=()=>{nav.dataset.menuOpen='false';navToggle.setAttribute('aria-expanded','false');navToggle.setAttribute('aria-label','Open navigation');};close();navToggle.onclick=()=>{const open=nav.dataset.menuOpen!=='true';nav.dataset.menuOpen=String(open);navToggle.setAttribute('aria-expanded',String(open));navToggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');};navLinks.addEventListener('click',e=>{if(e.target.closest('a'))close()});nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.dataset.menuOpen==='true'){close();navToggle.focus()}})}
const toolsMenu=$('nav-tools');if(toolsMenu){const summary=toolsMenu.querySelector(':scope > summary'),panel=$('nav-tools-panel'),toggles=[...panel.querySelectorAll('.mega-group-toggle')],mobile=matchMedia('(max-width:760px)');panel.dataset.accordionReady='true';function closeTools(restore=false){toolsMenu.open=false;if(restore)summary.focus()}function syncGroups(){toggles.forEach((el,i)=>el.setAttribute('aria-expanded',String(!mobile.matches||i===0)))}syncGroups();mobile.addEventListener('change',()=>{syncGroups();closeTools()});for(const toggle of toggles)toggle.onclick=()=>{const next=toggle.getAttribute('aria-expanded')!=='true';for(const el of toggles)el.setAttribute('aria-expanded',String(el===toggle&&next))};toolsMenu.addEventListener('toggle',()=>summary.setAttribute('aria-expanded',String(toolsMenu.open)));summary.setAttribute('aria-expanded',String(toolsMenu.open));document.addEventListener('click',e=>{if(!toolsMenu.contains(e.target))closeTools()});toolsMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&toolsMenu.open){e.stopPropagation();closeTools(true)}});toolsMenu.addEventListener('click',e=>{if(e.target.closest('a'))closeTools()});if(navToggle)navToggle.addEventListener('click',()=>{if(navToggle.getAttribute('aria-expanded')==='false')closeTools()});for(const link of panel.querySelectorAll('a[href]')){const url=new URL(link.href);if(!url.hash&&url.pathname===location.pathname&&url.search===location.search)link.setAttribute('aria-current','page')}}

// Do not expose account navigation unless the server confirms a session.
const accountNav=$('cert-nav-signin');
async function refreshCertificateNav(){if(!accountNav)return;accountNav.hidden=true;try{const response=await fetch('/api/certificates/auth/session',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});if(response.ok){const data=await response.json();accountNav.hidden=!(typeof data.email==='string'&&data.email.length>0);}}catch{}}
refreshCertificateNav();window.addEventListener('pageshow',refreshCertificateNav);
theme(read('typingmint.theme','light'));$('theme').onclick=()=>{let t=document.body.dataset.theme==='dark'?'light':'dark';theme(t);write('typingmint.theme',t)};
if(mode==='hindi'){const {createRegionalTest}=await import('./regional-test-ui.mjs');createRegionalTest(true).load('hi',hindi,{method:'phonetic'});}
if(Object.hasOwn(code,mode)){const {initDeveloper}=await import('./developer-ui.mjs');initDeveloper(mode);}
if(mode==='english'){const {initEnglishPractice}=await import('./english-practice-ui.mjs');initEnglishPractice();}
if(mode==='words'){
 let duration=Number(document.body.dataset.seconds)||60,target='',started=0,timer=null,finished=false,previous='',idx=0,tabExit=false,composing=false,backspaces=0;
 const home=document.body.dataset.home==='true';let textMode='words', viralSpec=null;const timed=mode==='words', practiceLocale=timed?document.documentElement.lang:'en', timedWords=homeWords(practiceLocale,words), pool=mode==='english'?english:mode==='hindi'?hindi:code[mode];
 function activePool(){if(!timed||textMode==='words')return timedWords;if(textMode==='numbers')return Array.from({length:100},(_,i)=>String(i*17+3));if(textMode==='punctuation')return timedWords.map((w,i)=>w+['',',','.','?','!',';'][i%6]);if(textMode==='quotes')return english.join(' ').split(/\s+/);return Object.values(code).flat().join(' ').split(/\s+/).filter(Boolean);}
 function quoteText(){return english.join(' ');}
 function generate(){viralSpec=null;if(timed&&[60,120].includes(duration)){viralSpec={mode:textMode,lang:practiceLocale,seed:crypto.getRandomValues(new Uint32Array(1))[0],seconds:duration};return viralPrompt(viralSpec);}if(timed)return textMode==='quotes'?quoteText():extendWords('',0,activePool());return pool[(idx++)%pool.length];}
 const input=$('typing-input'), prompt=$('prompt');const assistance=practiceInput(input);if(timed){input.lang=practiceLocale;prompt.lang=practiceLocale;document.querySelector('.test-type').textContent=homePracticeLabel(practiceLocale);}
 const typedText=()=>input.value;
 if(timed){prompt.addEventListener('click',()=>input.focus());for(const b of document.querySelectorAll('[data-home-mode]'))b.onclick=()=>{if(started&&!finished&&!confirm('Change text mode and restart?'))return;textMode=b.dataset.homeMode;for(const x of document.querySelectorAll('[data-home-mode]'))x.setAttribute('aria-pressed',String(x===b));reset(true,true);};input.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();$('restart').focus();}});}
 function dayKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
 function streak(record=false){if(!timed)return;let days=read('typingmint.streak.v1',[]);if(!Array.isArray(days))days=[];const today=dayKey();if(record){days=[...new Set([...days,today])].sort().slice(-366);write('typingmint.streak.v1',days);}const d=new Date();if(!days.includes(today))d.setDate(d.getDate()-1);let n=0;while(days.includes(dayKey(d))&&n<366){n++;d.setDate(d.getDate()-1);}const badge=$('home-streak');if(badge)badge.textContent='🔥 '+n+' Day Streak';}streak();
 function render(){const a=timed?Array.from(target):graphemes(target),b=timed?Array.from(normalize(input.value)):graphemes(normalize(typedText(finished))),frag=document.createDocumentFragment();
 // Keep only a bounded visible window of long tests; no expensive full DOM rebuild.
 const start=timed?Math.max(0,b.length-100):0,end=timed?Math.min(a.length,b.length+330):a.length;
 for(let i=start;i<end;i++){const s=document.createElement('span');s.textContent=a[i];if(i<b.length)s.className=b[i]===a[i]?'correct':'wrong';else if(i===b.length)s.className='cursor';frag.append(s);}prompt.replaceChildren(frag);const cursor=prompt.querySelector('.cursor');if(cursor){const area=prompt.getBoundingClientRect(),caret=cursor.getBoundingClientRect();if(caret.bottom>area.bottom-12)prompt.scrollTop+=caret.bottom-area.bottom+12;else if(caret.top<area.top+12)prompt.scrollTop+=caret.top-area.top-12;}}
 function elapsed(){return started?Math.max(0,(performance.now()-started)/1000):0;}
 function countdown(n){n=Math.max(0,Math.ceil(n));return $('timed-title')?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):n+'s';}
 function updateBest(v=null){const el=$('timed-best');if(!el)return;const k='typingmint.timed.best.v1.'+practiceLocale+'.'+duration;let best=Number(read(k,0))||0;if(v&&v.correct>0&&Number.isFinite(v.wpm)&&v.wpm>best){best=v.wpm;write(k,best);el.textContent=best+' WPM';return true;}el.textContent=best?best+' WPM':'—';}
 function syncHeading(){const title=$('timed-title');if(!title)return;title.textContent=(duration<60?duration+'-Second':duration%60===0?duration/60+'-Minute':durationLabel(duration))+' Typing Test ⚡';$('timed-pacing-title').textContent=durationLabel(duration)+' pacing tips';$('timed-pacing').textContent=duration<=30?'Focus on a quick, accurate start. Avoid rushing and keep your eyes on the next word.':duration<=120?'Find a steady rhythm and prioritize accuracy over bursts of speed.':'Maintain a sustainable pace, relax your hands and focus on accuracy throughout the longer test.';updateBest();}
 function metrics(){const t=timed?Math.min(duration,elapsed()):elapsed(),v=timed?score(target,input.value,t):practiceScore(target,typedText());$('wpm').textContent=timed?(assistance.assisted?'—':v.wpm):v.correct;$('accuracy').textContent=v.accuracy+'%';$('time').textContent=timed?countdown(duration-t):v.errors;$('progress').style.width=(timed?Math.min(100,t/duration*100):Math.min(100,v.typed/v.total*100))+'%';return v;}
 function finish(){if(finished||!started)return;finished=true;clearInterval(timer);timer=null;const seconds=timed?Math.min(duration,elapsed()):elapsed(),v=timed?score(target,input.value,seconds):practiceScore(target,typedText(true));render();$('progress').style.width=(timed?Math.min(100,seconds/duration*100):Math.min(100,v.typed/v.total*100))+'%';$('wpm').textContent=timed?(assistance.assisted?'—':v.wpm):v.correct;$('accuracy').textContent=v.accuracy+'%';$('time').textContent=timed?countdown(duration-seconds):v.errors;input.disabled=true;$('result').hidden=false;$('result-text').textContent=timed?`${assistance.assisted?uiText('Assisted practice (WPM not measured)'):v.wpm+' WPM'} · ${v.accuracy}% ${uiText('accuracy')} · ${v.errors} ${uiText('incorrect characters')}`: `${v.correct} correct graphemes · ${v.accuracy}% accuracy · ${v.errors} errors`;renderDetails($('practice-details'),detailedStats(target,typedText(true),seconds,backspaces,assistance.assisted));if(assistance.assisted){$('save-status').textContent=uiText('Assisted attempt not saved. Restart and type manually for a measured result.');$('restart').focus();return;}if((mode==='words'&&practiceLocale==='en')||mode==='english'){const finalTarget=target,finalInput=input.value;import('./learning-ui.mjs').then(({recordMisses})=>recordMisses(finalTarget,finalInput)).catch(()=>{});}let milestone=false;if(timed&&seconds>=duration&&v.correct>0){streak(true);milestone=updateBest(v)===true&&duration>=60&&practiceLocale==='en';}if(timed&&v.typed>0){const result=$('result'),entry={...v,seconds:Math.round(seconds),language:practiceLocale,challenge:seconds>=duration-.2?viralSpec:null};import('./growth-ui.mjs').then(({addResultShare})=>{if(finished&&!result.hidden)addResultShare(result,entry,milestone);}).catch(()=>{});}trackCompletion(mode,seconds,v);const hist=read(key,[]);const saved=write(key,[historyEntry(mode,Math.round(seconds),{...v,...(timed?{language:practiceLocale}:{})}),...(Array.isArray(hist)?hist:[])].slice(0,100));$('save-status').textContent=saved?uiText('Saved on this device.'):uiText('Browser storage unavailable; result not saved.');$('restart').focus();}
 function reset(newText=true,focus=false){document.getElementById('growth-result-actions')?.remove();clearInterval(timer);timer=null;started=0;finished=false;previous='';composing=false;tabExit=false;backspaces=0;assistance.reset();if(newText)target=generate();input.value='';input.disabled=false;$('result').hidden=true;prompt.scrollTop=0;render();metrics();if(focus)input.focus();}
 function handle(){if(finished||composing)return;let val=normalize(input.value);if(timed&&val.length>target.length)val=val.slice(0,target.length);if(val!==input.value)input.value=val;if(!started&&val.length){started=performance.now();timer=setInterval(()=>{if(timed&&elapsed()>=duration)finish();else metrics()},100);}if(timed&&started&&elapsed()>=duration){input.value=previous;finish();return;}previous=input.value;if(timed&&!viralSpec){if(textMode==='quotes'){if(target.length-val.length<=500)target+=' '+quoteText();}else target=extendWords(target,val.length,activePool());}render();metrics();if(!timed&&started&&normalize(input.value).length>=target.length)finish();}
 input.addEventListener('compositionstart',()=>{composing=true});input.addEventListener('compositionend',()=>{composing=false;handle()});input.addEventListener('input',handle);
 input.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!composing)backspaces++;if(e.key==='Escape'){tabExit=true;return}if(e.key==='Tab'&&Object.hasOwn(code,mode)&&!e.shiftKey&&!tabExit){e.preventDefault();input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end');handle();}else tabExit=false;});
 $('restart').onclick=()=>reset(true,true);$('same').onclick=()=>reset(false,true);$('end').onclick=()=>{if(started&&!finished)finish()};
 if(timed){const buttons=[...document.querySelectorAll('[data-duration]')],custom=$('duration-custom'),form=$('duration-form'),minutes=$('duration-minutes'),seconds=$('duration-seconds'),note=$('duration-note'),remember=document.querySelector('.durations').dataset.remember==='true',storage='typingmint.duration.v1';const stored=read(storage,null);if(remember&&validDuration(stored))duration=stored;
 function syncDuration(){for(const b of buttons){const selected=Number(b.dataset.duration)===duration;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))}const isCustom=!PRESET_DURATIONS.includes(duration);custom.classList.toggle('active',isCustom);custom.setAttribute('aria-pressed',String(isCustom));custom.textContent=uiText('Custom')+(isCustom?' · '+durationLabel(duration):'');syncHeading();}
 function closeCustom(){form.hidden=true;custom.setAttribute('aria-expanded','false')}
 function selectDuration(n){if(!validDuration(n))return false;if(n!==duration&&started&&!finished&&!confirm(uiText('Change duration and restart this test?')))return false;const changed=n!==duration;duration=n;if(remember)write(storage,n);syncDuration();closeCustom();if(changed)reset(true,true);else input.focus();return true}
 for(const b of buttons)b.onclick=()=>selectDuration(Number(b.dataset.duration));
 custom.onclick=()=>{if(!form.hidden){closeCustom();return}minutes.value=String(Math.floor(duration/60));seconds.value=String(duration%60);note.textContent=uiText('Choose 10 seconds to 60 minutes.');form.hidden=false;custom.setAttribute('aria-expanded','true');minutes.focus()};
 form.onsubmit=e=>{e.preventDefault();const n=customDuration(minutes.value,seconds.value);if(n===null){note.textContent=uiText('Enter a whole number of minutes and 0–59 seconds, totaling 10 seconds to 60 minutes.');return}selectDuration(n)};
 $('duration-cancel').onclick=()=>{closeCustom();custom.focus()};form.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCustom();custom.focus()}});syncDuration();
 }reset();
}
if(mode==='transliterate'){
 const {transliterate,suggestions,chooseSuggestion}=await import('./hindi.mjs');
function showSuggestions(container,input,onSelect,alternativesOnly=false){const options=suggestions(input.value);for(const choice of alternativesOnly?options.slice(1):options){const b=document.createElement('button');b.type='button';b.className='btn';b.lang='hi';b.textContent=choice.hindi;b.addEventListener('click',()=>{if(input.disabled)return;input.value=chooseSuggestion(input.value,choice.roman);onSelect();if(!input.disabled)input.focus();});container.append(b);}}
 const input=$('roman-input'),out=$('hindi-output'),choices=$('free-suggestions'),status=$('convert-status');
 function refresh(){out.value=transliterate(input.value);choices.replaceChildren();showSuggestions(choices,input,refresh,true);$('free-suggestion-row').hidden=!choices.childElementCount;status.textContent='';}
 input.addEventListener('input',refresh);
 $('copy-hindi').onclick=async()=>{if(!out.value){status.textContent='Enter text first.';return;}try{await navigator.clipboard.writeText(out.value);status.textContent='Copied Hindi text.';}catch{out.focus();out.select();status.textContent='Select Copy in your browser or press Ctrl+C.';}};
 $('download-hindi').onclick=()=>{if(!out.value){status.textContent='Enter text first.';return;}const url=URL.createObjectURL(new Blob([out.value],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='typingmint-hindi.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Download started.';};
 $('clear-hindi').onclick=()=>{input.value='';refresh();input.focus();};refresh();
}
if(mode==='keyboard'){
 const rows=[['Escape','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],['Backquote','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal','Backspace'],['Tab',...'QWERTYUIOP'.split('').map(x=>'Key'+x),'BracketLeft','BracketRight','Backslash'],['CapsLock',...'ASDFGHJKL'.split('').map(x=>'Key'+x),'Semicolon','Quote','Enter'],['ShiftLeft',...'ZXCVBNM'.split('').map(x=>'Key'+x),'Comma','Period','Slash','ShiftRight'],['ControlLeft','MetaLeft','AltLeft','Space','AltRight','MetaRight','ControlRight','ArrowLeft','ArrowUp','ArrowDown','ArrowRight']];
 const map=new Map(),seen=new Set(),held=new Set(),board=$('keyboard');const labels={Escape:'Esc',Backquote:'`',Minus:'-',Equal:'=',Backspace:'Backspace',BracketLeft:'[',BracketRight:']',Backslash:'\\',CapsLock:'Caps Lock',Semicolon:';',Quote:"'",ShiftLeft:'Shift',ShiftRight:'Shift',Comma:',',Period:'.',Slash:'/',ControlLeft:'Ctrl',ControlRight:'Ctrl',MetaLeft:'Win/Cmd',MetaRight:'Win/Cmd',AltLeft:'Alt',AltRight:'Alt',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'};const label=c=>labels[c]||c.replace(/^Key|^Digit/,'');for(const row of rows){const r=document.createElement('div');r.className='keyrow';for(const c of row){const el=document.createElement('span');el.className='key';el.textContent=label(c);el.dataset.code=c;el.title=c;r.append(el);map.set(c,el)}board.append(r)}
 function release(){held.clear();map.forEach(el=>el.classList.remove('pressed'));$('key-held').textContent='0'}
 board.addEventListener('keydown',e=>{if(e.key==='Tab'||e.ctrlKey||e.metaKey){/* Browser navigation remains available. */}else e.preventDefault();if(map.has(e.code)){seen.add(e.code);held.add(e.code);map.get(e.code).classList.add('hit','pressed');$('key-count').textContent=seen.size;}$('last-key').textContent=label(e.code||e.key);$('key-code').textContent=e.code||'—';$('key-held').textContent=held.size});window.addEventListener('keyup',e=>{held.delete(e.code);map.get(e.code)?.classList.remove('pressed');$('key-held').textContent=held.size});window.addEventListener('blur',release);board.addEventListener('blur',release);board.onclick=()=>board.focus();$('reset-keys').onclick=()=>{seen.clear();release();map.forEach(el=>el.classList.remove('hit'));$('key-count').textContent='0';$('last-key').textContent=$('key-code').textContent='—';board.focus()};
}
if(mode==='calculator'){
 function calc(){const c=$('characters').valueAsNumber,incorrect=$('incorrect').valueAsNumber,seconds=$('seconds').valueAsNumber;for(const b of document.querySelectorAll('[data-calc-seconds]'))b.setAttribute('aria-pressed',String(Number(b.dataset.calcSeconds)===seconds));if(!Number.isFinite(c)||!Number.isFinite(incorrect)||!Number.isFinite(seconds)||c<0||incorrect<0||incorrect>c||seconds<=0||!Number.isInteger(c)||!Number.isInteger(incorrect)){for(const id of ['calc-net','calc-raw','calc-accuracy'])$(id).textContent='—';$('calc-tier').textContent='';$('calc-result').textContent='Enter valid whole character counts and a positive duration.';return;}const net=Math.round((c-incorrect)/5*60/seconds),raw=Math.round(c/5*60/seconds),acc=c?Math.round((c-incorrect)/c*100):100;$('calc-net').textContent=net;$('calc-raw').textContent=raw;$('calc-accuracy').textContent=acc+'%';$('calc-tier').textContent=net>=60?'Pro Typist':net>=40?'Confident Typist':net>=20?'Building Speed':'Getting Started';$('calc-result').textContent=net+' WPM · '+raw+' raw WPM · '+acc+'% accuracy';}$('calc-form').addEventListener('submit',e=>{e.preventDefault();calc()});$('calc-form').addEventListener('input',calc);for(const b of document.querySelectorAll('[data-calc-seconds]'))b.onclick=()=>{$('seconds').value=b.dataset.calcSeconds;calc()};calc();
}
if(mode==='history'){const {initHistoryPage}=await import('./growth-ui.mjs');initHistoryPage();}


if(!['paid-certificate','certificate-verify','account','business-auth','challenge','exam-pro','business-portal','candidate-assessment'].includes(mode))initAnalytics();
await initGlobal(mode);
const legalReady=import('./legal-ui.mjs').then(({initLegal})=>initLegal());
if(!practicePage)await legalReady;
if(document.getElementById('home-streak')){const badge=document.getElementById('home-streak');if(badge){let days=[];try{days=JSON.parse(localStorage.getItem('typingmint.streak.v1')||'[]')}catch{}if(!Array.isArray(days))days=[];const d=new Date(),key=()=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(!days.includes(key()))d.setDate(d.getDate()-1);let n=0;while(days.includes(key())&&n<366){n++;d.setDate(d.getDate()-1)}badge.textContent='🔥 '+n+' Day Streak';}}
if(['lessons','weak','custom','game','race','meteor','progress','certificate'].includes(mode)){const {initLearning}=await import('./learning-ui.mjs');initLearning(mode);}
if(mode==='progress'){const {initProgressSync}=await import('./growth-ui.mjs');await initProgressSync();}
if(['exam','daily','legacy','quest'].includes(mode)){const {initAdvanced}=await import('./advanced-ui.mjs');initAdvanced(mode);if(mode==='exam')document.documentElement.classList.remove('exam-pending');}
if(['language-studio','virtual-keyboard','font-converter'].includes(mode)){const {initStudio}=await import('./studio-ui.mjs');initStudio(mode);}
if(['paid-certificate','certificate-verify'].includes(mode)){const {initCertificate}=await import('./certificate-ui.mjs');await initCertificate(mode);}

if(practicePage){
 const [{initAccountPage}]=await Promise.all([import('./growth-ui.mjs'),practiceSession]);
 await Promise.all([initAccountPage(),legalReady]);
}else if(mode==='challenge'){const {initChallenge}=await import('./growth-ui.mjs');initChallenge();}

if(document.querySelector('[data-early-access]')){const {initEarlyAccess}=await import('./early-access.mjs');initEarlyAccess();}

if(['exam-pro','business-portal','business-landing'].includes(mode)){const {initMonetize}=await import('./monetize-ui.mjs');await initMonetize(mode);}
