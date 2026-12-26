import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {topics,codeMistakes} from '../src/dev-catalog.mjs';
import {developerPrompt,calculateAssessment,publicCertificate} from '../src/certificate-core.mjs';
test('typing-only developer routes keep all controls and offer a code typing assessment',()=>{
 for(const [lang,pools] of Object.entries(topics)){
  assert.equal(new Set(pools.flat()).size,9);
  for(const dir of ['','developer/']){
   const html=readFileSync('dist/'+dir+lang+'-typing-practice/index.html','utf8');
   assert.doesNotMatch(html,/Sandbox|Run Code|Run &amp; Verify|dev-panel|dev-drawer/i);
   assert.match(html,/track=developer/);
   for(const id of ['dev-theme','dev-whitespace','typing-input','same','restart','end','practice-details'])assert.ok(html.includes('id="'+id+'"'));
  }
 }
 assert.equal(existsSync('dist/dev-browser.mjs'),false);
});
test('feedback reports typed positions and excludes untouched suffix',()=>{
 assert.match(codeMistakes('x(1);','x[1):'),/Brackets 1 · Symbols 1/);
 assert.match(codeMistakes('x\n  y','x\n z'),/Indentation 1.*Line 2, column 2/);
 assert.match(codeMistakes('const x','con'),/No mismatches/);
});
test('developer track uses printable text and existing 10 minute scoring',()=>{
 const prompt=developerPrompt();
 assert.ok(prompt.length>=14000);assert.match(prompt,/^[ -~]+$/);
 assert.equal(calculateAssessment(prompt,prompt.slice(0,2000),0,600000).wpm,40);
 assert.equal(publicCertificate({issued_at:1,typing_track:'developer'}).language,'Developer code');
 assert.equal(publicCertificate({issued_at:1}).language,'English');
});
