import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initLegal} from '../src/legal-ui.mjs';

test('certificate hero and FAQ use the selected price and keep direct assessment entry',t=>{
 const html=readFileSync(new URL('../dist/certificate-assessment/index.html',import.meta.url),'utf8');
 const landing=html.slice(html.indexOf('id="cert-landing"'),html.indexOf('id="cert-result"'));
 assert.match(landing,/id="cert-buy-link" href="#cert-start">Get Certified →/);
 assert.doesNotMatch(html,/Join Early Access|data-early-access|join early access/i);
 assert.doesNotMatch(landing,/₹99|regional checkout is not yet enabled/i);
 const nodes=Array.from(landing.matchAll(/<strong data-certificate-price>([^<]+)<\/strong>/g),m=>({textContent:m[1]}));
 const check=value=>assert.deepEqual(nodes.map(n=>n.textContent),[value,value]);
 check('$4.99');
 let change;
 const original=globalThis.document;
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
 globalThis.document={
  getElementById:id=>id==='site-country'?{dataset:{country:'IN'}}:null,
  querySelectorAll:selector=>selector==='[data-certificate-price]'?nodes:[],
  addEventListener:(name,fn)=>{if(name==='typingmint:regionchange')change=fn;}
 };
 initLegal();
 check('₹99.00');
 for(const country of ['US','GB','PH','GLOBAL','IN']){
  change({detail:{country}});
  check(country==='IN'?'₹99.00':'$4.99');
 }
});
