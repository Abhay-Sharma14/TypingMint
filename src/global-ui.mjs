import {websiteLanguages,localeFromPath,localePath,basePath,uiText,displayName} from './i18n.mjs';
import {flagPath,languageFlag,languageName,practiceHref} from './picker.mjs';
import {createRegionalTest} from './regional-test-ui.mjs';
import {regionalDrill} from './regional.mjs';
import {detailedStats,renderDetails} from './practice-stats.mjs';
import {countryLanguages,validCountry,showIndianExams,nameFor,resolveRegion,applyRegionVisibility,priorityLanguages,practiceLanguages,practiceDefault,languagePassages,flagFor,searchCountries} from './global.mjs';
import {practiceScore,graphemes,normalize,historyEntry} from './engine.mjs';
import {practiceInput} from './assisted.mjs';
import {trackCompletion} from './analytics.mjs';
const $=id=>document.getElementById(id),key='typingmint.region.v1';
function read(session=false){try{return (session?sessionStorage:localStorage).getItem(key)}catch{return null}}
function write(v,session=false){try{(session?sessionStorage:localStorage).setItem(key,v)}catch{}}
function opt(code,type){const o=document.createElement('option');o.value=code;o.textContent=displayName(code,type,document.documentElement.lang);return o}
function fillLanguages(el,country){const rec=practiceLanguages(country);el.replaceChildren();for(const [label,list] of [['Recommended for your region',rec],['Other priority languages',priorityLanguages.filter(x=>!rec.includes(x))]]){if(!list.length)continue;const group=document.createElement('optgroup');group.label=uiText(label);for(const code of list)group.append(opt(code,'language'));el.append(group)}}
function flagImage(src){const img=document.createElement('img');img.src=src;img.alt='';img.width=25;img.height=19;img.className='picker-flag';img.loading='lazy';return img}
function createRegionPicker(header,choose,getCountry){
 const dialog=$('region-dialog'),toolDialog=$('tool-region-dialog'),results=$('region-results'),list=$('picker-website-list');
 const locale=localeFromPath(location.pathname),flags={en:'GB',hi:'IN',bn:'IN',de:'DE'};
 $('site-country-flag').src=flagPath(flags[locale]||'GB');$('site-country-label').textContent=websiteLanguages[locale];header.title=uiText('Website language');header.setAttribute('aria-label',uiText('Website language')+' · '+websiteLanguages[locale]);
 function closeOnOutside(d){d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})}
 header.onclick=()=>{if(dialog.open)return;list.replaceChildren();
 const heading=label=>{const h=document.createElement('p');h.className='language-menu-heading';h.textContent=uiText(label);list.append(h)};
 function item(code,name,href,flag,current=false){const a=document.createElement('a');a.className='region-option';a.lang=code;a.href=href;a.append(flagImage(flagPath(flag)),document.createTextNode(name));if(current){a.setAttribute('aria-current','true');const mark=document.createElement('span');mark.className='language-selected';mark.textContent='✓';a.append(mark)}list.append(a);return a}
 heading('Website language');for(const [code,name] of Object.entries(websiteLanguages)){const base=basePath(location.pathname),target=localePath(code,base);item(code,name,code!=='en'&&target===base?localePath(code,'/'):target+location.search,flags[code]||'GB',code===locale)}
 heading('Indian typing practice');for(const [code,name] of Object.entries({hi:'हिन्दी',bn:'বাংলা',ta:'தமிழ்',te:'తెలుగు',mr:'मराठी',gu:'ગુજરાતી',pa:'ਪੰਜਾਬੀ',kn:'ಕನ್ನಡ',ml:'മലയാളം',or:'ଓଡ଼ିଆ',as:'অসমীয়া',ur:'اردو'})){item(code,name,'/exam-typing-practice/?profile=regional&lang='+code,'IN')}
 const note=document.createElement('p');note.className='hint language-menu-note';note.textContent=uiText('Regional practice opens in English until website translations are ready.');list.append(note);
 dialog.showModal();header.setAttribute('aria-expanded','true');list.querySelector('[aria-current]')?.focus()};

 $('region-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{header.setAttribute('aria-expanded','false');header.focus()});closeOnOutside(dialog);
 let trigger=null;$('tool-region-close').onclick=()=>toolDialog.close();toolDialog.addEventListener('close',()=>trigger?.focus());closeOnOutside(toolDialog);
 return (region=false,from=header)=>{if(!region){header.click();return}if(toolDialog.open)return;trigger=from;results.replaceChildren();for(const code of ['IN','US','GB','CA','AU','DE','FR','ES','BR','JP','KR','CN','SA','AE','IT','ID','TR','RU','BD']){const b=document.createElement('button');b.type='button';b.className='region-option';b.dataset.country=code;b.append(flagImage(flagPath(code)),document.createTextNode(displayName(code,'region',document.documentElement.lang)));b.setAttribute('aria-pressed',String(code===getCountry()));b.onclick=()=>{choose(code);toolDialog.close()};results.append(b)}toolDialog.showModal();results.querySelector('[aria-pressed="true"]')?.focus()};
}
 
