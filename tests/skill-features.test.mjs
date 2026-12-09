import test from 'node:test';import assert from 'node:assert/strict';
import {certificateLevel,CERTIFICATE_LEVELS} from '../src/certificate-levels.mjs';
import {meteorWindow,raceProgress,ghostProgress,wordMatches,isPersonalBest} from '../src/skill-games.mjs';
test('highest certificate tier requires both score thresholds',()=>{for(const [w,a,expected] of [[39,100,'Standard'],[40,95,'Standard'],[40,96,'Silver'],[50,97,'Silver'],[50,98,'Gold'],[70,99,'Gold'],[70,100,'Platinum'],[100,95,'Standard'],[null,100,null],[80,101,null]])assert.equal(certificateLevel(w,a),expected);assert.equal(CERTIFICATE_LEVELS.length,3)});
test('game difficulty is bounded and pace is deterministic',()=>{assert.equal(meteorWindow(0),5000);assert.equal(meteorWindow(3),4600);assert.equal(meteorWindow(999),1800);assert.equal(raceProgress(15),100);assert.equal(ghostProgress(15),50);assert.equal(ghostProgress(99),100)});
test('word matching and personal best comparison',()=>{assert.ok(wordMatches(' cat ','cat'));assert.ok(!wordMatches('CAT','cat'));assert.ok(isPersonalBest('race',10,11));assert.ok(!isPersonalBest('race',12,11));assert.ok(isPersonalBest('meteor',4,3));assert.ok(!isPersonalBest('meteor',1,3))});
