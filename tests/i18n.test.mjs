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
   assert.ok(html.includes('<html lang="'+lang+'">'));
   assert.ok(html.includes(translate(lang,heading)));
   assert.ok(html.includes('noindex,follow'));
   assert.ok(html.includes('id="picker-website"'));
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
  for(const key of ['Learn touch typing','Type in your language','Put your skills on record','Make practice fun','Explore typing tools','Custom text','Weak-key drills','English passages','Personal bests and achievements.']){
   assert.ok(html.includes(translate(lang,key)),lang+': '+key);
   assert.ok(!html.includes('>'+key+'<'),lang+': English fallback '+key);
  }
 }
});
