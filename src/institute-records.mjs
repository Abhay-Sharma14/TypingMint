import {artwork} from './institute-design.mjs';
import {completedResult,reviewLabel} from './business-dashboard-core.mjs';
export function attempts(data){
 const batches=new Map(data.batches.map(b=>[b.id,b]));
 return data.invites.filter(i=>i.completed_at&&completedResult(i)&&batches.has(i.batch_id)).map(i=>{
  const batch=batches.get(i.batch_id);
  return {...i,batch,student:i.candidate_identity||i.label,passed:reviewLabel(i.result,batch)==='Pass'};
 }).sort((a,b)=>b.completed_at-a.completed_at||a.id.localeCompare(b.id));
}
export function studentHistory(rows,selected){
 // Keep changes comparable across batches. Unlinked attempts stand alone.
 const list=rows.filter(i=>i.id===selected.id||(selected.student_ref&&i.student_ref===selected.student_ref))
  .sort((a,b)=>a.completed_at-b.completed_at||a.id.localeCompare(b.id));
 const comparable=list.filter(i=>i.batch.language===selected.batch.language&&i.batch.seconds===selected.batch.seconds);
 const first=comparable[0].result,last=comparable.at(-1).result;
 return {list,comparable,delta:last.wpm-first.wpm,accuracyDelta:last.accuracy-first.accuracy};
}
export const verifyPath=id=>'/api/growth/verify/'+id;
export function printSheet(r,qr,origin='https://typingmint.com'){return artwork(r,qr,origin);}
