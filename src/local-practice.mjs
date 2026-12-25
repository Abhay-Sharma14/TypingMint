// Shared summaries of existing browser data; never writes or fabricates progress.
import {lessons} from './learning.mjs';
export function streakCount(days,now=new Date()){
 if(!Array.isArray(days))return 0;
 const keys=new Set(days.filter(x=>typeof x==='string'));
 const d=new Date(now),key=()=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 if(!keys.has(key()))d.setDate(d.getDate()-1);
 let n=0;while(n<366&&keys.has(key())){n++;d.setDate(d.getDate()-1);}return n;
}
export function localPracticeSummary(history,completed,days,now=new Date()){
 const values=Array.isArray(history)?history.filter(x=>x&&['words','challenge'].includes(x.mode)&&!x.assisted&&Number.isFinite(x.wpm)&&x.wpm>=0&&x.wpm<=2000).map(x=>x.wpm):[];
 const count=completed&&typeof completed==='object'&&!Array.isArray(completed)?lessons.filter(l=>Object.hasOwn(completed,l.id)&&completed[l.id]).length:0;
 return {bestWpm:Math.round(Math.max(0,...values.slice(0,1000))),lessonsCompleted:count,totalLessons:lessons.length,streak:streakCount(days,now)};
}
export function readLocalPractice(storage){
 const read=(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
 return localPracticeSummary(read('typingmint.history.v1',[]),read('typingmint.lessons.v1',{}),read('typingmint.streak.v1',[]));
}

// Record lesson selection only after an actual typing attempt, not a page visit.
export const LOCAL_LESSON_KEY='typingmint.lesson-started.v1';
const storageRead=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
const hasLesson=(completed,id)=>!!(completed&&typeof completed==='object'&&!Array.isArray(completed)&&Object.hasOwn(completed,id)&&completed[id]);
export function practiceAction(history=[],completed={},started=null){
 const next=lessons.findIndex(l=>!hasLesson(completed,l.id));
 const selected=lessons.findIndex(l=>l.id===started);
 const hasHistory=Array.isArray(history)&&history.some(r=>r&&typeof r==='object'&&!r.assisted);
 const hasLessonHistory=Array.isArray(history)&&history.some(r=>r?.mode==='lessons'&&!r.assisted);
 if(next===-1)return {label:'Review Lessons →',href:'/typing-lessons/'};
 if(selected>=0||next>0||hasLessonHistory||lessons.some(l=>hasLesson(completed,l.id))){
  const canResume=selected>=0&&!hasLesson(completed,lessons[selected].id)&&(selected===0||hasLesson(completed,lessons[selected-1].id));
  const number=(canResume?selected:next)+1;
  return {label:'Resume Lesson '+number+' →',href:'/typing-lessons/?lesson='+number};
 }
 return {label:hasHistory?'Practice Again →':'Start 1-Min Test →',href:'/1-minute-typing-test/'};
}
export function readPracticeAction(storage){return practiceAction(storageRead(storage,'typingmint.history.v1',[]),storageRead(storage,'typingmint.lessons.v1',{}),storageRead(storage,LOCAL_LESSON_KEY,null));}
export function requestedLessonIndex(value){return typeof value==='string'&&/^(?:[1-9]|1[0-2])$/.test(value)?Number(value)-1:0;}
export function recordPracticeDay(storage,day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const old=storageRead(storage,'typingmint.streak.v1',[]);
 const days=[...new Set([...(Array.isArray(old)?old.filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)):[]),day])].sort().slice(-366);
 try{storage.setItem('typingmint.streak.v1',JSON.stringify(days));return true}catch{return false;}
}

