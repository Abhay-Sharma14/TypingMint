import test from 'node:test';import assert from 'node:assert/strict';import {lessons,fingerFor,keyGuide,missedKeys,mergeMisses,weakDrill,achievements} from '../src/learning.mjs';
test('12 unique lessons',()=>assert.equal(new Set(lessons.map(l=>l.id)).size,12));
test('home row finger guidance',()=>{assert.equal(fingerFor('f'),'Left index finger');assert.equal(fingerFor('j'),'Right index finger');});
test('mistakes use expected keys',()=>assert.deepEqual(missedKeys('cat','cot'),{a:1}));
test('untyped text ignored',()=>assert.deepEqual(missedKeys('cat','c'),{}));
test('counts accumulate',()=>assert.deepEqual(mergeMisses({a:2},{a:3}),{a:5}));
test('weak drill without history is empty',()=>assert.equal(weakDrill({}),''));
test('weak drill uses missed keys',()=>assert.ok(weakDrill({x:2}).includes('xxx')));
test('earned speed achievement',()=>assert.ok(achievements([{mode:'words',wpm:60,accuracy:99,seconds:60}],{})[3].earned));

test('QWERTY guidance covers capitals, shifted symbols, numbers and space',()=>{assert.deepEqual(keyGuide('F'),{key:'f',finger:'Left index finger',shift:'Right Shift'});assert.deepEqual(keyGuide('?'),{key:'/',finger:'Right little finger',shift:'Left Shift'});assert.equal(keyGuide('$').key,'4');assert.equal(keyGuide('9').finger,'Right ring finger');assert.equal(keyGuide(' ').finger,'Thumb');for(const l of lessons)for(const ch of l.text)assert.notEqual(fingerFor(ch),'Use the nearest appropriate finger',ch);});
