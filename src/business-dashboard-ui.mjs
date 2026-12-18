import {businessLanguages} from './monetize-core.mjs';
import {demoBusiness,businessCSV,escapeDashboard as e,candidateStatus,BUSINESS_PAGE_SIZE} from './business-dashboard-core.mjs';
import {dashboardQuota,dashboardKPIs,dashboardBatches,dashboardRows,dashboardBatchOptions} from './business-dashboard-view.mjs';
const $=id=>document.getElementById(id);
const label=code=>{try{return new Intl.DisplayNames(['en'],{type:'language'}).of(code)||code}catch{return code}};
const option=(value,text,selected=false)=>`<option value="${e(value)}"${selected?' selected':''}>${e(text)}</option>`;
export async function initBusinessDashboard(api,activeAccount){
 let data=demoBusiness(),demo=true,page=0,busy=false,connected=false,submitBusy=false;
 const root=$('business-dashboard'),dialog=$('biz-dialog'),body=$('biz-dialog-body'),notice=$('biz-dialog-status');
 const status=text=>{$('monetize-status').textContent=text;};
 const detail=text=>{notice.textContent=text;};
 const open=(title,html)=>{$('biz-dialog-title').textContent=title;body.innerHTML=html;detail('');if(!dialog.open)dialog.showModal();};
 function rows(){const result=dashboardRows(data,$('biz-search').value,$('biz-batch-filter').value,page);page=result.current;$('biz-rows').innerHTML=result.html;$('biz-prev').disabled=page===0;$('biz-next').disabled=page+1>=result.pages;$('biz-count').textContent=result.total?'Showing '+(page*BUSINESS_PAGE_SIZE+1)+'–'+Math.min((page+1)*BUSINESS_PAGE_SIZE,result.total)+' of '+result.total+' candidates':'0 candidates';}
 function render(){
  $('biz-quota').textContent=dashboardQuota(data);$('biz-kpis').innerHTML=dashboardKPIs(data,demo);$('biz-batches').innerHTML=dashboardBatches(data);
  const old=$('biz-batch-filter').value;$('biz-batch-filter').innerHTML=dashboardBatchOptions(data);if(data.batches.some(b=>b.id===old))$('biz-batch-filter').value=old;
  $('biz-evaluation-label').textContent=demo?'Sample evaluations':'Live evaluations';$('biz-live-tools').hidden=demo||!data.organization;$('biz-setup').hidden=demo||!!data.organization;rows();
 }
 async function refresh(){
  if(busy)return;busy=true;$('biz-refresh').disabled=true;
  try{const config=await api('config');connected=!!config.business;
   if(!connected){status(demo?'Demo preview · Sample data, read-only. Explore before connecting your organization.':'Pilot connection unavailable. Displaying your last loaded results.');return;}
   if(!activeAccount()){status('Demo preview · Sample data, read-only. Sign in to create your own organization.');$('biz-login').hidden=false;return;}
   const next=await api('business/dashboard');if(demo&&dialog.open)dialog.close();data=next;demo=false;render();$('biz-login').hidden=true;status(data.organization?'Private organization · '+data.organization.name:'Create your organization to start a free pilot.');
  }catch{status(demo?'Demo preview · Sample data, read-only. Pilot service is not connected.':'Pilot connection interrupted. Displaying your last loaded results. Retry when ready.');}
  finally{busy=false;$('biz-refresh').disabled=false;$('biz-refresh').hidden=!connected&&!activeAccount();}
 }
 function exportCSV(){const blob=new Blob([businessCSV(data,demo)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=demo?'TypingMint-demo-assessment-results.csv':'TypingMint-assessment-results.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function demoNote(){return '<p class="biz-demo-note">This is a read-only demo. No data is saved and no invitations are sent.</p>';}
 function bindForm(fn){const form=body.querySelector('form');if(!form||demo)return;form.onsubmit=async event=>{event.preventDefault();if(submitBusy)return;submitBusy=true;const b=event.submitter;if(b)b.disabled=true;try{await fn(new FormData(form));await refresh();}catch(err){detail(err.message||'Could not complete the action. Please try again.');}finally{submitBusy=false;if(b)b.disabled=false;}};}
 function setup(){
  open('Create your pilot organization',`<form class="biz-form"><label>Organization name<input class="field" name="name" maxlength="80" required></label><label>Organization type<select class="field" name="kind"><option value="institute">Coaching institute</option><option value="employer">Employer or recruiter</option></select></label><label class="biz-check"><input type="checkbox" name="terms" required> I will inform candidates how results are used, review results fairly, and accept the <a href="/privacy/">privacy notice</a>.</label><button class="btn primary">Create pilot organization</button></form>`);
  bindForm(async f=>{await api('business/create',{name:f.get('name'),kind:f.get('kind'),terms:f.has('terms')});dialog.close();});
 }
 function createBatch(){
  if(!demo&&!data.organization)return setup();
  open('Create New Batch',`${demo?demoNote():''}<form class="biz-form"><label>Batch title<input class="field" name="title" maxlength="80" placeholder="e.g. SSC Prep Batch B" required></label><label>Language<select class="field" name="language">${businessLanguages.map(l=>option(l,label(l))).join('')}</select></label><label>Duration<select class="field" name="seconds">${[60,180,300,600].map(n=>option(n,n/60+' min',n===300)).join('')}</select></label><div class="biz-form-pair"><label>Review threshold (WPM)<input class="field" name="wpm" type="number" min="0" max="200" value="40" required></label><label>Accuracy threshold (%)<input class="field" name="accuracy" type="number" min="0" max="100" value="95" required></label></div><button class="btn primary" ${demo||data.batches.length>=5?'disabled':''}>${demo?'Create batch — preview only':'Create batch'}</button></form>`);
  bindForm(async f=>{await api('business/batch',{title:f.get('title'),language:f.get('language'),seconds:Number(f.get('seconds')),minWpm:Number(f.get('wpm')),minAccuracy:Number(f.get('accuracy'))});dialog.close();});
 }
 function invite(batchId='',reference='',replacement=false,oldInviteId=''){
  if(!demo&&!data.organization)return setup();
  if(!data.batches.length)return createBatch();
  open(replacement?'Resend invitation': 'Invite Candidates',`${demo?demoNote():''}${replacement?'<p class="biz-demo-note">Original invitation links are not stored. Generate a new link and share it privately. This uses one more invitation slot; the old link stays active until expiry or revocation.</p>':''}<form class="biz-form"><label>Assessment<select class="field" name="batch">${data.batches.map(b=>option(b.id,b.title,b.id===batchId)).join('')}</select></label><label>Candidate reference<input class="field" name="reference" maxlength="60" value="${e(reference)}" placeholder="CAND-001 (avoid sensitive personal information)" required></label><button class="btn primary" ${demo||data.invites.length>=50?'disabled':''}>${demo?'Generate link — preview only':'Generate individual link'}</button></form><div id="biz-invite-created" hidden><label for="biz-invite-link">Copy now: link is shown only once</label><input id="biz-invite-link" class="field" readonly><button type="button" data-biz-action="copy" class="btn">Copy invitation link</button></div>${replacement&&!demo&&oldInviteId?'<button class="btn" type="button" data-biz-action="revoke" data-id="'+e(oldInviteId)+'">Revoke original invitation</button>':''}`);
  bindForm(async f=>{const result=await api('business/invite',{batchId:f.get('batch'),label:f.get('reference')});$('biz-invite-link').value=result.link;$('biz-invite-created').hidden=false;body.querySelector('form').hidden=true;detail('Invitation generated. Copy and share the link privately.');});
 }
 function settings(b){if(!b)return;open('Batch settings',`${demo?demoNote():''}<h3>${e(b.title)}</h3><dl class="biz-detail-list"><dt>Language</dt><dd>${e(label(b.language))}</dd><dt>Duration</dt><dd>${e(b.seconds/60)} minutes</dd><dt>Minimum WPM</dt><dd>${e(b.min_wpm)}</dd><dt>Minimum accuracy</dt><dd>${e(b.min_accuracy)}%</dd></dl><p class="mint-note">Existing batch settings are read-only in the pilot to keep candidate prompts and evaluation thresholds consistent. Create a new batch to change them.</p>`);}
 function candidate(i){if(!i)return;const b=data.batches.find(x=>x.id===i.batch_id),r=i.result;
  open('Candidate details',`${demo?demoNote():''}<h3>${e(i.label)}</h3><p>${e(b?.title||'Assessment')}</p><dl class="biz-detail-list"><dt>Completion status</dt><dd>${candidateStatus(i)}</dd><dt>Net WPM</dt><dd>${r?e(r.wpm):'—'}</dd><dt>Accuracy</dt><dd>${r?e(r.accuracy)+'%':'—'}</dd><dt>Errors</dt><dd>${r?e(r.errors):'—'}</dd><dt>Threshold review</dt><dd>${r&&b?(r.wpm>=b.min_wpm&&r.accuracy>=b.min_accuracy?'Meets thresholds':'Needs review'):'Not evaluated'}</dd></dl>${!demo&&!i.result&&i.expires_at>Date.now()?'<button class="btn" type="button" data-biz-action="revoke" data-id="'+e(i.id)+'">Revoke invitation</button>':''}`);}
 $('biz-search').addEventListener('input',()=>{page=0;rows();});$('biz-batch-filter').addEventListener('change',()=>{page=0;rows();});
 root.addEventListener('click',async event=>{const target=event.target.closest('[data-biz-action]');if(!target||target.disabled)return;const act=target.dataset.bizAction,id=target.dataset.id,b=data.batches.find(x=>x.id===id),i=data.invites.find(x=>x.id===id);
  if(act==='batch')createBatch();else if(act==='invite')invite(id);else if(act==='settings')settings(b);else if(act==='detail')candidate(i);else if(act==='resend'&&i)invite(i.batch_id,i.label,true,i.id);
  else if(act==='results'){if(!b)return;$('biz-batch-filter').value=id;$('biz-search').value='';page=0;rows();$('biz-candidates').scrollIntoView({block:'start'});$('biz-search').focus({preventScroll:true});}
  else if(act==='prev'){page--;rows();}else if(act==='next'){page++;rows();}else if(act==='export')exportCSV();else if(act==='setup'&&!demo)setup();else if(act==='refresh')await refresh();else if(act==='close')dialog.close();
  else if(act==='copy'){try{await navigator.clipboard.writeText($('biz-invite-link').value);detail('Link copied. Share privately.');}catch{$('biz-invite-link').select();detail('Copy the selected link.');}}
  else if(act==='revoke'&&!demo&&i&&confirm('Revoke this invitation?')){try{await api('business/revoke',{inviteId:i.id});dialog.close();await refresh();}catch(err){detail(err.message);}}
  else if(act==='delete'&&!demo&&confirm('Delete this organization, batches and all candidate results permanently?')){try{await api('business/delete');await refresh();}catch(err){status(err.message);}}
 });
 render();await refresh();
}
