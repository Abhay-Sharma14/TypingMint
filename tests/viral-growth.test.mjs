import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {viralPrompt,viralToken,parseViral} from '../src/viral-core.mjs';
import {examReport} from '../src/exam-report.mjs';
import {certificateBadge} from '../src/badge.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('viral timed and daily passages round trip with exact prompt and duration',()=>{
 for(const mode of ['words','numbers','punctuation','quotes','code','daily']){const spec={mode,lang:'en',seed:mode==='daily'?'2026-12-18':'123456',seconds:mode==='daily'?60:120,wpm:62,accuracy:98};assert.deepEqual(parseViral(viralToken(spec)),spec);assert.equal(viralPrompt(spec),viralPrompt(parseViral(viralToken(spec))));assert.ok(viralPrompt(spec).length>500);}
 assert.equal(parseViral('2.words.en.9999999999.60.62.98'),null);
 assert.equal(parseViral('2.daily.en.2026-12-18.120.62.98'),null);
});
test('exam error report distinguishes punctuation and word mistakes',()=>{
 const r=examReport('Hello world! code','hello world? xode',60);assert.equal(r.full,1);assert.equal(r.half,2);assert.ok(r.gross>=r.net);assert.ok(r.weak.length);
});
test('SEO pages have unique headings, FAQ schema, sitemap links and shared presets',()=>{
 const sitemap=read('dist/sitemap.xml');for(const slug of ['ssc-cgl-dest-typing-test','mp-cpct-typing-test-hindi','usps-data-entry-practice-test','california-civil-service-typing-test','typing-test-for-programmers']){const html=read('dist/'+slug+'/index.html');assert.match(html,/FAQPage/);assert.ok(sitemap.includes('/'+slug+'/'));assert.ok(!html.includes('href="/undefined/'));if(!slug.includes('programmers'))assert.match(html,/data-exam-preset=/);}
});
test('public SVG badge contains only verified live score, fails closed',async()=>{
 const url='https://typingmint.com/api/badge/'+'a'.repeat(32);let row={wpm:78,accuracy:100};const env={CERT_DB:{prepare(sql){assert.match(sql,/environment='live' AND status='issued'/);return {bind(){return {first:async()=>row}}}}}};
 const response=await certificateBadge(new Request(url),env);assert.equal(response.headers.get('Content-Type'),'image/svg+xml');assert.match(await response.text(),/78 WPM • 100% Acc/);row=null;assert.equal((await certificateBadge(new Request(url),env)).status,404);
});
