import {countries,languages,validCountry,localeCountry,recommendedLanguages,defaultLanguage,showIndianExams,nameFor,hasSamples,samples,resolveRegion,applyRegionVisibility} from './global.mjs';
import {practiceScore,graphemes,normalize,historyEntry} from './engine.mjs';
import {practiceInput} from './assisted.mjs';
import {trackCompletion} from './analytics.mjs';
const $=id=>document.getElementById(id),key='typingmint.region.v1';
function read(session=false){try{return (session?sessionStorage:localStorage).getItem(key)}catch{return null}}
function write(v,session=false){try{(session?sessionStorage:localStorage).setItem(key,v)}catch{}}
function opt(code,type){const o=document.createElement('option');o.value=code;o.textContent=nameFor(code,type);return o}
function regionOptions(el){el.replaceChildren(...[...countries].sort((a,b)=>nameFor(a,'region').localeCompare(nameFor(b,'region'))).map(x=>opt(x,'region')))}
const locales=()=>navigator.languages||[navigator.language];
export function initGlobal(mode){
 const header=$('site-country');if(!header)return;
 const saved=validCountry(read()),cached=validCountry(read(true));let country=resolveRegion(saved,cached,locales()),manual=!!saved,apply=()=>{},interacted=false;
 regionOptions(header);
 function update(next){country=validCountry(next)||country;header.value=country;applyRegionVisibility(document.querySelectorAll('[data-region-only]'),country);for(const el of document.querySelectorAll('main a[href="/exam-typing-practice/"]'))el.hidden=!showIndianExams(country);apply(country)}
 function choose(next){manual=true;write(next);update(next)}
 header.onchange=()=>choose(header.value);
 if(mode==='global'){
  const region=$('global-country'),lang=$('global-language'),input=$('global-input'),prompt=$('global-prompt'),source=$('global-source'),assistance=practiceInput(input);
  let target='',selected='',start=null,done=false,composing=false;regionOptions(region);
  function draw(){const expected=graphemes(normalize(target)),typed=graphemes(normalize(input.value)),v=practiceScore(target,input.value),frag=document.createDocumentFragment();const from=Math.max(0,typed.length-80),to=Math.min(expected.length,typed.length+400);for(let i=from;i<to;i++){const span=document.createElement('span');span.textContent=expected[i];span.className=i<typed.length?(expected[i]===typed[i]?'correct':'wrong'):i===typed.length?'cursor':'';frag.append(span)}prompt.replaceChildren(frag);$('global-correct').textContent=v.correct;$('global-accuracy').textContent=v.accuracy+'%';$('global-errors').textContent=v.errors;return v}
  function reset(text){target=text;start=null;done=false;composing=false;assistance.reset();input.value='';input.disabled=!target;$('global-finish').disabled=!target;$('global-reset').disabled=!target;$('global-result').hidden=true;for(const el of [input,prompt,source])el.lang=selected||'en';draw();if(!target)prompt.textContent='Add a custom passage to begin.'}
  function load(){selected=lang.value;source.value='';$('global-sample').disabled=!hasSamples(selected);$('global-note').textContent=hasSamples(selected)?'Starter sample available; native-language review pending.':'Custom text mode: add your own passage in this language.';reset(samples[selected]||'')}
  apply=(next)=>{region.value=next;const rec=recommendedLanguages(next);lang.replaceChildren();for(const [label,list] of [['Recommended for your region',rec],['Other languages',languages.filter(x=>!rec.includes(x)).sort((a,b)=>nameFor(a).localeCompare(nameFor(b)))]]){const group=document.createElement('optgroup');group.label=label;for(const code of list){const o=opt(code,'language');if(!hasSamples(code))o.textContent+=' (custom text)';group.append(o)}lang.append(group)}lang.value=defaultLanguage(next,locales());$('global-india').hidden=!showIndianExams(next);load()};
  region.onchange=()=>choose(region.value);lang.onchange=()=>{interacted=true;load()};source.oninput=()=>{interacted=true};
  $('global-custom').onclick=()=>{interacted=true;const text=source.value.trim();if(text){reset(text);input.focus()}else $('global-note').textContent='Enter a custom passage first.'};
  $('global-sample').onclick=()=>{interacted=true;if(hasSamples(selected)){reset(samples[selected]);input.focus()}};
  $('global-reset').onclick=()=>{reset(target);if(target)input.focus()};
  function finish(){if(start===null||done||composing)return;done=true;const m=draw(),seconds=Math.round((performance.now()-start)/1000);input.disabled=true;$('global-finish').disabled=true;$('global-result').hidden=false;let message=m.correct+' correct · '+m.accuracy+'% accuracy · '+m.errors+' errors.';if(!assistance.assisted){try{const h=JSON.parse(localStorage.getItem('typingmint.history.v1')||'[]');localStorage.setItem('typingmint.history.v1',JSON.stringify([historyEntry('global',seconds,m),...(Array.isArray(h)?h:[])].slice(0,100)));message+=' Saved on this device.'}catch{message+=' Result not saved.'}trackCompletion('global',seconds,m)}else message+=' Assisted attempt not saved.';$('global-result').textContent=message}
  function handle(){interacted=true;if(done||composing||!target)return;if(start===null&&input.value)start=performance.now();const v=draw();if(start!==null&&v.typed>=v.total)finish()}
  input.addEventListener('compositionstart',()=>{interacted=true;composing=true});input.addEventListener('compositionend',()=>{composing=false;handle()});input.addEventListener('input',handle);$('global-finish').onclick=finish;
 }
 update(country);
 if(!manual&&!cached){fetch('/api/country',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(data=>{const detected=validCountry(data?.country);if(detected&&!manual){write(detected,true);if(detected!==country&&!interacted)update(detected)}}).catch(()=>{})}
}