const locales=()=>navigator.languages||[navigator.language];
export function initGlobal(mode){
 const header=$('site-country');if(!header)return;
 const saved=validCountry(read()),cached=validCountry(read(true));let country=resolveRegion(saved,cached,locales()),manual=!!saved,apply=()=>{},interacted=false;
 const openPicker=createRegionPicker(header,choose,()=>country);
 function update(next){country=validCountry(next)||country;header.value=country;header.dataset.country=country;applyRegionVisibility(document.querySelectorAll('[data-region-only]'),country);for(const el of document.querySelectorAll('main a[href="/exam-typing-practice/"],main a[href$="/exam-typing-practice/"]'))el.hidden=!showIndianExams(country);apply(country);document.dispatchEvent(new CustomEvent('typingmint:regionchange',{detail:{country}}))}
 function choose(next){manual=true;write(next);if(next!==country)update(next);}
 const home=$('home-language');if(home){apply=next=>{fillLanguages(home,next);home.value=practiceDefault(next,locales())};home.onchange=()=>{interacted=true};$('home-language-open').onclick=()=>{location.href=home.value==='hi'?'/hindi-typing-practice/':'/multilingual-typing-practice/?lang='+encodeURIComponent(home.value)}}
 if(mode==='global'){
 const region=$('global-country'),lang=$('global-language'),source=$('global-source'),script=$('global-script'),drill=$('global-drill'),test=createRegionalTest(false,()=>{interacted=true});let selected='',passageIndex=0,initialLanguage=new URLSearchParams(location.search).get('lang'),applied=false;region.onclick=()=>openPicker(true,region);
 const passages=()=>regionalDrill(selected,drill.value,script.value);
 function load(){selected=lang.value;source.value='';passageIndex=0;$('global-script-label').hidden=selected!=='zh';const p=passages();$('global-sample').disabled=!p.length;$('global-custom-panel').open=!p.length;$('global-note').textContent=p.length?'Choose a duration and input method. Starter passages may need native-language review.':'Custom text mode: add your own passage in any language.';test.load(selected,p,{script:script.value})}
 apply=next=>{region.value=next;region.replaceChildren(flagImage(flagPath(next)),document.createTextNode(nameFor(next,'region')+' ▾'));fillLanguages(lang,next);if(applied&&interacted){lang.value=selected;$('global-india').hidden=!showIndianExams(next);return}lang.value=priorityLanguages.includes(initialLanguage)?initialLanguage:practiceDefault(next,locales());script.value=['TW','HK','MO'].includes(next)?'traditional':'simplified';$('global-india').hidden=!showIndianExams(next);applied=true;load()};
 lang.onchange=()=>{if(!test.canReset()){lang.value=selected;return}interacted=true;initialLanguage=null;load()};let oldScript=script.value,oldDrill=drill.value;script.onfocus=()=>oldScript=script.value;drill.onfocus=()=>oldDrill=drill.value;script.onchange=()=>{if(!test.canReset()){script.value=oldScript;return}interacted=true;load()};drill.onchange=()=>{if(!test.canReset()){drill.value=oldDrill;return}interacted=true;load()};source.oninput=()=>{interacted=true};
 $('global-custom').onclick=()=>{interacted=true;const text=source.value.trim();if(text&&test.canReset()){test.load(selected,passages(),{script:script.value,customText:text,method:'unicode'});$('global-input').focus()}else if(!text)$('global-note').textContent='Enter a custom passage first.'};$('global-sample').onclick=()=>{const p=passages();if(p.length&&test.canReset()){interacted=true;passageIndex=(passageIndex+1)%p.length;test.load(selected,p,{script:script.value,index:passageIndex});$('global-input').focus()}};
 }

 update(country);
 if(!manual&&!cached){fetch('/api/country',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(data=>{const detected=validCountry(data?.country);if(detected&&!manual){write(detected,true);if(detected!==country&&!interacted)update(detected)}}).catch(()=>{})}
}
