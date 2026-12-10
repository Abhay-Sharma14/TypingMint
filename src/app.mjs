import {uiText,homePracticeLabel} from './i18n.mjs';
import {homeWords} from './localized-words.mjs';
import {initCertificate} from './certificate-ui.mjs';
import {validDuration,customDuration,durationLabel,extendWords,PRESET_DURATIONS} from './test-duration.mjs';
import {initStudio} from './studio-ui.mjs';
import {detailedStats,renderDetails} from './practice-stats.mjs';
import {createRegionalTest} from './regional-test-ui.mjs';
import {initGlobal} from './global-ui.mjs';
import {practiceInput} from './assisted.mjs';
import {initAnalytics,trackCompletion} from './analytics.mjs';
import {score,normalize,graphemes,practiceScore,historyEntry} from './engine.mjs';
import {words,english,hindi,code} from './data.mjs';
import {transliterate,committedRoman,suggestions,chooseSuggestion} from './hindi.mjs';
import {initLearning,recordMisses} from './learning-ui.mjs';
import {initAdvanced} from './advanced-ui.mjs';
const $=id=>document.getElementById(id), mode=document.body.dataset.mode;
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const key='typingmint.history.v1';
function theme(t){document.body.dataset.theme=t;$('theme').querySelector('.theme-sun').toggleAttribute('hidden',t!=='dark');$('theme').querySelector('.theme-moon').toggleAttribute('hidden',t==='dark');$('theme').title=t==='dark'?'Switch to light theme':'Switch to dark theme';$('theme').setAttribute('aria-pressed',String(t==='dark'));$('theme').setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');}
const navToggle=$('nav-toggle'),navLinks=$('site-navlinks');if(navToggle&&navLinks){const nav=navToggle.closest('nav');nav.dataset.menuReady='true';navToggle.hidden=false;const close=()=>{nav.dataset.menuOpen='false';navToggle.setAttribute('aria-expanded','false');navToggle.setAttribute('aria-label','Open navigation');};close();navToggle.onclick=()=>{const open=nav.dataset.menuOpen!=='true';nav.dataset.menuOpen=String(open);navToggle.setAttribute('aria-expanded',String(open));navToggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');};navLinks.addEventListener('click',e=>{if(e.target.closest('a'))close()});nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.dataset.menuOpen==='true'){close();navToggle.focus()}})}
const toolsMenu=$('nav-tools');if(toolsMenu){const summary=toolsMenu.querySelector(':scope > summary'),panel=$('nav-tools-panel'),toggles=[...panel.querySelectorAll('.mega-group-toggle')],mobile=matchMedia('(max-width:760px)');panel.dataset.accordionReady='true';function closeTools(restore=false){toolsMenu.open=false;if(restore)summary.focus()}function syncGroups(){toggles.forEach((el,i)=>el.setAttribute('aria-expanded',String(!mobile.matches||i===0)))}syncGroups();mobile.addEventListener('change',()=>{syncGroups();closeTools()});for(const toggle of toggles)toggle.onclick=()=>{const next=toggle.getAttribute('aria-expanded')!=='true';for(const el of toggles)el.setAttribute('aria-expanded',String(el===toggle&&next))};toolsMenu.addEventListener('toggle',()=>summary.setAttribute('aria-expanded',String(toolsMenu.open)));summary.setAttribute('aria-expanded',String(toolsMenu.open));document.addEventListener('click',e=>{if(!toolsMenu.contains(e.target))closeTools()});toolsMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&toolsMenu.open){e.stopPropagation();closeTools(true)}});toolsMenu.addEventListener('click',e=>{if(e.target.closest('a'))closeTools()});if(navToggle)navToggle.addEventListener('click',()=>{if(navToggle.getAttribute('aria-expanded')==='false')closeTools()});for(const link of panel.querySelectorAll('a[href*="?"]')){const url=new URL(link.href);if(url.pathname===location.pathname&&url.search===location.search)link.setAttribute('aria-current','page')}}

