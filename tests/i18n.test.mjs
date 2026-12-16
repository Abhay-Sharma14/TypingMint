import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localeFromPath,localePath,translate,websiteLanguages,homepageTranslationKeys,dictionaries} from '../src/i18n.mjs';
test('website locale does not change practice routes or default English URL',()=>{
 assert.equal(localePath('en','/de/exam-typing-practice/'),'/exam-typing-practice/');
 assert.equal(localePath('hi','/exam-typing-practice/'),'/hi/exam-typing-practice/');
 assert.equal(localeFromPath('/bn/'),'bn');
 assert.equal(localePath('hi','/typing-certificate/'),'/typing-certificate/');
 assert.equal(translate('de','Accuracy'),'Genauigkeit');
 assert.equal(translate('hi','unknown'),'unknown');
});
test('localized previews have translated headings and noindex until review',async()=>{
 for(const lang of Object.keys(websiteLanguages).filter(x=>x!=='en')){
  for(const [route,heading] of [['','Free online typing test'],['exam-typing-practice/','Government exam typing practice']]){
   const html=await readFile(new URL('../dist/'+lang+'/'+route+'index.html',import.meta.url),'utf8');
   assert.ok(html.includes('<html lang="'+lang+'"'+(lang==='ar'?' dir="rtl"':'')+'>'),lang+': document language and direction');
   assert.ok(html.includes(translate(lang,heading)));
   assert.ok(html.includes('noindex,follow'));
   assert.ok(html.includes('id="picker-website-list"'));
  }
 }
});

test('all website locales cover the same homepage feature and tool copy',()=>{
 for(const lang of Object.keys(websiteLanguages).filter(x=>x!=='en')){
  for(const key of homepageTranslationKeys){assert.ok(Object.hasOwn(dictionaries[lang],key),lang+': '+key);assert.notEqual(translate(lang,key),key,lang+': '+key);}
 }
});
test('localized homepage cards and directory do not fall back to English',async()=>{
 for(const lang of ['hi','bn','de']){
  const html=await readFile(new URL('../dist/'+lang+'/index.html',import.meta.url),'utf8');
  for(const key of ['Touch Typing Quest','Regional Languages','TypingMint Certificate (₹99)','Arcade Games','Explore typing tools','Custom Text','Weak-key Drills','Passages','Your Stats','Level up your typing speed.']){
   assert.ok(html.includes(translate(lang,key)),lang+': '+key);
   assert.ok(!html.includes('>'+key+'<'),lang+': English fallback '+key);
  }
 }
});

import {homeWords} from '../src/localized-words.mjs';
import {homePracticeLabel} from '../src/i18n.mjs';
import {extendWords} from '../src/test-duration.mjs';
import {score,normalize} from '../src/engine.mjs';
test('localized home typing pools and scoring use native words',()=>{
 const fallback=['hello'];assert.equal(homeWords('en',fallback),fallback);
 for(const [lang,pattern] of [['hi',/[\u0900-\u097f]/],['bn',/[\u0980-\u09ff]/],['de',/[äöüß]/]]){
  const pool=homeWords(lang,fallback);assert.ok(pool.length>=50);assert.ok(pool.some(word=>pattern.test(word)));assert.ok(!pool.includes('hello'));
  const text=normalize(extendWords('',0,pool,()=>0));assert.equal(score(text,text,60).accuracy,100);
 }
});
test('localized home advertises its actual typing language and ships word module',async()=>{
 for(const lang of ['hi','bn','de']){const html=await readFile(new URL('../dist/'+lang+'/index.html',import.meta.url),'utf8');assert.ok(html.includes(homePracticeLabel(lang)));assert.ok(!html.includes('English · Common words'));}
 const app=await readFile(new URL('../dist/app.mjs',import.meta.url),'utf8');assert.ok(app.includes("uiText('Custom')"));await readFile(new URL('../dist/localized-words.mjs',import.meta.url),'utf8');
});
