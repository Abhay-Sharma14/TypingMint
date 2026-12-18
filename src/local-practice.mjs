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
