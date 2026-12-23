import {paragraphs} from './english-practice.mjs';
import {english} from './data.mjs';
import {profiles,examText} from './advanced.mjs';
import {dataPassage} from './exam-benchmarks.mjs';
import {languagePassages,priorityLanguages} from './global.mjs';
import {graphemes,normalize} from './engine.mjs';
import {examPackPrice} from './pricing.mjs';
export const PACK_PRICE=9900, PACK_CURRENCY='INR';
export const mockCatalog=Object.freeze(Array.from({length:25},(_,i)=>{const profile=['cgl','chsl','rrb','cpct'][i%4],p=profiles[profile],lang=p.langs[Math.floor(i/4)%p.langs.length];return {id:'mock-'+String(i+1).padStart(2,'0'),profile,name:p.name+' · Practice '+(Math.floor(i/4)+1),language:lang,seconds:p.seconds,length:p.length};}));
export const examPackRegion=country=>String(country||'').toUpperCase()==='IN'?'IN':'US';
export const EXAM_PACK_REGIONS=Object.freeze({
 IN:{label:'India Exams',subtitle:'Build confidence for SSC CGL DEST, SSC CHSL, RRB NTPC, and MP CPCT with timed typing simulations and detailed score history.',profiles:[['all','All'],['cgl','SSC CGL DEST'],['chsl','SSC CHSL'],['rrb','RRB NTPC'],['cpct','MP CPCT']],modes:[['all','All'],['en','English'],['hi','Hindi']],duration:'10- and 15-minute drills',strictLabel:'Real Exam Mode (TCS/NTA)'},
 US:{label:'US Exams',subtitle:'Build confidence for State Civil Service, USPS Data Conversion, Court Clerk, and Federal Admin typing tests with timed simulations and score history.',profiles:[['all','All'],['us_state','State Civil Service'],['us_postal','USPS Data Conversion'],['us_court','Court & Legal Clerk'],['us_admin','Federal Admin']],modes:[['all','All'],['prose','Standard Prose'],['data','Alphanumeric Data']],duration:'5-minute drills',strictLabel:'Strict Practice Mode'}
});
export const globalMockCatalog=Object.freeze(Array.from({length:25},(_,i)=>{
 const [profile,name]=EXAM_PACK_REGIONS.US.profiles[1+i%4],p=profiles[profile];return {id:'us-mock-'+String(i+1).padStart(2,'0'),profile,name:name+' · Practice '+(Math.floor(i/4)+1),language:'en',mode:p.data?'data':'prose',seconds:p.seconds,length:p.length};
}));
export const allMockCatalog=Object.freeze([...mockCatalog,...globalMockCatalog]);
export const catalogForRegion=country=>examPackRegion(country)==='IN'?mockCatalog:globalMockCatalog;
export function mockModeLabel(mock,country){return examPackRegion(country)==='IN'?(mock.language==='hi'?'Hindi':'English'):(mock.mode==='data'?'Alphanumeric Data':'Standard Prose');}
export function mockPrompt(id){const m=allMockCatalog.find(x=>x.id===id);if(!m)return '';const variant=Number(id.split('-').at(-1));if(m.mode==='data')return dataPassage('US',variant,m.length);const base=examText(m.profile,m.language,variant);if(!base)return '';const parts=base.split(/(?<=[.!?।])\s+/).filter(Boolean);let state=(variant*2654435761)>>>0;const shuffled=[];while(parts.length){state=(Math.imul(state,1664525)+1013904223)>>>0;shuffled.push(parts.splice(state%parts.length,1)[0]);}return shuffled.join(' ');}
export const businessLanguages=priorityLanguages;
const candidateEnglish=[...english,...Object.values(paragraphs).flat(),...languagePassages('en')];
export function assessmentPrompt(language,seconds,seed=0){
 if(!businessLanguages.includes(language)||![60,180,300,600,900].includes(seconds))return '';
 const pool=[...new Set((language==='en'?candidateEnglish:languagePassages(language)).filter(Boolean))];
 if(!pool.length)return '';
 let state=seed>>>0,size=-1;
 const parts=[];
 while(size<seconds*14){
  for(let i=pool.length-1;i>0;i--){
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   const j=Math.floor(state/4294967296*(i+1));
   [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  if(pool.length>1&&pool[0]===parts.at(-1))[pool[0],pool[1]]=[pool[1],pool[0]];
  for(const passage of pool){
   parts.push(passage);size+=passage.length+1;
   if(size>=seconds*14)break;
  }
 }
 return parts.join(' ');
}
export function scoreAssessment(prompt,typed,seconds){if(typeof prompt!=='string'||typeof typed!=='string'||typed.length>30000||!typed.trim()||!Number.isInteger(seconds)||seconds<1||seconds>900)return null;const target=graphemes(normalize(prompt)),actual=graphemes(normalize(typed));if(actual.length>target.length+100)return null;let correct=0;for(let i=0;i<actual.length;i++)if(actual[i]===target[i])correct++;const wpm=Math.round(correct*12/seconds);if(wpm>300)return null;return {wpm,accuracy:Math.round(correct/actual.length*100),correct,errors:actual.length-correct,seconds};}
export function matchPackPayment(payment,order){return !!(payment&&order&&payment.status==='succeeded'&&typeof payment.payment_id==='string'&&payment.payment_id&&payment.checkout_session_id===order.checkout_id&&payment.metadata?.exam_order_id===order.id&&payment.currency===(order.pay_currency||PACK_CURRENCY)&&Number.isSafeInteger(payment.total_amount)&&payment.total_amount>=(order.pay_amount||PACK_PRICE)&&!payment.refund_status&&!payment.subscription_id&&Array.isArray(payment.product_cart)&&payment.product_cart.length===1&&payment.product_cart[0].product_id===order.product_id&&payment.product_cart[0].quantity===1);}
export function csvCell(s){const v=String(s??'');return '"'+(/^[\s\uFEFF]*[=+\-@]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';}

export function filterMocks(profile='all',language='all',country='IN'){const region=examPackRegion(country);return catalogForRegion(region).filter(m=>(profile==='all'||m.profile===profile)&&(language==='all'||(region==='IN'?m.language:m.mode)===language));}
// One preview per exam profile, independent of pagination, filters or sort order.
export function freePreviewMocks(country='IN'){
 const seen=new Set();
 return catalogForRegion(country).filter(m=>{if(seen.has(m.profile))return false;seen.add(m.profile);return true;});
}
export function freePreviewMock(id){
 return [...freePreviewMocks('IN'),...freePreviewMocks('US')].find(m=>m.id===id)||null;
}
export function mockPreviewHref(m){return '/exam-typing-practice/?country='+(m.id.startsWith('us-mock-')?'US':'IN')+'&profile='+encodeURIComponent(m.profile)+'&lang='+encodeURIComponent(m.language)+(freePreviewMock(m.id)?'&preview='+encodeURIComponent(m.id):'');}
export function mockCountLabel({items,total}){return total?'Showing '+items.length+' of '+total+' '+(total===1?'mock':'mocks'):'0 mocks';}
export function examCheckoutState(config,state,country,signedIn=false,order={}){
 const quote=examPackPrice(country);
 const available=!!config?.examPack&&config.currency===quote.currency&&config.price===quote.amount;
 const pending=state==='ordered'&&order.manualPending;
 const resumable=state==='ordered'&&!pending&&!order.manualRejected&&!config?.manual&&(!order.provider||order.provider===config?.examProvider)&&(!order.currency||order.currency===quote.currency);
 const canOrder=available&&(state==='unpaid'||resumable);
 return {available,canOrder,canPay:canOrder&&signedIn,canSignIn:canOrder&&!signedIn,manual:canOrder&&!!config?.manual,quote};
}

export const MOCK_PREVIEW_LIMIT=8;
export function mockCatalogPage(profile='all',language='all',expanded=false,country='IN'){const matches=filterMocks(profile,language,country);return {total:matches.length,items:expanded?matches:matches.slice(0,MOCK_PREVIEW_LIMIT),canExpand:matches.length>MOCK_PREVIEW_LIMIT};}
