import {sheetStyles,downloadSheets} from './institute-design.mjs';
import {attempts,studentHistory,printSheet,verifyPath} from './institute-records.mjs';
import {escapeDashboard as e} from './business-dashboard-core.mjs';
const date=ms=>new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const diff=n=>(n>0?'+':'')+Number(n.toFixed(2));
async function printRecords(w,fetchSheets){
 try{
  const [{default:qr},{sheets}]=await Promise.all([import('./qrcode-vendor.mjs'),fetchSheets()]);
  const art=sheets.map(r=>{
   const code=qr(0,'M');code.addData(location.origin+verifyPath(r.id));code.make();
   return printSheet(r,code.createDataURL(7,28),location.origin);
  });
  if(!w)return await downloadSheets(art,'TypingMint-'+(sheets.length===1?sheets[0].id:'certificates'));
  if(w.closed)return;
  const doc=w.document;
  doc.title='Institute certificates';
  const style=doc.createElement('style');style.textContent=sheetStyles;doc.head.append(style);
  doc.body.innerHTML='<main id="sheets">'+art.join('')+'</main>';
  await Promise.all([...doc.querySelectorAll('image')].map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode();}));
  if(!w.closed)w.print();
 }catch(error){if(w&&!w.closed)w.close();throw error;}
}
export function showRecords({data,api,open,body,detail,dialog,refresh,upgrade}){
 const rows=attempts(data),pro=data.organization.plan==='pro';
 const selected=new Set();
 open('Student progress & certificates',`<section class="tm-records">
 <p>Link completed attempts with a shared student ID to track progress across batches. Check identities before linking.</p>
 <div class="tm-controls"><input class="field" type="search" placeholder="Name, roll no. or ID" aria-label="Search results">
 <select class="field" aria-label="Batch"><option value="">All batches</option>${data.batches.map(b=>`<option value="${e(b.id)}">${e(b.title)}</option>`).join('')}</select>
 <button class="btn" data-op="all">Select passing</button><button class="btn" data-op="issued">Select issued</button><button class="btn" data-op="clear">Clear</button></div>
 <p class="tm-empty" role="status" hidden></p>
 <div class="tm-scroll"><table><thead><tr><th>Student</th><th>Batch</th><th>Score</th><th>History</th><th>Certificate</th></tr></thead><tbody></tbody></table></div>
 <div class="tm-trend" hidden></div>
 <p role="status" class="tm-count"></p>
 <label class="tm-link-label" for="tm-student-id">Link selected attempts to a Student ID</label>
 <div class="tm-controls tm-link-row"><input id="tm-student-id" class="field" maxlength="40" placeholder="Student ID, e.g. A-042" aria-label="Student ID">
 <button class="btn" data-op="link">Link attempts</button><button class="btn" data-op="unlink">Unlink</button></div>
 <p>Only passing attempts qualify. QR links show the issuer, masked recipient, language, duration, dates and scores. Share links privately.</p>
 <div class="tm-controls tm-record-actions">
 <div class="tm-controls"><button class="btn" data-op="pdf">Download PDF</button><button class="btn" data-op="print">Print</button></div>
 <button class="btn primary" data-op="issue">${pro?'Issue selected':'Upgrade to issue →'}</button></div></section>`);
 const root=body.querySelector('.tm-records'),[search,ref]=root.querySelectorAll('input'),filter=root.querySelector('select'),table=root.querySelector('tbody'),trend=root.querySelector('.tm-trend');
 let visible=[],busy=false;
 const empty=root.querySelector('.tm-empty'),scroll=root.querySelector('.tm-scroll');
 const button=op=>root.querySelector('[data-op="'+op+'"]');
 function count(){
  const none=selected.size===0;
  for(const op of ['clear','link','unlink','pdf','print'])button(op).disabled=none;
  button('issue').disabled=pro&&none;
  root.querySelector('.tm-count').textContent=selected.size+' selected · '+visible.length+' completed results · Up to 25 at once';
 }
 function draw(){
  visible=rows.filter(i=>(!filter.value||filter.value===i.batch_id)&&[i.student,i.student_ref,i.label].some(v=>v?.toLowerCase().includes(search.value.trim().toLowerCase())));
  const noResults=visible.length===0;
  scroll.hidden=noResults;
  empty.hidden=!noResults;
  const filtered=filter.value||search.value.trim();
  empty.textContent=!noResults?'':filtered?'No matching completed tests.'
   :'No completed tests yet. Results will appear here once students finish a timed test.';
  ref.disabled=button('all').disabled=button('issued').disabled=noResults;
  table.innerHTML=visible.map(i=>`<tr data-id="${i.id}"><td><label><input type="checkbox" ${selected.has(i.id)?'checked':''}> ${e(i.student)}</label><small>${e(i.student_ref||'Unlinked')} · ${date(i.completed_at)}</small></td>
   <td>${e(i.batch.title)}<small>${e(i.batch.language)} · ${i.batch.seconds/60} min</small></td>
   <td>${i.result.wpm} WPM · ${i.result.accuracy}%<small>${i.passed?'Pass':'Below target'}</small></td>
   <td><button class="btn" data-op="history">Progress</button></td>
   <td>${i.revoked_at?'Revoked':i.certificate_id?`<a target="_blank" rel="noopener" href="${verifyPath(i.certificate_id)}">Verify ↗</a> <button class="btn" data-op="revoke">Revoke</button>`:i.passed?'Eligible':'—'}</td></tr>`).join('');
  count();
 }
 function history(i){
  const {list,comparable,delta,accuracyDelta}=studentHistory(rows,i);
  trend.hidden=false;
  trend.innerHTML=`<strong>${e(i.student_ref||i.student)} · ${list.length} completed</strong>
   <p>${e(i.batch.language.toUpperCase())} · ${i.batch.seconds/60} min · ${comparable.length>1?'First to latest: '+diff(delta)+' WPM · '+diff(accuracyDelta)+' accuracy points':'One comparable test. Link another attempt for a trend.'}</p>
   ${list.map(x=>`<div>${date(x.completed_at)} · ${e(x.batch.title)} · ${e(x.batch.language)} · ${x.batch.seconds/60} min <b>${x.result.wpm} WPM · ${x.result.accuracy}%</b></div>`).join('')}`;
  trend.scrollIntoView({block:'nearest'});
 }
 search.oninput=filter.onchange=()=>{selected.clear();trend.hidden=true;draw();};
 table.onchange=ev=>{
  const id=ev.target.closest('tr').dataset.id;
  if(!ev.target.checked)selected.delete(id);
  else if(selected.size<25)selected.add(id);
  else{ev.target.checked=false;detail('Select up to 25 at a time.');}
  count();
 };
 root.onclick=async ev=>{
  const action=ev.target.closest('[data-op]')?.dataset.op;if(!action||busy)return;
  const row=rows.find(i=>i.id===ev.target.closest('tr')?.dataset.id);
  detail('');
  if(action==='history')return history(row);
  if(action==='issue'&&!pro)return upgrade();
  if(action==='clear'||action==='all'||action==='issued'){
   selected.clear();
   if(action==='issued')for(const i of visible.filter(i=>i.certificate_id&&!i.revoked_at).slice(0,25))selected.add(i.id);
   if(action==='all')for(const i of visible.filter(i=>i.passed&&!i.certificate_id).slice(0,25))selected.add(i.id);
   return draw();
  }
  const chosen=action==='revoke'?[row]:rows.filter(i=>selected.has(i.id));
  if(!chosen.length)return detail('Select at least one completed test.');
  const payload={inviteIds:chosen.map(i=>i.id)};
  let op=action;
  if(action==='issue'){
   if(chosen.some(i=>!i.passed||i.certificate_id))return detail('Choose passing results that have not been issued yet.');
   if(!confirm('Issue '+chosen.length+' certificate(s)? Confirm the names or roll numbers and permission to share the listed results via QR.\n'+chosen.map(i=>i.student).join(', ')))return;
   payload.approved=true;
  }else if(action==='link'||action==='unlink'){
   op='link';payload.studentRef=action==='link'?ref.value.trim().toUpperCase():'';
   if(action==='link'&&!payload.studentRef)return detail('Enter the student ID first.');
   const other=rows.filter(i=>i.student_ref===payload.studentRef&&!selected.has(i.id));
   if(!confirm((payload.studentRef?'Link to '+payload.studentRef+'? Existing attempts: '+other.length:'Unlink from history?')+'\n'+[...new Set([...chosen,...other].map(i=>i.student))].join(', ')))return;
  }else if(action==='revoke'&&!confirm('Permanently revoke the certificate for '+row.student+'? Its QR will show Revoked.'))return;
  const request=()=>api('business/records/'+op,payload);
  busy=true;root.inert=true;
  try{
   if(action==='print'||action==='pdf'){
    op='print';
    if(chosen.some(i=>!i.certificate_id||i.revoked_at))return detail('Select active issued certificates to print.');
    if(action==='pdf'){await printRecords(null,request);return;}
    const w=window.open('','_blank');if(!w)return detail('Allow pop-ups to print.');
    w.document.body.textContent='Preparing certificates…';
    await printRecords(w,request);return;
   }
   const result=await request();
   if(action==='issue'&&dialog.open&&root.isConnected){
    for(const r of result.issued)rows.find(i=>i.id===r.invite_id).certificate_id=r.id;
    draw();detail('Issued '+result.issued.length+'. Choose Download PDF or Print.');
   }else if(root.isConnected&&dialog.open){
    if(action==='revoke')row.revoked_at=Date.now();
    else for(const i of chosen)i.student_ref=payload.studentRef||null;
    selected.clear();trend.hidden=true;draw();
    detail(action==='revoke'?'Certificate revoked.':payload.studentRef?'Linked to '+payload.studentRef+'. Open Progress to see the history.':'Attempts unlinked.');
   }
   await refresh();
  }catch(error){if(root.isConnected)detail(error.message);}
  finally{busy=false;root.inert=false;}
 };
 draw();
}
