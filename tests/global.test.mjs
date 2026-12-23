import test from 'node:test';import assert from 'node:assert/strict';import {countries,languages,recommendedLanguages,defaultLanguage,localeCountry,validCountry,showIndianExams,hasSamples,samples,resolveRegion,applyRegionVisibility,priorityLanguages,indiaPriority,internationalPriority,practiceLanguages,practiceDefault,languagePassages,searchCountries} from '../src/global.mjs';import worker from '../src/worker.mjs';
test('249 regions and all 22 scheduled Indian languages plus English',()=>{assert.equal(countries.length,249);for(const code of ['as','bn','brx','doi','gu','hi','kn','ks','kok','mai','ml','mni','mr','ne','or','pa','sa','sat','sd','ta','te','ur','en'])assert.ok(recommendedLanguages('IN').includes(code),code)});
test('locale and country recommendations',()=>{assert.equal(defaultLanguage('JP',['en-US']),'ja');assert.equal(defaultLanguage('CA',['fr-CA']),'fr');assert.ok(recommendedLanguages('DE').includes('de'));assert.equal(localeCountry(['en-IN']),'IN');assert.equal(validCountry('xx'),null);assert.equal(showIndianExams('IN'),true);assert.equal(showIndianExams('US'),false)});
test('starter and custom modes distinct',()=>{assert.ok(hasSamples('ta'));assert.ok(samples.ta.length>20);assert.ok(languages.includes('sat'));assert.equal(hasSamples('sat'),false)});
test('country endpoint only returns country, never city and never caches',async()=>{const res=await worker.fetch({url:'https://typingmint.com/api/country',method:'GET',cf:{country:'IN',city:'Delhi'}},{});assert.deepEqual(await res.json(),{country:'IN'});assert.equal(res.headers.get('Cache-Control'),'private, no-store')});
test('country endpoint missing metadata',async()=>{const res=await worker.fetch({url:'https://typingmint.com/api/country',method:'GET'},{});assert.deepEqual(await res.json(),{country:null})});

test('India-only navigation for all countries and territories',()=>{const elements=Array.from({length:3},()=>({dataset:{regionOnly:'IN'},hidden:true}));for(const code of countries){applyRegionVisibility(elements,code);assert.ok(elements.every(x=>x.hidden===(code!=='IN')),code)}applyRegionVisibility(elements,null);assert.ok(elements.every(x=>x.hidden));});
test('manual country overrides detected country and browser locale',()=>{assert.equal(resolveRegion('IN','US',['ja-JP']),'IN');assert.equal(resolveRegion(null,'DE',['en-US']),'DE');assert.equal(resolveRegion(null,null,['ta-IN']),'IN');assert.equal(resolveRegion('XX',null,['xx']),'US')});
test('all region recommendations have valid default language and English fallback',()=>{for(const code of countries){const rec=recommendedLanguages(code);assert.ok(rec.includes('en'),code);assert.ok(rec.includes(defaultLanguage(code,['en-US'])),code);assert.ok(rec.every(l=>languages.includes(l)),code)}});

test('curated rollout has exactly 24 languages, 12 in each group',()=>{assert.equal(indiaPriority.length,12);assert.equal(internationalPriority.length,12);assert.equal(new Set(priorityLanguages).size,24);assert.deepEqual(practiceLanguages('IN'),indiaPriority);assert.ok(!priorityLanguages.includes('sat'));for(const code of priorityLanguages)assert.equal(languagePassages(code).length,3,code);assert.equal(languagePassages('zh','traditional').length,3);assert.deepEqual(languagePassages('custom'),[])});
test('all regions recommend only curated languages and valid default',()=>{for(const country of countries){const list=practiceLanguages(country);assert.ok(list.includes('en'));assert.ok(list.every(x=>priorityLanguages.includes(x)));assert.ok(list.includes(practiceDefault(country,['en-US'])))}assert.equal(practiceDefault('JP',['en-US']),'ja');assert.equal(practiceDefault('TW',['en-US']),'zh');assert.equal(practiceDefault('DE',['en-US']),'de');assert.equal(practiceDefault('IS',['en-US']),'en')});
test('country search is compact until searched and supports codes and aliases',()=>{assert.ok(searchCountries('', 'IN').length<=13);assert.equal(searchCountries('JP')[0],'JP');assert.equal(searchCountries('Japan')[0],'JP');assert.ok(searchCountries('usa').includes('US'));assert.ok(searchCountries('uk').includes('GB'));assert.ok(searchCountries('Bhutan').includes('BT'));assert.deepEqual(searchCountries('zzzzzzzz'),[])});

test('country default is detected without blocking, cached for navigation, and never overrides a manual choice',async t=>{
 const {initGlobal}=await import('../src/global-ui.mjs');
 const items=new Map(), events=[];
 const el=id=>{if(!items.has(id))items.set(id,{dataset:{},setAttribute(){},addEventListener(){}});return items.get(id);};
 const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};};
 // All controls needed by initGlobal('account') except optional homepage elements.
 let resolveFetch,requests=0;
 const local=storage(),session=storage();
 const globals={
  document:{documentElement:{lang:'en'},getElementById:id=>id==='home-language'?null:el(id),querySelectorAll:()=>[],dispatchEvent:e=>events.push(e.detail.country)},
  location:{pathname:'/my-practice/'},navigator:{languages:['en-US']},localStorage:local,sessionStorage:session,
  window:{addEventListener(){}},fetch:()=>{requests++;return new Promise(resolve=>{resolveFetch=resolve;});}
 };
 for(const [k,v] of Object.entries(globals)){const original=Object.getOwnPropertyDescriptor(globalThis,k);t.after(()=>original?Object.defineProperty(globalThis,k,original):delete globalThis[k]);Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});}
 await initGlobal('account');
 assert.equal(el('site-country').dataset.country,'US');
 assert.equal(requests,1);
 resolveFetch(Response.json({country:'IN'}));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(el('site-country').dataset.country,'IN');
 assert.equal(session.getItem('typingmint.region.v1'),'IN');
 await initGlobal('account');
 assert.equal(el('site-country').dataset.country,'IN');
 assert.equal(requests,1);
 local.setItem('typingmint.region.v1','US');
 await initGlobal('account');
 assert.equal(el('site-country').dataset.country,'US');
 assert.equal(requests,1);
 assert.deepEqual(events,['US','IN','IN','US']);
});
