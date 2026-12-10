import {graphemes,normalize} from './engine.mjs';
import {regionalConvert} from './regional.mjs';
import {committedRoman} from './hindi.mjs';
export function clockLabel(n){n=Math.max(0,Math.ceil(n));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function regionalTyped(lang,method,raw,final=false){return normalize(method==='phonetic'?regionalConvert(lang,final?raw:committedRoman(raw)).text:raw)}
export function regionalMetrics(a,b){let correct=0;for(let i=0;i<b.length;i++)if(a[i]===b[i])correct++;return {correct,errors:b.length-correct,accuracy:b.length?Math.round(correct/b.length*100):100,typed:b.length,total:a.length}}
export function extendRegional(a,n,pool,index=0){if(!pool.length||a.length-n>=350)return {expected:a,index};const expected=a.slice();while(expected.length-n<350){const p=normalize(pool[index++%pool.length]);if(!p.trim())break;if(expected.length)expected.push(' ');expected.push(...graphemes(p))}return {expected,index}}
