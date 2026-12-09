import {practiceInput} from './assisted.mjs';
import {trackCompletion} from './analytics.mjs';
import {lessons,keyGuide,missedKeys,mergeMisses,weakDrill,achievements} from './learning.mjs';
import {practiceScore,graphemes,normalize,historyEntry} from './engine.mjs';
import {words} from './data.mjs';
import {renderFingerGuide} from './finger-guide.mjs';
import {initSkillGame} from './skill-games-ui.mjs';
const $=id=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const hk='typingmint.history.v1',wk='typingmint.weak.v1',lk='typingmint.lessons.v1';
const history=()=>{const h=read(hk,[]);return Array.isArray(h)?h:[]};
const completed=()=>read(lk,{});
export function recordMisses(target,typed){return write(wk,mergeMisses(read(wk,{}),missedKeys(target,typed)));}
function save(mode,seconds,metrics){trackCompletion(mode,seconds,metrics);return write(hk,[historyEntry(mode,Math.round(seconds),metrics),...history()].slice(0,100));}
export function initLearning(mode){
 if(['race','meteor'].includes(mode)){initSkillGame(mode);return;}
 if(['lessons','weak','custom'].includes(mode)){
  const input=$('learn-input'),prompt=$('learn-prompt');const assistance=practiceInput(input);let target='',start=0,done=false,lesson=0;
  function draw(){const a=graphemes(normalize(target)),b=graphemes(normalize(input.value)),frag=document.createDocumentFragment();a.forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;if(i<b.length)s.className=c===b[i]?'correct':'wrong';else if(i===b.length)s.className='cursor';frag.append(s)});prompt.replaceChildren(frag);const m=practiceScore(target,input.value);$('learn-score').textContent='Accuracy: '+m.accuracy+'% · '+m.correct+' correct · '+m.errors+' errors';const next=a[b.length]||'';if(mode==='lessons'){const guide=keyGuide(next);$('learn-finger').textContent=next?'Next key: '+(next===' '?'Space':next)+' · '+guide.finger+(guide.shift?' + '+guide.shift:''):'Passage complete';renderFingerGuide($('learn-keyboard'),guide);}else{$('learn-finger').hidden=true;$('learn-keyboard').hidden=true;}return m;}
  function reset(t=target){assistance.reset();target=t;input.value='';input.disabled=!t;done=false;start=0;$('learn-result').hidden=true;$('learn-finish').disabled=!t;draw();}
  function finish(){if(done||!target||!start)return;done=true;const m=draw();input.disabled=true;$('learn-finish').disabled=true;if(assistance.assisted){$('learn-result').hidden=false;$('learn-result').textContent='Assisted practice · '+m.accuracy+'% accuracy. Not saved or counted toward lesson completion.';return;}const saved=save(mode,(performance.now()-start)/1000,m);recordMisses(target,input.value);let message=`${m.accuracy}% accuracy · ${m.errors} errors.`;if(mode==='lessons'){if(m.typed>=m.total&&m.accuracy>=90){const all=completed();all[lessons[lesson].id]={accuracy:m.accuracy,date:new Date().toISOString()};write(lk,all);message+=' Lesson complete!';}else message+=' Complete the full text with at least 90% accuracy to earn a lesson completion.';refreshLessonStatus();}$('learn-result').hidden=false;$('learn-result').textContent=message+(saved?' Saved on this device.':' Storage unavailable.');}
  function refreshLessonStatus(){if(mode==='lessons')$('lesson-completed').textContent=Object.keys(completed()).length+' of '+lessons.length+' lessons completed';}
  input.addEventListener('input',()=>{if(done||!target)return;if(!start&&input.value)start=performance.now();const m=draw();if(start&&m.typed>=m.total)finish();});$('learn-reset').onclick=()=>{reset();input.focus()};$('learn-finish').onclick=finish;
  if(mode==='lessons'){const select=$('lesson-select');lessons.forEach((l,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=l.level+' · '+l.title;select.append(opt)});function load(i){lesson=i;select.value=i;$('lesson-hint').textContent=lessons[i].hint;reset(lessons[i].text);refreshLessonStatus();$('next-lesson').disabled=i===lessons.length-1;}select.onchange=()=>load(Number(select.value));$('next-lesson').onclick=()=>{if(lesson<lessons.length-1)load(lesson+1)};load(0);}
  if(mode==='weak'){const counts=read(wk,{}),t=weakDrill(counts);$('weak-summary').textContent=t?'Practice the letters you have missed most often.':'No weak-key data yet. Complete an English speed test or lesson first.';reset(t);}
  if(mode==='custom'){$('custom-start').onclick=()=>{const text=$('custom-source').value.trim();reset(text);if(text)input.focus()};reset('');}
 }
 if(mode==='game'){
  const input=$('game-input');const assistance=practiceInput(input);let target='',deadline=0,timer=null,count=0,miss=0,active=false;
  function word(){target=words[Math.floor(Math.random()*words.length)];$('game-word').textContent=target;input.value='';}
  function stop(){if(!active)return;active=false;clearInterval(timer);input.disabled=true;$('game-time').textContent='0s';$('game-result').textContent=count+' correct words · '+miss+' misses';$('game-start').textContent='Play again';if(assistance.assisted){$('game-result').textContent+=' · Assisted round, not saved.';return;}save('game',30,{accuracy:count+miss?Math.round(count/(count+miss)*100):100,errors:miss,correct:count});}
  $('game-start').onclick=()=>{assistance.reset();clearInterval(timer);count=miss=0;active=true;deadline=performance.now()+30000;$('game-score').textContent='0';$('game-misses').textContent='0';$('game-time').textContent='30s';$('game-result').textContent='';input.disabled=false;word();input.focus();timer=setInterval(()=>{const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));$('game-time').textContent=left+'s';if(!left)stop();},100);};
  input.addEventListener('keydown',e=>{if(!active||![' ','Enter'].includes(e.key))return;e.preventDefault();if(performance.now()>=deadline){stop();return;}if(input.value.trim()===target){count++;$('game-score').textContent=count;word();}else if(input.value.trim()){miss++;$('game-misses').textContent=miss;input.select();}});
 }
 if(mode==='progress'){
  function draw(){const h=history(),c=completed(),timed=h.filter(x=>x.mode==='words'),best=Math.max(0,...timed.map(x=>Number(x.wpm)||0));const stats=$('progress-stats');stats.replaceChildren();for(const [label,value] of [['Best WPM',best],['Saved sessions',h.length],['Lessons',Object.keys(c).length+'/'+lessons.length]]){const el=document.createElement('div');el.className='metric';const l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=value;el.append(l,v);stats.append(el);}const tiles=$('achievement-list');tiles.replaceChildren();for(const a of achievements(h,c)){const el=document.createElement('div');el.className='tile';el.textContent=(a.earned?'✓ Earned · ':'○ Locked · ')+a.name;tiles.append(el);}const chart=$('speed-history');chart.replaceChildren();for(const x of timed.slice(0,10)){const row=document.createElement('div');row.className='history-bar';const label=document.createElement('span');label.textContent=x.wpm+' WPM · '+x.accuracy+'%';const bar=document.createElement('div');bar.style.width=Math.max(0,Math.min(100,(Number(x.wpm)||0)/Math.max(best,1)*100))+'%';row.append(label,bar);chart.append(row);}if(!timed.length)chart.textContent='No timed tests saved yet.';}
  $('clear-learning').onclick=()=>{if(confirm('Clear lesson completions and weak-key counts on this device?')){write(lk,{});write(wk,{});draw()}};draw();
 }
 if(mode==='certificate'){
  const tests=history().filter(x=>x.mode==='words'&&Number.isFinite(x.wpm)&&x.seconds>=15),select=$('certificate-test'),name=$('certificate-name');tests.forEach((x,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=x.wpm+' WPM · '+x.accuracy+'% · '+new Date(x.date).toLocaleDateString();select.append(opt)});
  function draw(){const x=tests[Number(select.value)];$('certificate-card').hidden=!x;$('certificate-print').disabled=!x;if(!x){$('certificate-notice').textContent='Complete a timed test of at least 15 seconds first.';return;}$('certificate-person').textContent=name.value.trim()||'TypingMint learner';$('certificate-metrics').textContent=x.wpm+' WPM · '+x.accuracy+'% accuracy · '+x.seconds+' seconds';$('certificate-date').textContent=new Date(x.date).toLocaleDateString();}$('certificate-print').onclick=()=>{if(tests.length)window.print()};name.oninput=draw;select.onchange=draw;draw();
 }
}
