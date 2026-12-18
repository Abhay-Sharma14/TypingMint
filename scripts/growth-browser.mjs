import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
const base='http://127.0.0.1:4181',server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'4181'},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break;}catch{}await sleep(100)}
 browser=await chromium.launch({headless:true,...(process.env.TYPINGMINT_CHROMIUM?{executablePath:process.env.TYPINGMINT_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/typing-challenge/#challenge=1.42.45.99');
 await page.locator('#challenge-prompt span').first().waitFor();const prompt=await page.locator('#challenge-prompt').textContent();
 assert.match(await page.locator('#challenge-opponent').textContent(),/45 WPM/);
 await page.reload();await page.locator('#challenge-prompt span').first().waitFor();assert.equal(await page.locator('#challenge-prompt').textContent(),prompt);
 await page.clock.install();await page.locator('#challenge-input').pressSequentially(prompt.slice(0,35));await page.clock.fastForward(61000);await page.locator('#challenge-result').waitFor();
 assert.equal(await page.locator('#challenge-share').isEnabled(),true);
 assert.match(await page.locator('#challenge-result-text').textContent(),/WPM/);
 const download=page.waitForEvent('download');await page.locator('#challenge-image').click();assert.equal((await download).suggestedFilename(),'TypingMint-scorecard.png');
 await page.locator('#challenge-reset').click();await page.locator('#challenge-input').evaluate(el=>{el.dispatchEvent(new Event('paste',{bubbles:true}));el.value='test';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.clock.fastForward(61000);await page.locator('#challenge-result').waitFor();assert.equal(await page.locator('#challenge-share').isDisabled(),true);
 await page.route('**/api/account/config',r=>r.fulfill({json:{enabled:false,siteKey:null}}));await page.route('**/api/account/session',r=>r.fulfill({status:503,json:{error:'Unavailable'}}));
 await page.goto(base+'/account/');await page.waitForFunction(()=>document.getElementById('account-sync-status').textContent.includes('not available'));assert.ok(await page.getByText('Continue as guest').isVisible());
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});await page.goto(base+'/');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);}
 assert.deepEqual(errors,[]);console.log('Growth browser scenarios passed.');
}finally{await browser?.close();server.kill();}