theme(read('typingmint.theme','light'));$('theme').onclick=()=>{let t=document.body.dataset.theme==='dark'?'light':'dark';theme(t);write('typingmint.theme',t)};
if(mode==='hindi')createRegionalTest(true).load('hi',hindi,{method:'phonetic'});
if(mode==='words'||mode==='english'||Object.hasOwn(code,mode)){
 let duration=Number(document.body.dataset.seconds)||60,target='',started=0,timer=null,finished=false,previous='',idx=0,tabExit=false,composing=false,backspaces=0;
 const timed=mode==='words', practiceLocale=timed?document.documentElement.lang:'en', timedWords=homeWords(practiceLocale,words), pool=mode==='english'?english:mode==='hindi'?hindi:code[mode];
 function generate(){if(timed)return extendWords('',0,timedWords);return pool[(idx++)%pool.length];}
 const input=$('typing-input'), prompt=$('prompt');const assistance=practiceInput(input);if(timed){input.lang=practiceLocale;prompt.lang=practiceLocale;document.querySelector('.test-type').textContent=homePracticeLabel(practiceLocale);}
 let phonetic=mode==='hindi';
 const typedText=(final=false)=>phonetic?transliterate(final?input.value:committedRoman(input.value)):input.value;
 function updateHindi(){if(mode!=='hindi')return;const preview=$('hindi-preview'), choices=$('hindi-suggestions');preview.textContent=phonetic?(transliterate(input.value)||'Converted Hindi will appear here.'):'Direct Hindi Unicode input';choices.replaceChildren();if(phonetic&&!finished)showSuggestions(choices,input,()=>handle());}
 if(mode==='hindi')$('hindi-mode').addEventListener('change',()=>{phonetic=$('hindi-mode').value==='phonetic';$('hindi-conversion').hidden=!phonetic;input.placeholder=phonetic?'Type niyamit abhyas…':'Type Hindi Unicode here…';input.lang=phonetic?'en':'hi';reset(false,true);});
 function render(){const a=timed?Array.from(target):graphemes(target),b=timed?Array.from(normalize(input.value)):graphemes(normalize(typedText(finished))),frag=document.createDocumentFragment();
 // Keep only a bounded visible window of long tests; no expensive full DOM rebuild.
 const start=timed?Math.max(0,b.length-100):0,end=timed?Math.min(a.length,b.length+330):a.length;
 for(let i=start;i<end;i++){const s=document.createElement('span');s.textContent=a[i];if(i<b.length)s.className=b[i]===a[i]?'correct':'wrong';else if(i===b.length)s.className='cursor';frag.append(s);}prompt.replaceChildren(frag);const cursor=prompt.querySelector('.cursor');if(cursor){const area=prompt.getBoundingClientRect(),caret=cursor.getBoundingClientRect();if(caret.bottom>area.bottom-12)prompt.scrollTop+=caret.bottom-area.bottom+12;else if(caret.top<area.top+12)prompt.scrollTop+=caret.top-area.top-12;}}
 function elapsed(){return started?Math.max(0,(performance.now()-started)/1000):0;}
 function metrics(){const t=timed?Math.min(duration,elapsed()):elapsed(),v=timed?score(target,input.value,t):practiceScore(target,typedText());$('wpm').textContent=timed?(assistance.assisted?'—':v.wpm):v.correct;$('accuracy').textContent=v.accuracy+'%';$('time').textContent=timed?Math.max(0,Math.ceil(duration-t))+'s':v.errors;$('progress').style.width=(timed?Math.min(100,t/duration*100):Math.min(100,v.typed/v.total*100))+'%';return v;}
 function finish(){if(finished)return;finished=true;clearInterval(timer);timer=null;const seconds=timed?Math.min(duration,elapsed()):elapsed(),v=timed?score(target,input.value,seconds):practiceScore(target,typedText(true));render();updateHindi();$('progress').style.width=(timed?Math.min(100,seconds/duration*100):Math.min(100,v.typed/v.total*100))+'%';$('wpm').textContent=timed?(assistance.assisted?'—':v.wpm):v.correct;$('accuracy').textContent=v.accuracy+'%';$('time').textContent=timed?Math.max(0,Math.ceil(duration-seconds))+'s':v.errors;input.disabled=true;$('result').hidden=false;$('result-text').textContent=timed?`${assistance.assisted?uiText('Assisted practice (WPM not measured)'):v.wpm+' WPM'} · ${v.accuracy}% ${uiText('accuracy')} · ${v.errors} ${uiText('incorrect characters')}`: `${v.correct} correct graphemes · ${v.accuracy}% accuracy · ${v.errors} errors`;renderDetails($('practice-details'),detailedStats(target,typedText(true),seconds,backspaces,assistance.assisted));if(assistance.assisted){$('save-status').textContent=uiText('Assisted attempt not saved. Restart and type manually for a measured result.');$('restart').focus();return;}if((mode==='words'&&practiceLocale==='en')||mode==='english')recordMisses(target,input.value);trackCompletion(mode,seconds,v);const hist=read(key,[]);const saved=write(key,[historyEntry(mode,Math.round(seconds),{...v,...(timed?{language:practiceLocale}:{})}),...(Array.isArray(hist)?hist:[])].slice(0,100));$('save-status').textContent=saved?uiText('Saved on this device.'):uiText('Browser storage unavailable; result not saved.');$('restart').focus();}
 function reset(newText=true,focus=false){clearInterval(timer);timer=null;started=0;finished=false;previous='';composing=false;tabExit=false;backspaces=0;assistance.reset();if(newText)target=generate();input.value='';input.disabled=false;$('result').hidden=true;prompt.scrollTop=0;updateHindi();render();metrics();if(focus)input.focus();}
 function handle(){if(finished||composing)return;let val=normalize(input.value);if(timed&&val.length>target.length)val=val.slice(0,target.length);if(val!==input.value)input.value=val;if(!started&&val.length){started=performance.now();timer=setInterval(()=>{if(timed&&elapsed()>=duration)finish();else metrics()},100);}if(timed&&started&&elapsed()>=duration){input.value=previous;finish();return;}previous=input.value;if(timed)target=extendWords(target,val.length,timedWords);updateHindi();render();metrics();if(!timed&&started&&(phonetic?normalize(typedText(true))===normalize(target):normalize(input.value).length>=target.length))finish();}
 input.addEventListener('compositionstart',()=>{composing=true});input.addEventListener('compositionend',()=>{composing=false;handle()});input.addEventListener('input',handle);
 input.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!composing)backspaces++;if(e.key==='Escape'){tabExit=true;return}if(e.key==='Tab'&&Object.hasOwn(code,mode)&&!e.shiftKey&&!tabExit){e.preventDefault();input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end');handle();}else tabExit=false;});
 $('restart').onclick=()=>reset(true,true);$('same').onclick=()=>reset(false,true);$('end').onclick=()=>{if(started&&!finished)finish()};
 if(timed){const buttons=[...document.querySelectorAll('[data-duration]')],custom=$('duration-custom'),form=$('duration-form'),minutes=$('duration-minutes'),seconds=$('duration-seconds'),note=$('duration-note'),remember=document.querySelector('.durations').dataset.remember==='true',storage='typingmint.duration.v1';const stored=read(storage,null);if(remember&&validDuration(stored))duration=stored;
 function syncDuration(){for(const b of buttons){const selected=Number(b.dataset.duration)===duration;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))}const isCustom=!PRESET_DURATIONS.includes(duration);custom.classList.toggle('active',isCustom);custom.setAttribute('aria-pressed',String(isCustom));custom.textContent=uiText('Custom')+(isCustom?' · '+durationLabel(duration):'');}
 function closeCustom(){form.hidden=true;custom.setAttribute('aria-expanded','false')}
 function selectDuration(n){if(!validDuration(n))return false;if(n!==duration&&started&&!finished&&!confirm(uiText('Change duration and restart this test?')))return false;const changed=n!==duration;duration=n;if(remember)write(storage,n);syncDuration();closeCustom();if(changed)reset(true,true);else input.focus();return true}
 for(const b of buttons)b.onclick=()=>selectDuration(Number(b.dataset.duration));
 custom.onclick=()=>{if(!form.hidden){closeCustom();return}minutes.value=String(Math.floor(duration/60));seconds.value=String(duration%60);note.textContent=uiText('Choose 10 seconds to 60 minutes.');form.hidden=false;custom.setAttribute('aria-expanded','true');minutes.focus()};
 form.onsubmit=e=>{e.preventDefault();const n=customDuration(minutes.value,seconds.value);if(n===null){note.textContent=uiText('Enter a whole number of minutes and 0–59 seconds, totaling 10 seconds to 60 minutes.');return}selectDuration(n)};
 $('duration-cancel').onclick=()=>{closeCustom();custom.focus()};form.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCustom();custom.focus()}});syncDuration();
 }reset();
}
function showSuggestions(container,input,onSelect,alternativesOnly=false){const options=suggestions(input.value);for(const choice of alternativesOnly?options.slice(1):options){const b=document.createElement('button');b.type='button';b.className='btn';b.lang='hi';b.textContent=choice.hindi;b.addEventListener('click',()=>{if(input.disabled)return;input.value=chooseSuggestion(input.value,choice.roman);onSelect();if(!input.disabled)input.focus();});container.append(b);}}
if(mode==='transliterate'){
 const input=$('roman-input'),out=$('hindi-output'),choices=$('free-suggestions'),status=$('convert-status');
 function refresh(){out.value=transliterate(input.value);choices.replaceChildren();showSuggestions(choices,input,refresh,true);$('free-suggestion-row').hidden=!choices.childElementCount;status.textContent='';}
 input.addEventListener('input',refresh);
 $('copy-hindi').onclick=async()=>{if(!out.value){status.textContent='Enter text first.';return;}try{await navigator.clipboard.writeText(out.value);status.textContent='Copied Hindi text.';}catch{out.focus();out.select();status.textContent='Select Copy in your browser or press Ctrl+C.';}};
 $('download-hindi').onclick=()=>{if(!out.value){status.textContent='Enter text first.';return;}const url=URL.createObjectURL(new Blob([out.value],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='typingmint-hindi.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Download started.';};
 $('clear-hindi').onclick=()=>{input.value='';refresh();input.focus();};refresh();
}
if(mode==='keyboard'){
 const rows=[['Escape','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],['Backquote','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal','Backspace'],['Tab',...'QWERTYUIOP'.split('').map(x=>'Key'+x),'BracketLeft','BracketRight','Backslash'],['CapsLock',...'ASDFGHJKL'.split('').map(x=>'Key'+x),'Semicolon','Quote','Enter'],['ShiftLeft',...'ZXCVBNM'.split('').map(x=>'Key'+x),'Comma','Period','Slash','ShiftRight'],['ControlLeft','MetaLeft','AltLeft','Space','AltRight','MetaRight','ControlRight','ArrowLeft','ArrowUp','ArrowDown','ArrowRight']];
 const map=new Map(),seen=new Set();for(const row of rows){const r=document.createElement('div');r.className='keyrow';for(const c of row){const el=document.createElement('span');el.className='key';el.textContent=c.replace(/^Key|^Digit/,'');r.append(el);map.set(c,el)}$('keyboard').append(r)}
 document.addEventListener('keydown',e=>{if(e.target.matches('button,a,input,textarea'))return;if(!e.ctrlKey&&!e.metaKey&&e.key!=='Tab')e.preventDefault();if(map.has(e.code)){seen.add(e.code);map.get(e.code).classList.add('hit');$('key-count').textContent=seen.size;}$('last-key').textContent=e.code||e.key});$('reset-keys').onclick=()=>{seen.clear();map.forEach(el=>el.classList.remove('hit'));$('key-count').textContent='0';$('last-key').textContent='—';$('keyboard').focus()};
}
if(mode==='calculator'){
 function calc(){const c=$('characters').valueAsNumber,incorrect=$('incorrect').valueAsNumber,seconds=$('seconds').valueAsNumber;if(!Number.isFinite(c)||!Number.isFinite(incorrect)||!Number.isFinite(seconds)||c<0||incorrect<0||incorrect>c||seconds<=0||!Number.isInteger(c)||!Number.isInteger(incorrect)){$('calc-result').textContent='Enter valid whole character counts and a positive duration.';return;}$('calc-result').textContent=`${Math.round((c-incorrect)/5*60/seconds)} WPM · ${Math.round(c/5*60/seconds)} raw WPM · ${c?Math.round((c-incorrect)/c*100):100}% accuracy`;}$('calc-form').addEventListener('submit',e=>{e.preventDefault();calc()});$('calc-form').addEventListener('input',calc);calc();
}
if(mode==='history'){
 function renderHistory(){const h=read(key,[]),body=$('history-body');body.replaceChildren();if(!Array.isArray(h)||!h.length){$('empty').hidden=false;$('history-table').hidden=true;return;}$('empty').hidden=true;$('history-table').hidden=false;for(const item of h){const tr=document.createElement('tr');for(const v of [new Date(item.date).toLocaleString(),item.mode,item.seconds+'s',item.wpm??'—',item.accuracy+'%',item.errors]){const td=document.createElement('td');td.textContent=v;tr.append(td)}body.append(tr)}}$('clear-history').onclick=()=>{if(confirm('Clear all typing results saved on this device?')){write(key,[]);renderHistory()}};renderHistory();
}

initLearning(mode);

initAdvanced(mode);

if(!['paid-certificate','certificate-verify'].includes(mode))initAnalytics();

initGlobal(mode);

initStudio(mode);

initCertificate(mode);
