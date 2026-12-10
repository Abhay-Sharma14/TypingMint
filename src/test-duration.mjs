export const MIN_DURATION=10,MAX_DURATION=3600;
export const PRESET_DURATIONS=Object.freeze([15,30,60,120,300,600]);
export function validDuration(n){return Number.isInteger(n)&&n>=MIN_DURATION&&n<=MAX_DURATION}
export function customDuration(minutes,seconds){if(typeof minutes!=='string'||typeof seconds!=='string'||!/^\d+$/.test(minutes.trim())||!/^\d+$/.test(seconds.trim()))return null;const m=Number(minutes),s=Number(seconds),n=m*60+s;return Number.isInteger(m)&&m>=0&&Number.isInteger(s)&&s>=0&&s<60&&validDuration(n)?n:null}
export function durationLabel(n){return n<60?n+'s':n%60===0?n/60+'m':Math.floor(n/60)+'m '+n%60+'s'}
export function extendWords(target,typedLength,pool,random=Math.random){if(target.length-typedLength>500)return target;const extra=Array.from({length:250},()=>pool[Math.floor(random()*pool.length)]).join(' ');return target?target+' '+extra:extra}
