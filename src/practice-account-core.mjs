// Only explicitly allowlisted practice metadata can leave the browser.
export const ACCOUNT_MODES=Object.freeze(['words','english','hindi','global','lessons','weak','custom','game','race','meteor','quest','exam','daily','legacy','java','javascript','python','sql','typescript','challenge']);
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export function cleanPractice(value){
 if(!value||typeof value!=='object'||value.assisted||!ACCOUNT_MODES.includes(value.mode)||!integer(value.seconds,0,3600)||!integer(value.accuracy,0,100)||!integer(value.errors,0,100000)||typeof value.date!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value.date)||!Number.isFinite(Date.parse(value.date)))return null;
 const out={mode:value.mode,seconds:value.seconds,accuracy:value.accuracy,errors:value.errors,date:value.date};
 if(integer(value.wpm,0,2000))out.wpm=value.wpm;
 if(typeof value.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,2}$/.test(value.language))out.language=value.language;
 return out;
}
export function cleanLesson(id){return typeof id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(id)?id:null;}
