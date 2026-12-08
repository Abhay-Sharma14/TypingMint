import test from 'node:test';import assert from 'node:assert/strict';import {isProduction,completionParams,MEASUREMENT_ID} from '../src/analytics.mjs';
test('production only',()=>{assert.equal(isProduction({protocol:'https:',hostname:'typingmint.com'}),true);assert.equal(isProduction({protocol:'http:',hostname:'localhost'}),false);assert.equal(isProduction({protocol:'https:',hostname:'preview.typingmint.com'}),false);});
test('completion metrics allowlist ignores typed text and PII',()=>assert.deepEqual(completionParams('words',60,{wpm:40,accuracy:99,text:'private text',name:'private name'}),{practice_mode:'words',duration_seconds:60,wpm:40,accuracy:99}));
test('invalid mode and invalid metrics are ignored',()=>{assert.equal(completionParams('private text',60,{}),null);assert.deepEqual(completionParams('hindi',NaN,{wpm:-1,accuracy:120}),{practice_mode:'hindi',accuracy:100});});
test('measurement id is configured',()=>assert.equal(MEASUREMENT_ID,'G-WBLJVVVEPY'));
