import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {pages} from '../src/data.mjs';
let chromium;
try {({chromium}=await import('playwright'));}catch{console.error('Install browser test tooling: npm install --no-save --package-lock=false playwright && npx playwright install chromium');process.exit(1);}
const base='http://127.0.0.1:4175',server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'4175',TYPINGMINT_COUNTRY:'IN'},stdio:'inherit'});
let browser,passed=0;
try{
 let ready=false;for(let i=0;i<50;i++){try{const r=await fetch(base);if(r.ok){ready=true;break}}catch{}await sleep(100);}
 assert.ok(ready,'Local test server failed to start');
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'en-US'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const chooseRegion=async (p,code)=>{await p.locator('#site-country').click();await p.locator('#region-search').fill(code);await p.locator('#region-results [data-country="'+code+'"]').click();};
 const go=async path=>{const res=await page.goto(base+path);assert.equal(res.status(),200,path);await page.locator('h1').waitFor();};
 await go('/');await page.waitForFunction(()=>document.getElementById('site-country').value==='IN');assert.equal(await page.locator('header [data-region-only="IN"]:visible').count(),1);await chooseRegion(page,'US');assert.equal(await page.locator('header [data-region-only="IN"]:visible').count(),0);await page.reload();assert.equal(await page.locator('#site-country').getAttribute('data-country'),'US');assert.equal(await page.locator('header [data-region-only="IN"]:visible').count(),0);await chooseRegion(page,'IN');assert.equal(await page.locator('header [data-region-only="IN"]:visible').count(),1);passed++;
 for(const width of [320,360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of [...pages.map(p=>p.slug?'/'+p.slug+'/':'/'),'/about/','/privacy/','/terms/','/contact/']){
   await go(path);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert.equal(overflow,false,path+' horizontal overflow at '+width);passed++;
  }
 }
 // Force the production-only consent markup visible locally to test its layout without loading GA.
 for(const width of [320,360,390,768,1440]){
  await page.setViewportSize({width,height:700});await go('/about/');
  await page.evaluate(()=>{document.getElementById('analytics-choice').hidden=false;document.getElementById('analytics-settings').hidden=false;});
  const layout=await page.evaluate(()=>{const a=document.getElementById('analytics-choice').getBoundingClientRect(),f=document.querySelector('footer').getBoundingClientRect(),links=[...document.querySelectorAll('.footer-links a,.footer-links button')].map(x=>x.getBoundingClientRect());return {separate:a.bottom<=f.top+1,within:links.every(x=>x.left>=-1&&x.right<=innerWidth+1),overflow:document.documentElement.scrollWidth>innerWidth+2};});
  assert.equal(layout.separate,true,'Consent overlaps footer at '+width);assert.equal(layout.within,true,'Footer links overflow at '+width);assert.equal(layout.overflow,false,'Consent causes overflow at '+width);passed++;
 }
 await page.setViewportSize({width:1440,height:900});
 await go('/');const target=await page.locator('#prompt').innerText();await page.locator('#typing-input').pressSequentially(target.slice(0,20));assert.equal(await page.locator('#accuracy').innerText(),'100%');await page.locator('#end').click();assert.equal(await page.locator('#result').isVisible(),true);await page.locator('#restart').click();assert.equal(await page.locator('#typing-input').inputValue(),'');passed++;
 await go('/');const before=await page.evaluate(()=>localStorage.getItem('typingmint.history.v1'));const pasteAllowed=await page.locator('#typing-input').evaluate(el=>el.dispatchEvent(new Event('paste',{bubbles:true,cancelable:true})));assert.equal(pasteAllowed,true);await page.locator('#typing-input').fill('test');await page.locator('#end').click();assert.ok((await page.locator('#save-status').innerText()).includes('not saved'));assert.equal(await page.evaluate(()=>localStorage.getItem('typingmint.history.v1')),before);await page.locator('#restart').click();assert.equal(await page.locator('.assisted-notice').isVisible(),false);passed++;
 await go('/hindi-typing-practice/');await page.locator('#typing-input').pressSequentially('niyamit abhyas ');assert.equal(await page.locator('#hindi-preview').innerText(),'नियमित अभ्यास');assert.equal(await page.locator('#accuracy').innerText(),'100%');await page.locator('#hindi-mode').selectOption('unicode');assert.equal(await page.locator('#typing-input').inputValue(),'');passed++;
 await go('/english-to-hindi-typing/');await page.locator('#roman-input').fill('namaste mera naam');assert.equal(await page.locator('#hindi-output').inputValue(),'नमस्ते मेरा नाम');await page.locator('#clear-hindi').click();assert.equal(await page.locator('#hindi-output').inputValue(),'');passed++;
 await go('/typing-lessons/');const lesson=await page.locator('#learn-prompt').innerText();await page.locator('#learn-input').pressSequentially(lesson);assert.ok((await page.locator('#learn-result').innerText()).includes('Lesson complete'));await go('/typing-progress/');assert.ok((await page.locator('#progress-stats').innerText()).includes('1/12'));passed++;
 await go('/wpm-calculator/');assert.ok((await page.locator('#calc-result').innerText()).includes('48 WPM'));passed++;
 await go('/exam-typing-practice/');await page.locator('#exam-profile').selectOption('rrb');await page.locator('#exam-language').selectOption('hi');assert.equal(await page.locator('#extra-speed-label').innerText(),'Correct graphemes');await page.locator('#extra-start').click();await page.locator('#extra-input').pressSequentially('abc');await page.locator('#extra-finish').click();assert.equal(await page.locator('#extra-result').isVisible(),true);passed++;
 await go('/typing-accuracy-game/');await page.locator('#quest-start').click();await page.locator('#quest-input').fill(await page.locator('#quest-prompt').innerText());await page.locator('#quest-submit').click();assert.equal(await page.locator('#quest-count').innerText(),'1 / 10');passed++;
 await go('/about/');await page.locator('#theme').click();await page.reload();assert.equal(await page.locator('body').getAttribute('data-theme'),'dark');const footer=await page.locator('footer').boundingBox();assert.ok(Math.abs(footer.y+footer.height-900)<4,'Short page footer not at viewport bottom');passed++;
 await go('/multilingual-typing-practice/');await chooseRegion(page,'IN');assert.equal(await page.locator('#global-country').getAttribute('value'),'IN');assert.equal(await page.locator('#global-india').isVisible(),true);assert.equal(await page.locator('#global-language option').count(),25);await page.locator('#global-language').selectOption('ta');assert.match(await page.locator('#global-prompt').innerText(),/[\u0b80-\u0bff]/);await page.locator('#global-source').fill('வணக்கம்');await page.locator('#global-custom').click();assert.equal(await page.locator('#global-prompt').innerText(),'வணக்கம்');await page.locator('#global-input').fill('வணக்கம்');assert.ok((await page.locator('#global-result').innerText()).includes('100% accuracy'));await chooseRegion(page,'JP');assert.equal(await page.locator('header [data-region-only="IN"]:visible').count(),0);assert.equal(await page.locator('#global-language').inputValue(),'ja');assert.equal(await page.locator('#global-india').isVisible(),false);await page.locator('#global-language').selectOption('custom');assert.equal(await page.locator('#global-input').isDisabled(),true);assert.ok((await page.locator('#global-note').innerText()).includes('Custom text mode'));await page.reload();assert.equal(await page.locator('#site-country').getAttribute('data-country'),'JP');passed++;
 // Simulate detected region independently of browser locale and manual choice.
 for(const [country,language] of [['US','en'],['DE','de'],['FR','fr'],['JP','ja'],['BR','pt'],['SA','ar'],['KR','ko'],['IN','hi']]){
  const ctx=await browser.newContext({viewport:{width:360,height:800},locale:'en-US'});
  await ctx.route('**/api/country',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({country})}));
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/multilingual-typing-practice/');await p.waitForFunction(({country,language})=>document.getElementById('site-country').value===country&&document.getElementById('global-language').value===language,{country,language});
  assert.equal(await p.locator('header [data-region-only="IN"]:visible').count(),country==='IN'?1:0);
  assert.equal(await p.locator('#global-india').isVisible(),country==='IN');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,country+' mobile overflow');
  await ctx.close();passed++;
 }
 await go('/');await chooseRegion(page,'IN');await page.locator('#home-language').selectOption('te');await page.locator('#home-language-open').click();await page.waitForURL('**/multilingual-typing-practice/?lang=te');assert.equal(await page.locator('#global-language').inputValue(),'te');const first=await page.locator('#global-prompt').innerText();await page.locator('#global-sample').click();assert.notEqual(await page.locator('#global-prompt').innerText(),first);await page.locator('#global-language').selectOption('zh');await page.locator('#global-script').selectOption('traditional');assert.match(await page.locator('#global-prompt').innerText(),/練習/);passed++;
 await go('/language-typing-studio/');await page.locator('#studio-lang').selectOption('ta');await page.locator('#studio-roman').fill('vanakkam nandri');assert.equal(await page.locator('#studio-output').inputValue(),'வணக்கம் நன்றி');await page.locator('#studio-lang').selectOption('te');await page.locator('#studio-clear').click();await page.locator('#studio-roman').fill('namaskaram');assert.equal(await page.locator('#studio-output').inputValue(),'నమస్కారం');passed++;
 await go('/online-keyboards/');await page.locator('#studio-lang').selectOption('de');await page.getByRole('button',{name:'Insert ä',exact:true}).click();assert.equal(await page.locator('#studio-output').inputValue(),'ä');await page.locator('#studio-delete').click();assert.equal(await page.locator('#studio-output').inputValue(),'');passed++;
 await go('/kruti-dev-unicode-converter/');await page.locator('#font-input').fill('Hkkjr');await page.locator('#font-convert').click();await page.waitForFunction(()=>document.getElementById('font-output').value==='भारत');await page.locator('#font-swap').click();await page.waitForFunction(()=>document.getElementById('font-output').value==='Hkkjr');passed++;
 await go('/exam-typing-practice/');await page.locator('#exam-profile').selectOption('regional');await page.locator('#exam-language').selectOption('ta');await page.locator('#regional-exam-text').fill('வணக்கம்');await page.locator('#extra-start').click();await page.locator('#extra-input').fill('வணக்கம்');assert.equal(await page.locator('#extra-details').isVisible(),true);assert.match(await page.locator('#extra-result').innerText(),/100% accuracy/);passed++;
 const missing=await fetch(base+'/not-a-real-tool/');assert.equal(missing.status,404);assert.deepEqual(errors,[]);passed++;
 console.log('Browser smoke checks passed: '+passed);
}catch(error){console.error(error);process.exitCode=1;}finally{if(browser)await browser.close();server.kill();if(server.exitCode===null&&server.signalCode===null)await Promise.race([once(server,'exit'),sleep(1500)]);}
