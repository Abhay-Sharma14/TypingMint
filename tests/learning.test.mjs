import test from 'node:test';import assert from 'node:assert/strict';import {lessons,fingerFor,missedKeys,mergeMisses,weakDrill,achievements} from '../src/learning.mjs';
test('12 unique lessons',()=>assert.equal(new Set(lessons.map(l=>l.id)).size,12));
test('home row finger guidance',()=>{assert.equal(fingerFor('f'),'Left index finger');assert.equal(fingerFor('j'),'Right index finger');});
test('mistakes use expected keys',()=>assert.deepEqual(missedKeys('cat','cot'),{a:1}));
test('untyped text ignored',()=>assert.deepEqual(missedKeys('cat','c'),{}));
test('counts accumulate',()=>assert.deepEqual(mergeMisses({a:2},{a:3}),{a:5}));
test('weak drill without history is empty',()=>assert.equal(weakDrill({}),''));
test('weak drill uses missed keys',()=>assert.ok(weakDrill({x:2}).includes('xxx')));
test('earned speed achievement',()=>assert.ok(achievements([{mode:'words',wpm:60,accuracy:99,seconds:60}],{})[3].earned));
