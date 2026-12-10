import {priorityLanguages,nameFor} from './global.mjs';
export const flagCountries=Object.freeze(["IN","US","GB","DE","FR","JP","ES","IT","KR","ID","CN","BR","CA","AU","PT","RU","TR","PK","BD","AE","SA","NZ"]);
const langFlags={en:'US',hi:'IN',ta:'IN',te:'IN',bn:'',mr:'IN',gu:'IN',kn:'IN',ml:'IN',pa:'',or:'IN',ur:'',es:'ES',fr:'FR',de:'DE',pt:'PT',ar:'',ru:'RU',ja:'JP',zh:'CN',ko:'KR',it:'IT',id:'ID',tr:'TR'};
export function flagPath(code){return '/flags/'+(flagCountries.includes(code)?code.toLowerCase():'globe')+'.svg'}
export function languageFlag(code){return flagPath(langFlags[code]||'')}
export function languageName(code){if(code==='custom')return 'Other language · custom text';try{return new Intl.DisplayNames([code],{type:'language'}).of(code)||nameFor(code,'language')}catch{return nameFor(code,'language')}}
export function practiceHref(code){return code==='en'?'/':code==='hi'?'/hindi-typing-practice/':priorityLanguages.includes(code)||code==='custom'?'/multilingual-typing-practice/?lang='+encodeURIComponent(code):null}
