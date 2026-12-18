import {words,english,code} from './data.mjs';
import {homeWords} from './localized-words.mjs';
import {dailyText} from './advanced.mjs';
const modes=['words','numbers','punctuation','quotes','code','daily'];
export function viralPrompt(s){
 if(s.mode==='daily')return dailyText(s.seed,words);
 const pool=homeWords(s.lang,words);
 if(s.mode==='quotes')return Array(12).fill(english.join(' ')).join(' ');
 const list=s.mode==='numbers'?Array.from({length:100},(_,i)=>String(i*17+3)):s.mode==='punctuation'?pool.map((w,i)=>w+['',',','.','?','!',';'][i%6]):s.mode==='code'?Object.values(code).flat().join(' ').split(/\s+/).filter(Boolean):pool;
 let state=Number(s.seed)>>>0;return Array.from({length:1000},()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return list[state%list.length]}).join(' ');
}
export function viralToken(s){return ['2',s.mode,s.lang,s.seed,s.seconds,s.wpm,s.accuracy].join('.');}
export function parseViral(raw){
 const m=/^2\.(words|numbers|punctuation|quotes|code|daily)\.([a-z]{2,3}(?:-[A-Z]{2})?)\.(\d{1,10}|\d{4}-\d{2}-\d{2})\.(60|120)\.(\d{1,4})\.(\d{1,3})$/.exec(raw||'');
 if(!m)return null;const [,mode,lang,seed,time,wpm,accuracy]=m;
 if(+wpm>2000||+accuracy>100||(mode==='daily'?(!/^\d{4}-\d{2}-\d{2}$/.test(seed)||time!=='60'||lang!=='en'):(!/^\d+$/.test(seed)||+seed>4294967295)))return null;
 return {mode,lang,seed,seconds:+time,wpm:+wpm,accuracy:+accuracy};
}
