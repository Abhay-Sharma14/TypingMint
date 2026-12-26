import {completedResult,reviewLabel,escapeDashboard as e} from './business-dashboard-core.mjs';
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
export function printSheet(r,qr){
 const date=ms=>new Date(ms).toISOString().slice(0,10);
 const logo=/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(r.logo||'')?'<img alt="" src="'+e(r.logo)+'">':'';
 return `<article class="tm-sheet">${logo}<strong dir="auto">${e(r.issuer)}</strong>
 <h3>Typing Performance Certificate</h3><small>Presented to</small><h2 dir="auto">${e(r.recipient)}</h2>
 <p>Met the institute’s typing targets · ${e(r.language.toUpperCase())} · ${r.seconds/60} min</p>
 <div><div><strong>${e(r.wpm)}</strong><small>Net WPM</small></div><div><strong>${e(r.accuracy)}%</strong><small>Accuracy</small></div></div>
 <a href="${verifyPath(r.id)}"><img width="96" height="96" src="${qr}" alt="Verify record"></a>
 <small>Scan to verify · ${r.id}</small><p>Tested ${date(r.completed_at)} · Issued ${date(r.issued_at)} UTC</p>
 <small>Powered by TypingMint · Unproctored assessment · Not a government qualification</small></article>`;
}
