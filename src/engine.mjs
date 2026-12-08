export const chars = s => Array.from(s);
export function score(target, typed, seconds) {
 const a=chars(target), b=chars(typed); let correct=0;
 for(let i=0;i<b.length;i++) if(b[i]===a[i])correct++;
 const elapsed=Math.max(seconds,0.001), raw=seconds>0?Math.round(b.length/5*60/elapsed):0;
 return {wpm:seconds>0?Math.round(correct/5*60/elapsed):0,raw,accuracy:b.length?Math.round(correct/b.length*100):100,correct,errors:b.length-correct,typed:b.length};
}
export function normalize(s){return s.normalize('NFC').replace(/\r\n?/g,'\n');}
export function graphemes(s){return typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(x=>x.segment):chars(s);}
export function practiceScore(target,typed){const a=graphemes(normalize(target)),b=graphemes(normalize(typed));let correct=0;for(let i=0;i<b.length;i++)if(b[i]===a[i])correct++;return {correct,errors:b.length-correct,accuracy:b.length?Math.round(correct/b.length*100):100,typed:b.length,total:a.length};}
export function historyEntry(mode,seconds,metrics,now=new Date()){return {mode,seconds,...metrics,date:now.toISOString()};}
