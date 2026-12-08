import test from 'node:test';import assert from 'node:assert/strict';import {profiles,examText,localDate,dailyText,legacy,legacyScore,hindiPairs} from '../src/advanced.mjs';import {transliterate} from '../src/hindi.mjs';import {words} from '../src/data.mjs';
test('exam profiles use expected practice durations',()=>{assert.equal(profiles.cgl.seconds,900);assert.equal(profiles.chsl.seconds,600);assert.equal(profiles.rrb.seconds,600);assert.equal(profiles.cpct.seconds,900)});
test('CGL practice length and supported language',()=>{assert.ok(examText('cgl','en').length>1950);assert.ok(examText('cgl','en').length<=2000);assert.equal(examText('cgl','hi'),'')});
test('passage rotation and Hindi language',()=>{assert.notEqual(examText('rrb','en',0),examText('rrb','en',1));assert.match(examText('cpct','hi'),/[\u0900-\u097f]/)});
test('daily challenge deterministic per date',()=>{assert.equal(dailyText('2026-12-08',words),dailyText('2026-12-08',words));assert.notEqual(dailyText('2026-12-08',words),dailyText('2026-12-09',words));assert.equal(localDate(new Date(2026,11,8)),'2026-12-08')});
test('legacy key practice case-sensitive',()=>{assert.equal(legacyScore(legacy[0].keys,legacy[0].keys).accuracy,100);assert.ok(legacyScore('Hkkjr','hkkjr').errors>0)});
test('all new Hindi passages transliterate',()=>{for(const [hi,roman] of hindiPairs)assert.equal(transliterate(roman),hi)});
