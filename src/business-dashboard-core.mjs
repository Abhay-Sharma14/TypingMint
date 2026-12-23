import {csvCell} from './monetize-core.mjs';
import {PILOT_BATCH_LIMIT,PILOT_INVITE_LIMIT} from './plans.mjs';
export {PILOT_BATCH_LIMIT,PILOT_INVITE_LIMIT};
export const BUSINESS_PAGE_SIZE=8;
export const escapeDashboard=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function demoBusiness(){
 const batches=[
 {id:'demo-a',title:'SSC CGL Prep · Batch A',language:'en',seconds:600,min_wpm:40,min_accuracy:95,created_at:Date.UTC(2026,11,7),type:'Exam preparation'},
 {id:'demo-b',title:'Junior Software Engineer Screen',language:'en',seconds:300,min_wpm:45,min_accuracy:95,created_at:Date.UTC(2026,11,10),type:'Hiring assessment'}
 ];
 const scores=[[38,40,42,45,37,43,44,41,46,42],[49,52,56,51,54,57,48,53,55,50,56,52,54,52]];
 const invites=batches.flatMap((b,j)=>Array.from({length:j?16:12},(_,i)=>({id:b.id+'-'+i,batch_id:b.id,label:(j?'Candidate B-':'Student A-')+String(i+1).padStart(2,'0'),started_at:i<scores[j].length?Date.UTC(2026,11,12):0,expires_at:8640000000000000,result:i<scores[j].length?{wpm:scores[j][i],accuracy:(j?97:96)+(i%2),errors:3,seconds:b.seconds}:null})));
 const recent=[0,12,10,26,1,13,2,14].map(i=>invites[i]);
 return {organization:{id:'demo',name:'Sample organization',kind:'institute'},batches,invites:[...recent,...invites.filter(i=>!recent.includes(i))]};
}
export const reviewLabel=(r,b)=>!r||!b?'—':r.wpm>=b.min_wpm&&r.accuracy>=b.min_accuracy?'Pass':r.wpm>=b.min_wpm*.9&&r.accuracy>=b.min_accuracy-3?'Needs review':'Fail';
export function summarizeBusiness(data,batchId){
 const invites=(data.invites||[]).filter(i=>!batchId||i.batch_id===batchId),completed=invites.filter(i=>i.result&&Number.isFinite(i.result.wpm)&&Number.isFinite(i.result.accuracy));
 const average=key=>completed.length?completed.reduce((sum,i)=>sum+i.result[key],0)/completed.length:null;
 return {batches:data.batches.length,invited:invites.length,completed:completed.length,wpm:average('wpm'),accuracy:average('accuracy'),passRate:completed.length?100*completed.filter(i=>reviewLabel(i.result,data.batches.find(b=>b.id===i.batch_id))==='Pass').length/completed.length:null};
}
export const displayAverage=(value,suffix)=>value===null?'—':value.toFixed(1)+suffix;
export function candidateStatus(i,now=Date.now()){return i.result?'Completed':i.expires_at<=now?'Expired / revoked':i.started_at?'In progress':'Pending';}
// Label duplicates consistently across sorting, filtering and pagination, without changing stored references.
export function candidateReferences(invites){
 const groups=new Map(),labels=new Map();
 for(const invite of invites){
  const key=String(invite.label??'').trim().toLowerCase();
  const group=groups.get(key)||[];group.push(invite);groups.set(key,group);
 }
 for(const group of groups.values()){
  group.sort((a,b)=>(a.created_at??0)-(b.created_at??0)||String(a.id??'').localeCompare(String(b.id??'')));
  group.forEach((invite,index)=>labels.set(invite,group.length>1?invite.label+' · Attempt '+(index+1):invite.label));
 }
 return labels;
}
export function pilotLimits(data){
 const free=!!data.organization&&data.organization.plan!=='pro';
 const batchLimit=free&&data.batches.length>=PILOT_BATCH_LIMIT;
 const usage=free?Math.max(data.batches.length/PILOT_BATCH_LIMIT,data.invites.length/PILOT_INVITE_LIMIT):0;
 return {free,batchLimit,usage};
}
export function filterCandidates(data,{query='',batch='all'}={}){
 const q=String(query).trim().toLowerCase(),byId=new Map(data.batches.map(b=>[b.id,b.title]));
 return data.invites.filter(i=>(batch==='all'||i.batch_id===batch)&&(!q||[i.label,byId.get(i.batch_id)].some(v=>String(v??'').toLowerCase().includes(q))));
}
export function businessCSV(data,demo=false){
 const headers=['Candidate reference','Assessment','Language','Net WPM','Accuracy','Errors','Completion status','Review'];
 if(demo)headers.unshift('Data source');
 const rows=[headers],labels=candidateReferences(data.invites);
 for(const i of data.invites){const b=data.batches.find(b=>b.id===i.batch_id);const row=[labels.get(i),b?.title,b?.language,i.result?.wpm,i.result?.accuracy,i.result?.errors,candidateStatus(i),reviewLabel(i.result,b)];if(demo)row.unshift('DEMO / SAMPLE');rows.push(row);}
 return rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
