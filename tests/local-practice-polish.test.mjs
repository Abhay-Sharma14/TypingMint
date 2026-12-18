import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessons} from '../src/learning.mjs';
import {LOCAL_LESSON_KEY,practiceAction,readPracticeAction,requestedLessonIndex,recordPracticeDay,streakCount,exportLocalPractice} from '../src/local-practice.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const memory=entries=>{const map=new Map(Object.entries(entries).map(([k,v])=>[k,JSON.stringify(v)]));return {get length(){return map.size},getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),key:i=>[...map.keys()][i]??null};};
test('primary action starts first test, resumes unlocked unfinished lessons, advances completed lessons',()=>{
 assert.deepEqual(practiceAction(),{label:'Start 1-Min Test →',href:'/1-minute-typing-test/'});
 assert.equal(practiceAction([{mode:'words'}]).label,'Practice Again →');
 assert.deepEqual(practiceAction([],{},lessons[0].id),{label:'Resume Lesson 1 →',href:'/typing-lessons/?lesson=1'});
 const completed={[lessons[0].id]:{accuracy:100}};
 assert.deepEqual(practiceAction([],completed,lessons[0].id),{label:'Resume Lesson 2 →',href:'/typing-lessons/?lesson=2'});
 assert.equal(practiceAction([],completed,lessons[8].id).href,'/typing-lessons/?lesson=2');
 assert.equal(practiceAction([],Object.fromEntries(lessons.map(l=>[l.id,true]))).label,'Review Lessons →');
 assert.equal(readPracticeAction(memory({[LOCAL_LESSON_KEY]:lessons[0].id})).label,'Resume Lesson 1 →');
 for(const invalid of [null,'0','13','-1','2.5','02','NaN'])assert.equal(requestedLessonIndex(invalid),0);
 assert.equal(requestedLessonIndex('12'),11);
});
test('practice day adds unique local date without losing existing streak',()=>{
 const s=memory({'typingmint.streak.v1':['2026-12-17','2026-12-17']});
 assert.equal(recordPracticeDay(s,'2026-12-18'),true);recordPracticeDay(s,'2026-12-18');
 assert.deepEqual(JSON.parse(s.getItem('typingmint.streak.v1')),['2026-12-17','2026-12-18']);
 assert.equal(streakCount(JSON.parse(s.getItem('typingmint.streak.v1')),new Date(2026,11,18,12)),2);
 assert.equal(recordPracticeDay(s,'malformed'),false);
});
test('backup contains real allowlisted progress and excludes private drafts, credentials and arbitrary fields',()=>{
 const s=memory({'typingmint.history.v1':[{mode:'words',date:'2026-12-18T01:00:00.000Z',wpm:55,accuracy:98,errors:1,typed:55,text:'private typed text',email:'private@example.com'},{mode:'words',date:'2026-12-18T01:00:00.000Z',wpm:999,assisted:true}],
 'typingmint.lessons.v1':{[lessons[0].id]:{accuracy:100,date:'2026-12-18',token:'secret'}},'typingmint.streak.v1':['2026-12-18'],'typingmint.weak.v1':{a:2},'typingmint.daily.v1':{'2026-12-18':{wpm:55,accuracy:98}},
 [LOCAL_LESSON_KEY]:lessons[1].id,'typingmint.timed.best.v1.en.60':55,'typingmint.dev.best.v1.java':31,'typingmint.game.best.v2.race.30':12.2,'typingmint.studio.draft.v1':{text:'private draft'},'typingmint.practice.signed-in':'secret-token','typingmint.analytics-consent.v1':'yes'});
 const backup=exportLocalPractice(s,new Date('2026-12-18T01:00:00.000Z')),json=JSON.stringify(backup);
 assert.equal(backup.version,1);assert.equal(backup.storage['typingmint.history.v1'].length,1);assert.equal(backup.storage['typingmint.history.v1'][0].wpm,55);assert.equal(backup.storage[LOCAL_LESSON_KEY],lessons[1].id);assert.equal(backup.storage['typingmint.game.best.v2.race.30'],12.2);assert.doesNotMatch(json,/private|secret|signed-in|studio\.draft|analytics-consent|999/);
});
test('My Practice ships quick start links, backup control, aligned streak markup and revised cloud copy',()=>{
 const html=read('dist/my-practice/index.html');assert.match(html,/Start 1-Min Test →/);assert.match(html,/id="local-export">Export Local Data \(JSON\)/);assert.match(html,/Quick Start Practice/);assert.match(html,/href="\/daily-typing-challenge\//);assert.match(html,/href="\/#developer-practice"/);assert.match(html,/Optional cloud backup across desktop and mobile\./);assert.match(html,/class="mint-streak-icon">🔥<\/span><span id="local-streak"/);assert.doesNotMatch(html,/when accounts are enabled/);
 assert.match(read('dist/learning-ui.mjs'),/loadLesson\(unlocked\(requested\)\?requested:0\)/);
});
