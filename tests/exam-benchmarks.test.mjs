import test from 'node:test';
import assert from 'node:assert/strict';
import {countryProfiles,examCountry,benchmark,benchmarkMetrics,benchmarkLabel,dataPassage} from '../src/exam-benchmarks.mjs';
import {profiles,examText} from '../src/advanced.mjs';
test('international practice catalog has seven country groups and valid presets',()=>{assert.equal(Object.keys(countryProfiles).length,7);for(const ids of Object.values(countryProfiles))for(const id of ids)if(id!=='regional'){assert.ok(profiles[id],id);assert.ok(profiles[id].seconds>0);for(const lang of profiles[id].langs)assert.ok(examText(id,lang).length>0,id+' '+lang)}assert.equal(examCountry('ZZ'),'GLOBAL');assert.equal(benchmark('chsl','hi').wpm,30);assert.equal(benchmark('global_data','en').kph,10000);assert.match(benchmarkLabel('us_state','en',300),/40 Net WPM/);});
test('benchmark metrics distinguish gross and net and estimate correct characters per hour',()=>{assert.deepEqual(benchmarkMetrics(1000,1250,300),{net:40,gross:50,kph:12000,accuracy:80,correct:1000});assert.equal(benchmarkMetrics(0,0,0).net,0)});
test('synthetic alphanumeric passages rotate and contain case and postal data',()=>{for(const c of Object.keys(countryProfiles)){const a=dataPassage(c,0,2000),b=dataPassage(c,1,2000);assert.match(a,/CASE-\d+/);assert.match(a,/REF-\d+/);assert.notEqual(a,b);assert.ok(a.length>1800&&a.length<=2000)}});
