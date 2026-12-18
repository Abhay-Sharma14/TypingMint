import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,languageNames,examText,regionalPractice} from '../src/advanced.mjs';
import {examCountries,examProfileIds,examPageResources} from '../src/exam-benchmarks.mjs';
import {readFileSync} from 'node:fs';
import {extraWidget} from '../src/advanced-view.mjs';
test('Recruitment practice profiles default to English and expose valid language names',()=>{
 for(const p of Object.values(profiles)){assert.equal(p.langs[0],'en');for(const lang of p.langs)assert.ok(languageNames[lang]);}
 assert.deepEqual(profiles.cgl.langs,['en']);assert.deepEqual(profiles.ca_admin.langs,['en','fr']);assert.equal(languageNames.fr,'Français');assert.ok(examText('ca_admin','fr').length>100);
});
test('regional practice produces nonempty bounded passages and rejects unsupported languages',()=>{
 for(const [id,state,lang] of regionalPractice){assert.ok(examText(id,lang).length>100,state);assert.ok(examText(id,lang).length<=profiles[id].length);assert.match(profiles[id].note,/not a verified exam format/);}
 assert.equal(examText('cgl','hi'),'');
 assert.equal(examText('missing','en'),'');
});
test('exam UI exposes free practice and only country-specific profiles',()=>{
 const union=new Set();
 for(const country of Object.keys(examCountries)){
  const html=extraWidget({mode:'exam',examPreset:'country='+country});
  assert.match(html,/100% free/);assert.ok(html.includes('value="'+country+'" selected'));
  const options=html.match(/<select id="exam-profile"[^>]*>(.*?)<\/select>/s)[1];
  const actual=[...options.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(actual,examProfileIds(country,profiles));actual.forEach(id=>union.add(id));
 }
 for(const id of Object.keys(profiles).filter(id=>id!=='general'))assert.ok(union.has(id),id);
});
test('exam resources are scoped and have no India links outside India',()=>{
 const india=examPageResources('IN');assert.equal(india.strictLabel,'Real Exam Mode (TCS/NTA) · No corrections, fixed practice timer');assert.equal(india.explore.href,'/hindi-keyboard-practice/');assert.ok(india.references.some(r=>r.href.includes('cpct.mp.gov.in')));
 for(const country of ['US','GB','CA','AU','PH','GLOBAL','DE',undefined]){
  const resources=examPageResources(country);
  assert.equal(resources.strictLabel,'Strict Exam Mode · No corrections, fixed timer');assert.equal(resources.explore.title,'Touch Typing Lessons');assert.equal(resources.explore.href,'/typing-lessons/');
  assert.doesNotMatch(JSON.stringify(resources),/TCS|NTA|Hindi|CPCT|Remington|Tamil Nadu|gov\.in|keyman/);
  if(country==='US'){assert.ok(resources.references.some(r=>r.href.startsWith('https://help.usajobs.gov/')));assert.ok(resources.references.some(r=>r.href.startsWith('https://about.usps.com/')));assert.match(resources.keyboardTip,/10-key/);}
  else assert.ok(resources.references.every(r=>r.href.startsWith('/')));
 }
});
test('generic, localized and US SEO exam pages are India-safe before hydration; India SEO retains references',()=>{
 const read=route=>readFileSync(new URL('../dist/'+route+'/index.html',import.meta.url),'utf8');
 for(const route of ['exam-typing-practice','de/exam-typing-practice','hi/exam-typing-practice','usps-data-entry-practice-test','california-civil-service-typing-test']){
  const main=read(route).split('<main')[1].split('</main>')[0];assert.doesNotMatch(main,/TCS\/NTA|SSC CGL|RRB NTPC|MP CPCT|Hindi Typewriter|Remington GAIL|Tamil Nadu|hindi-keyboard-practice|cpct\.mp\.gov\.in/);
  assert.match(main,/Strict Exam Mode · No corrections, fixed timer/);assert.match(main,/id="exam-explore-first" href="\/typing-lessons\/"/);assert.match(main,/class="metrics india-hud exam-hud"/);assert.match(main,/id="exam-reference-links"/);
 }
 const india=read('ssc-cgl-dest-typing-test').split('<main')[1].split('</main>')[0];assert.match(india,/Real Exam Mode \(TCS\/NTA\)/);assert.match(india,/Hindi Typewriter Drills/);assert.match(india,/Remington GAIL/);
 assert.match(read('govt-exam-typing'),/location\.replace\("\/exam-typing-practice\/"\+location\.search\+location\.hash\)/);
});
