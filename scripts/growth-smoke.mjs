import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const port=4181,base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}await sleep(100)}
 browser=await chromium.launch({headless:true,...(process.env.TYPINGMINT_CHROMIUM?{executablePath:process.env.TYPINGMINT_CHROMIUM}:{})});
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write'],viewport:{width:390,height:844}}),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/1-minute-typing-test/');await page.locator('#prompt .cursor').waitFor();
 const sample=(await page.locator('#prompt').innerText()).slice(0,30);await page.clock.install();await page.locator('#typing-input').pressSequentially(sample);await page.clock.fastForward(61000);await page.locator('#growth-result-actions').waitFor();const path=new URL(await page.locator('#growth-result-actions a').getAttribute('href')).pathname;assert.match(path,/^\/challenge\/2\./);
 await page.goto(base+path);await page.locator('#challenge-prompt .cursor').waitFor();assert.equal((await page.locator('#challenge-prompt').innerText()).slice(0,30),sample);assert.match(await page.locator('#challenge-opponent').innerText(),/Can you beat/);
 await page.goto(base+'/ssc-cgl-dest-typing-test/');await page.locator('#exam-profile option[value=cgl]').waitFor({state:'attached'});assert.equal(await page.locator('#exam-profile').inputValue(),'cgl');await page.locator('#exam-strict').check();await page.locator('#extra-start').click();await page.locator('#extra-input').pressSequentially('abc');await page.locator('#extra-input').press('Backspace');assert.equal(await page.locator('#extra-input').inputValue(),'abc');assert.equal(await page.locator('#extra-prompt .correct,#extra-prompt .wrong').count(),0);assert.ok(await page.locator('#exam-profile').isDisabled());assert.match(await page.locator('#exam-keys').innerText(),/3 \/ 2,000 Keys/);await page.clock.fastForward(901000);await page.locator('#exam-error-report').waitFor();
 for(const [path,profile,lang] of [['/mp-cpct-typing-test-hindi/','cpct','hi'],['/usps-data-entry-practice-test/','us_postal','en'],['/california-civil-service-typing-test/','us_state','en']]){await page.goto(base+path);await page.locator('#exam-profile option[value='+profile+']').waitFor({state:'attached'});assert.equal(await page.locator('#exam-profile').inputValue(),profile);assert.equal(await page.locator('#exam-language').inputValue(),lang);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));}
 assert.deepEqual(errors,[]);console.log('Growth browser smoke passed');
}finally{await browser?.close();server.kill();}