// Export only practice metrics. Do not include session markers, emails, login links,
// analytics preferences, writing-studio drafts, or arbitrary localStorage keys.
const metricKeys=['seconds','wpm','raw','accuracy','correct','errors','typed','total','backspaces','netWpm','grossWpm','kph'];
const numeric=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const dateValid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}\.\d{3}Z)?$/.test(value)&&Number.isFinite(Date.parse(value));
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
function scores(value,keyPattern){return Object.fromEntries(Object.entries(object(value)).filter(([key,n])=>keyPattern.test(key)&&numeric(n)));}
export function exportLocalPractice(storage,now=new Date()){
 const read=(k,f)=>storageRead(storage,k,f),history=read('typingmint.history.v1',[]),completed=object(read('typingmint.lessons.v1',{})),daily=object(read('typingmint.daily.v1',{})),days=read('typingmint.streak.v1',[]);
 const allowedModes=new Set(['words','english','hindi','global','lessons','weak','custom','game','race','meteor','quest','exam','daily','legacy','java','javascript','python','sql','typescript','challenge']);
 const storageData={
  'typingmint.history.v1':(Array.isArray(history)?history:[]).filter(x=>x&&!x.assisted&&allowedModes.has(x.mode)&&dateValid(x.date)).map(x=>({mode:x.mode,date:x.date,...Object.fromEntries(metricKeys.filter(k=>numeric(x[k])).map(k=>[k,x[k]])),...(typeof x.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,2}$/.test(x.language)?{language:x.language}:{})})),
  'typingmint.lessons.v1':Object.fromEntries(lessons.filter(l=>hasLesson(completed,l.id)).map(l=>{const v=completed[l.id];return [l.id,{...(numeric(v.accuracy)?{accuracy:v.accuracy}:{}),...(dateValid(v.date)?{date:v.date}:{})}]})),
  'typingmint.streak.v1':Array.isArray(days)?[...new Set(days.filter(d=>dateValid(d)&&d.length===10))]:[],
  'typingmint.weak.v1':scores(read('typingmint.weak.v1',{}),/^[a-z]$/),
  'typingmint.daily.v1':Object.fromEntries(Object.entries(daily).filter(([day,v])=>dateValid(day)&&day.length===10&&v&&numeric(v.wpm)&&numeric(v.accuracy)).map(([day,v])=>[day,{wpm:v.wpm,accuracy:v.accuracy}])),
  'typingmint.sprint.best.v1':scores(read('typingmint.sprint.best.v1',{}),/^\d+-(?:common|advanced)$/)
 };
 const started=read(LOCAL_LESSON_KEY,null);if(lessons.some(l=>l.id===started))storageData[LOCAL_LESSON_KEY]=started;
 try{for(let i=0;i<storage.length;i++){const key=storage.key(i);if(/^typingmint\.(?:timed\.best\.v1\.[a-zA-Z0-9-]+\.\d+|dev\.best\.v1\.(?:java|javascript|python|sql|typescript)|game\.best\.v2\.(?:race|meteor)\.[a-z0-9-]+)$/.test(key||'')){const value=read(key,null);if(numeric(value))storageData[key]=value;}}}catch{}
 return {format:'typingmint-local-practice',version:1,exportedAt:now.toISOString(),storage:storageData};
}

export function cloudPracticeSummary({history=[],lessons:ids=[]},now=new Date()){
 const completed=Object.fromEntries(ids.map(id=>[id,true]));
 const days=history.map(({date})=>{
  const d=new Date(date);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 });
 const next=practiceAction(history,completed).href;
 return {...localPracticeSummary(history,completed,days,now),
  accuracy:history.length?Math.round(history.reduce((sum,x)=>sum+x.accuracy,0)/history.length):null,
  lessonHref:next.startsWith('/typing-lessons/')?next:'/typing-lessons/'};
}

// Reuse the export allowlist. A backup can never write session or purchase keys.
export function restoreLocalPractice(storage,payload){
 const data=payload?.storage,keys=Object.keys(object(data));
 const invalid=()=>{throw Error('Invalid TypingMint backup. No changes made.')};
 if(payload?.format!=='typingmint-local-practice'||payload.version!==1||!dateValid(payload.exportedAt)||!keys.length)invalid();
 const adapter={length:keys.length,key:i=>keys[i],getItem:k=>Object.hasOwn(data,k)?JSON.stringify(data[k]):null};
 const clean=exportLocalPractice(adapter).storage;
 const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
 if(canonical(clean)!==canonical(data))invalid();
 const previous=new Map();
 try{
  for(const k of keys){
   previous.set(k,storage.getItem(k));
   storage.setItem(k,JSON.stringify(clean[k]));
  }
 }catch{
  for(const [k,v] of [...previous].reverse())if(v===null)storage.removeItem(k);else if(storage.getItem(k)!==v)storage.setItem(k,v);
  throw Error('Restore failed. Check available browser storage.');
 }
}
