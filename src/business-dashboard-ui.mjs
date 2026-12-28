import {showRecords} from './institute-ui.mjs';
import {signOut,checkPilotSession} from './account-client.mjs';
import {businessUpgrade} from './business-commerce.mjs';
import {proUpgradeSummary} from './plans.mjs';
import {businessLanguages} from './monetize-core.mjs';
import {reviewLabel,thresholdValues,completedResult,businessCSV,escapeDashboard as e,candidateStatus,candidateReferences,pilotLimits,invitationQuota,quotaWarning,BUSINESS_PAGE_SIZE} from './business-dashboard-core.mjs';
import {dashboardTitle,maskOwnerEmail,dashboardHeading,dashboardQuota,dashboardKPIs,dashboardBatches,dashboardRows,dashboardBatchOptions} from './business-dashboard-view.mjs';
const $=id=>document.getElementById(id);
const label=code=>{try{return new Intl.DisplayNames(['en'],{type:'language'}).of(code)||code}catch{return code}};
const option=(value,text,selected=false)=>`<option value="${e(value)}"${selected?' selected':''}>${e(text)}</option>`;
export async function initBusinessDashboard(api,activeAccount,checkSession=checkPilotSession){
 let data={organization:null,batches:[],invites:[]},demo=true,page=0,pending=null,failed=false,connected=false,submitBusy=false;
 const generatedLinks=new Map();
 let commerce={},country=$('site-country')?.dataset?.country;
 const root=$('business-dashboard'),dialog=$('biz-dialog'),body=$('biz-dialog-body'),notice=$('biz-dialog-status');
 const status=text=>{$('biz-notice').hidden=!text;$('monetize-status').textContent=text;};
 const detail=text=>{notice.textContent=text;};
 const open=(title,html)=>{$('biz-dialog-title').textContent=title;body.innerHTML=html;detail('');if(!dialog.open)dialog.showModal();};
 $('biz-live-tools').open=false;
 function rows(){
  const empty=!data.invites.length;
  $('biz-filters').hidden=$('biz-activity').hidden=empty;
  $('biz-empty-activity').hidden=!empty;
  if(empty){page=0;$('biz-search').value='';}
  const batch=$('biz-batch-filter').value;const ranked=batch&&batch!=='all'?{...data,invites:[...data.invites].sort((a,b)=>(b.result?.wpm??-1)-(a.result?.wpm??-1)||(b.result?.accuracy??-1)-(a.result?.accuracy??-1))}:data;const result=dashboardRows(ranked,$('biz-search').value,batch,page);page=result.current;$('biz-rows').innerHTML=result.html;$('biz-prev').disabled=page===0;$('biz-next').disabled=page+1>=result.pages;$('biz-count').textContent=result.total===1?'1 candidate':result.total?'Showing '+(page*BUSINESS_PAGE_SIZE+1)+'–'+Math.min((page+1)*BUSINESS_PAGE_SIZE,result.total)+' of '+result.total+' candidates':'0 candidates';}
 function renderCommerce(){
  const offer=businessUpgrade(country,commerce);
  $('biz-plan-price').textContent=offer.label;
  $('biz-pay').hidden=$('biz-checkout-note').hidden=!offer.checkout;
  $('biz-request').className=offer.checkout?'btn':'btn primary';
  $('biz-pay').textContent=offer.cta;
  const whatsapp=$('biz-whatsapp');whatsapp.hidden=!offer.checkout||!offer.whatsapp;
  if(offer.whatsapp)whatsapp.href=offer.whatsapp;else whatsapp.removeAttribute?.('href');
  $('biz-checkout-note').textContent='Activation is confirmed after payment verification.';
 }
 function render(){
  const heading=$('biz-heading'),html=dashboardHeading(data.organization,activeAccount()?.email);
  if(heading.innerHTML!==html)heading.innerHTML=html;
  const {free,batchLimit}=pilotLimits(data),warning=quotaWarning(data);
  $('biz-upgrade').hidden=demo||!free;
  const noBatches=!data.batches.length;
  $('biz-invite').disabled=noBatches;
  $('biz-invite-hint').tabIndex=noBatches?0:-1;
  $('biz-invite-hint').title=noBatches?'Create a batch first to invite candidates':'';
  $('biz-invite-tip').hidden=!noBatches;
  const create=root.querySelector('[data-biz-action=batch]');
  create.textContent=!demo&&batchLimit?'🔒 Upgrade to Add Batch':'+ Create New Batch';
  $('biz-quota-warning').hidden=demo||!warning;
  $('biz-limit-message').textContent=warning;
  $('biz-warning-price').hidden=!free;
  $('biz-upgrade-cta').hidden=!free;
  renderCommerce();
  $('biz-quota').textContent=dashboardQuota(data);$('biz-kpis').innerHTML=dashboardKPIs(data,demo);$('biz-batches').innerHTML=dashboardBatches(data);
  const old=$('biz-batch-filter').value;$('biz-batch-filter').innerHTML=dashboardBatchOptions(data);if(data.batches.some(b=>b.id===old))$('biz-batch-filter').value=old;
  $('biz-records').hidden=demo||!data.organization;
  $('biz-export').disabled=demo||!data.organization||!data.invites.length;$('biz-live-tools').hidden=demo||!data.organization;$('biz-setup').hidden=demo||!!data.organization;rows();
 }
 function refresh(){
  if(!pending)pending=loadDashboard().finally(()=>{pending=null;});
  return pending;
 }
 async function loadDashboard(){
  failed=false;$('biz-refresh').disabled=true;
  let stage='growth/config';
  try{const config=await api('config');connected=!!config.business;commerce=config.businessCommerce||{};renderCommerce();
   if(!connected){status('Pilot early access — connect when enabled.');$('biz-login').hidden=true;return;}
   if(demo){
    stage='account/session';
    await checkSession();
   }
   if(!activeAccount()){status('Sign in to create your own organization.');$('biz-login').hidden=false;return;}
   $('biz-login').hidden=true;
   stage='business/dashboard';
   const next=await api('business/dashboard');stage='dashboard display';if(demo&&dialog.open)dialog.close();data=next;demo=false;for(const id of generatedLinks.keys())if(!data.invites.some(i=>i.id===id&&candidateStatus(i)==='Pending'))generatedLinks.delete(id);render();$('biz-login').hidden=true;status(data.organization?'':'Signed in as '+maskOwnerEmail(activeAccount().email)+' · Create your organization to start a free pilot.');
  }catch(error){
   failed=true;$('biz-login').hidden=true;
   commerce={};renderCommerce();
   if(error.status===401){
    if(dialog.open)dialog.close();
    generatedLinks.clear();
    data={organization:null,batches:[],invites:[]};demo=true;render();
    $('biz-login').hidden=false;status('Session changed. Reload to reconnect your account.');return;
   }
   if(['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname)){
    const reason=error.status?'HTTP '+error.status:error.name;
    status('Pilot refresh failed at '+stage+' ('+reason+'). Retry with Refresh.');
    if(stage==='dashboard display')console.error('Pilot dashboard display failed',error);
    return;
   }
   status(demo?'Could not load the pilot dashboard. Retry with Refresh.':'Pilot connection interrupted. Displaying your last loaded results. Retry when ready.');}
  finally{$('biz-refresh').disabled=false;$('biz-refresh').hidden=!connected&&!activeAccount();}
 }
 function exportCSV(){const blob=new Blob([businessCSV(data,demo)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=demo?'TypingMint-demo-assessment-results.csv':'TypingMint-assessment-results.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function demoNote(){return '<p>Connect your pilot account or <a href="/for-business/#early-access">request early access</a>.</p>';}
 function bindForm(fn,onError){const form=body.querySelector('form');if(!form||demo)return;form.onsubmit=async event=>{event.preventDefault();if(submitBusy)return;submitBusy=true;const b=event.submitter;if(b)b.disabled=true;try{await fn(new FormData(form));await refresh();}catch(err){if(onError)await onError(err);else detail(err.message||'Could not complete the action. Please try again.');}finally{submitBusy=false;if(b)b.disabled=false;}};}
 function setup(){
  open('Create your pilot organization',`<form class="biz-form"><label>Organization name<input class="field" name="name" maxlength="80" required></label><label>Contact WhatsApp (optional)<input class="field" name="whatsapp" maxlength="40" type="tel"></label><label>Organization type<select class="field" name="kind"><option value="institute">Coaching institute</option><option value="employer">Employer or recruiter</option></select></label><label class="biz-check"><input type="checkbox" name="terms" required> I will inform candidates how results are used, review results fairly, and accept the <a href="/privacy/">privacy notice</a>.</label><button class="btn primary">Create pilot organization</button></form>`);
  bindForm(async f=>{await api('business/create',{name:f.get('name'),kind:f.get('kind'),whatsapp:f.get('whatsapp'),terms:f.has('terms')});dialog.close();});
 }
 function requirePilot(){
  if(!demo)return true;
  if(failed||activeAccount()){
   open('Could not load your dashboard','<p>'+e($('monetize-status').textContent)+'</p><button type="button" class="btn primary" data-biz-action="retry-pilot">Retry connection</button>');
   return false;
  }
  open('Connect your business account',connected?'<p>Sign in to manage batches and invitations. Your candidates do not need an account.</p><a class="btn primary" href="/auth/business/">Sign in to continue</a>':(['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 ? '<p>Business connection unavailable. Run <code>npm run dev:business</code> from the project root, then check businessEnabled and businessMissing.</p><a class="btn" href="/api/account/config" target="_blank" rel="noopener">Check local configuration ↗</a> '
 : '<p>The business service is not connected yet. Retry the connection before creating batches or invitations.</p>')+'<button type="button" class="btn primary" data-biz-action="retry-pilot">Retry connection</button>');return false;}
 function openUpgrade(){if(dialog.open)dialog.close();$('biz-upgrade-cta').click();}
 function payUpgrade(){
  if(demo||data.organization?.plan==='pro')return;
  const offer=businessUpgrade(country,commerce);
  if(!offer.checkout)return openUpgrade();
  open('Upgrade to Institute Pro',`<p><strong>${e(offer.label)}</strong> — ${proUpgradeSummary}.</p><p>Confirm recurring price and terms with the secure payment provider. Access is activated after payment verification. If you already paid, contact support instead of paying again.</p><a class="btn primary" href="${e(offer.checkout)}" target="_blank" rel="noopener noreferrer">Continue to secure checkout →</a>`);
 }
 function createBatch(){
  if(!requirePilot())return;if(!data.organization)return setup();
  if(pilotLimits(data).batchLimit)return openUpgrade();
  open('Create New Batch',`${demo?demoNote():''}<form class="biz-form"><label>Batch title<input class="field" name="title" maxlength="80" placeholder="e.g. SSC Prep Batch B" required></label><label>Exam preset<select class="field" name="preset"><option value="">General typing</option><option value="cgl">SSC CGL DEST (15m)</option><option value="chsl">SSC CHSL (10m)</option><option value="rrb">RRB NTPC (10m)</option><option value="cpct">MP CPCT (15m)</option><option value="regional">State Clerk</option><option value="us_postal">USPS Data Entry (5m)</option></select></label><label>Language<select class="field" name="language">${businessLanguages.map(l=>option(l,label(l))).join('')}</select></label><label>Duration<select class="field" name="seconds">${[60,180,300,600,900].map(n=>option(n,n/60+' min',n===300)).join('')}</select></label><div class="biz-form-pair"><label>Review threshold (WPM)<input class="field" name="wpm" type="number" min="0" max="200" value="40" required></label><label>Accuracy threshold (%)<input class="field" name="accuracy" type="number" min="0" max="100" value="95" required></label></div><label class="biz-check"><input type="checkbox" name="publicEnabled" checked> Enable reusable candidate link (anyone with the link can use invitation slots)</label><button class="btn primary">${'Create batch'}</button></form>`);
  body.querySelector('[name=preset]').onchange=ev=>{if(ev.target.value){body.querySelector('[name=language]').value='en';body.querySelector('[name=seconds]').value=['cgl','cpct'].includes(ev.target.value)?'900':['chsl','rrb'].includes(ev.target.value)?'600':'300';}};bindForm(async f=>{const created=await api('business/batch',{preset:f.get('preset'),publicEnabled:f.has('publicEnabled'),title:f.get('title'),language:f.get('language'),seconds:Number(f.get('seconds')),minWpm:Number(f.get('wpm')),minAccuracy:Number(f.get('accuracy'))});if(created.link){body.replaceChildren();const field=document.createElement('input');field.className='field';field.readOnly=true;field.id='biz-invite-link';field.value=created.link;const copy=document.createElement('button');copy.className='btn primary';copy.dataset.bizAction='copy';copy.textContent='Copy batch link';body.append(field,copy);detail('Share this link with candidates.');}else dialog.close();},async err=>{if(err.status===429){await refresh();openUpgrade();}else detail(err.message||'Could not create the batch.');});
 }
 function invite(batchId='',reference='',replacement=false,oldInviteId=''){
  if(!requirePilot())return;if(!data.organization)return setup();
  if(!data.batches.length)return createBatch();
  const quota=invitationQuota(data);
  if(quota.full){
   if(!quota.pro)return openUpgrade();
   return open('Monthly invitation limit reached','<p>Your 1,000 invitation slots for this calendar month (UTC) are used. You can still copy existing pending links and review results.</p><button class="btn" type="button" data-biz-action="close">Done</button>');
  }
  open(replacement?'Resend invitation': 'Invite Candidates',`${demo?demoNote():''}${replacement?'<p class="biz-demo-note">Generate a new invitation for this candidate. This uses one more invitation slot; the old link stays active until expiry or revocation. To share an existing invitation instead, use Copy Link.</p>':''}<form class="biz-form"><label>Assessment<select class="field" name="batch">${data.batches.map(b=>option(b.id,dashboardTitle(dashboardTitle(b.title)),b.id===batchId)).join('')}</select></label><label>Invitation type<select class="field" name="inviteType"><option value="individual">Individual reference</option><option value="reusable">Reusable batch link</option></select></label><label>Candidate reference<input class="field" name="reference" maxlength="60" value="${e(reference)}" placeholder="CAND-001 (avoid sensitive personal information)" required></label><button class="btn primary">${'Generate individual link'}</button></form><div id="biz-invite-created" hidden><label for="biz-invite-link">Copy and share privately</label><input id="biz-invite-link" class="field" readonly><button type="button" data-biz-action="copy" class="btn">Copy invitation link</button></div>${replacement&&!demo&&oldInviteId?'<button class="btn" type="button" data-biz-action="revoke" data-id="'+e(oldInviteId)+'">Revoke original invitation</button>':''}`);
  body.querySelector('[name=inviteType]').onchange=ev=>{body.querySelector('[name=reference]').required=ev.target.value==='individual';};bindForm(async f=>{if(f.get('inviteType')==='reusable'){const b=data.batches.find(x=>x.id===f.get('batch'));if(!b?.public_enabled)throw Error('Enable the reusable link in Batch settings first.');$('biz-invite-link').value=location.origin+'/invite/'+b.id;$('biz-invite-created').hidden=false;body.querySelector('form').hidden=true;detail('Share this reusable batch link.');return;}const result=await api('business/invite',{batchId:f.get('batch'),label:f.get('reference')});generatedLinks.set(result.id,result.token);$('biz-invite-link').value=result.link;$('biz-invite-created').hidden=false;body.querySelector('form').hidden=true;detail('Invitation generated. Copy and share the link privately.');});
 }
 function settings(b){if(!b)return;open('Batch settings',`${demo?demoNote():''}<h3>${e(dashboardTitle(b.title))}</h3><dl class="biz-detail-list"><dt>Exam preset</dt><dd>${e(b.exam_preset||'general')}</dd><dt>Language</dt><dd>${e(label(b.language))}</dd><dt>Duration</dt><dd>${e(b.seconds/60)} minutes</dd><dt>Minimum WPM</dt><dd>${e(b.min_wpm)}</dd><dt>Minimum accuracy</dt><dd>${e(b.min_accuracy)}%</dd></dl><p class="mint-note">Existing evaluation thresholds stay fixed. Create a new batch to change language, duration or thresholds.</p><form class='biz-form'><label><input type='checkbox' name='enabled' ${b.public_enabled?'checked':''}> Enable public batch link</label>${b.public_enabled&&!demo?'<input class="field" readonly value="'+e(location.origin+'/invite/'+b.id)+'">':''}<h3>Batch Certificate Branding</h3><label>Organization name<input class='field' name='brand' maxlength='80' value='${e(b.brand_name||'')}'></label><label>PNG or JPEG logo (max 55 KB)<input type='file' name='logo' accept='image/png,image/jpeg'></label>${b.brand_logo?'<label><input type="checkbox" name="removeLogo"> Remove existing logo</label>':''}${data.organization?.plan==='pro'?`<label>Certificate title<input class="field" name="certificateTitle" maxlength="60" placeholder="Typing Performance Certificate" value="${e(b.certificate_title)}"></label>
 <label>Signatory name<input class="field" name="signatory" maxlength="60" value="${e(b.signatory)}"></label>
 <label>Batch / exam label<input class="field" name="examLabel" maxlength="60" placeholder="SSC CHSL" value="${e(b.exam_label)}"></label>
 <small>Changes apply to new certificates only.</small>`:''}<a href="/institute-certificate-preview/" target="_blank" rel="noopener">Preview certificate designs ↗</a><button class='btn primary' ${demo?'disabled':''}>Save settings</button></form>`);bindForm(async f=>{const file=f.get('logo');let logo=f.has('removeLogo')?null:b.brand_logo||null;if(file?.size){if(file.size>55000||!['image/png','image/jpeg'].includes(file.type))throw Error('Use a PNG/JPEG under 55 KB.');logo=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});}await api('business/settings',{batchId:b.id,publicEnabled:f.has('enabled'),brandName:f.get('brand'),brandLogo:logo,...(f.has('certificateTitle')?{certificateTitle:f.get('certificateTitle'),signatory:f.get('signatory'),examLabel:f.get('examLabel')}:{})});dialog.close();});}
 function candidate(i){if(!i)return;const b=data.batches.find(x=>x.id===i.batch_id),r=completedResult(i);
  open('Candidate details',`${demo?demoNote():''}<h3>${e(candidateReferences(data.invites).get(i))}</h3><p>${e(dashboardTitle(b?.title||'Assessment'))}</p><dl class="biz-detail-list"><dt>Completion status</dt><dd>${candidateStatus(i)}</dd><dt>Net WPM</dt><dd>${r?e(r.wpm):'—'}</dd><dt>Accuracy</dt><dd>${r?e(r.accuracy)+'%':'—'}</dd><dt>Errors</dt><dd>${r?e(r.errors):'—'}</dd><dt>Threshold review</dt><dd>${e(reviewLabel(r,b))}</dd><dt>Actual / target</dt><dd>${e(thresholdValues(r,b))}</dd>${i.candidate_identity&&i.candidate_identity!==i.label?'<dt>Organizer reference</dt><dd>'+e(i.label)+'</dd>':''}</dl>${!demo&&!i.result&&i.expires_at>Date.now()?'<button class="btn" type="button" data-biz-action="revoke" data-id="'+e(i.id)+'">Revoke invitation</button>':''}`);}
 async function copyPending(i,target,replace=false){
  if(!i||demo||candidateStatus(i)!=='Pending'||submitBusy)return;
  submitBusy=true;target.disabled=true;
  const feedback=$('biz-copy-status');feedback.textContent='';
  try{
   const result=await api('business/invite-link',{inviteId:i.id,knownToken:generatedLinks.get(i.id),replace});
   if(result.replacementRequired){
    open('Copy invitation link',`<p>The original link cannot be recovered securely. Generate a replacement for <strong>${e(candidateReferences(data.invites).get(i))}</strong>? The old link will stop working. This will not use another invitation slot or extend its expiry.</p><button type="button" class="btn primary" data-biz-action="replace-link" data-id="${e(i.id)}">Generate replacement &amp; copy</button>`);
    return;
   }
   generatedLinks.set(i.id,result.token);
   try{
    await navigator.clipboard.writeText(result.link);
    if(dialog.open)dialog.close();
    feedback.textContent='Link copied. Share privately.';
   }catch{
    open('Copy invitation link','<label for="biz-invite-link">Share this link privately</label><input class="field" id="biz-invite-link" readonly><button type="button" class="btn primary" data-biz-action="copy">Copy link</button>');
    const field=$('biz-invite-link');field.value=result.link;field.focus();field.select();detail('Copy the selected link.');
   }
  }catch(err){
   (dialog.open?detail:text=>{feedback.textContent=text;})(err.message||'Could not copy the link. Please retry.');
  }finally{submitBusy=false;target.disabled=false;}
 }
 // Both upgrade triggers reuse the Business landing form. Prefill only empty fields.
 root.addEventListener('click',event=>{
  if(!event.target.closest('[aria-controls="business-access"]'))return;
  const form=$('business-access').querySelector('form');
  if(!form.elements.orgName.value)form.elements.orgName.value=data.organization?.name||'';
  if(!form.elements.email.value)form.elements.email.value=activeAccount()?.email||'';
 },true);
 document.addEventListener?.('typingmint:regionchange',event=>{country=event.detail.country;renderCommerce();});
 $('biz-search').addEventListener('input',()=>{page=0;rows();});$('biz-batch-filter').addEventListener('change',()=>{page=0;rows();});
 root.addEventListener('click',async event=>{const target=event.target.closest('[data-biz-action]');if(!target||target.disabled)return;const act=target.dataset.bizAction,id=target.dataset.id,b=data.batches.find(x=>x.id===id),i=data.invites.find(x=>x.id===id);
  if(demo&&(act==='batch'||act==='invite')){
   target.disabled=true;
   try{await refresh();}finally{target.disabled=false;}
  }
  if(act==='records'&&!demo&&data.organization)return showRecords({data,api,open,body,detail,dialog,refresh,upgrade:openUpgrade});
  if(act==='logout'){
   target.disabled=true;
   try{await signOut();generatedLinks.clear();location.replace('/for-business/');}
   catch(error){target.disabled=false;status(error.message||'Could not sign out. Please try again.');}
   return;
  }
  if(act==='retry-pilot'){dialog.close();await refresh();}else if(act==='batch')createBatch();else if(act==='pay')payUpgrade();else if(act==='invite')invite(id);else if(act==='settings')settings(b);else if(act==='detail')candidate(i);else if(act==='resend'&&i)invite(i.batch_id,i.label,true,i.id);
  else if(act==='copy-pending')await copyPending(i,target);else if(act==='replace-link')await copyPending(i,target,true);
  else if(act==='results'){if(!b)return;$('biz-batch-filter').value=id;$('biz-search').value='';page=0;rows();$('biz-candidates').scrollIntoView({block:'start'});$('biz-search').focus({preventScroll:true});}
  else if(act==='prev'){page--;rows();}else if(act==='next'){page++;rows();}else if(act==='export'&&!demo&&data.organization)exportCSV();else if(act==='setup'&&!demo)setup();else if(act==='refresh')await refresh();else if(act==='close')dialog.close();
  else if(act==='copy'){try{await navigator.clipboard.writeText($('biz-invite-link').value);detail('Link copied. Share privately.');}catch{$('biz-invite-link').select();detail('Copy the selected link.');}}
  else if(act==='revoke'&&!demo&&i&&confirm('Revoke this invitation?')){try{await api('business/revoke',{inviteId:i.id});dialog.close();await refresh();}catch(err){detail(err.message);}}
  else if(act==='delete'&&!demo&&data.organization&&!submitBusy){
   const {id,name}=data.organization;
   const batches=data.batches.length,invites=data.invites.length;
   open('Delete '+name+'?',`<div class="biz-form biz-delete-confirm">
    <p>This will permanently delete your organization, ${batches} ${batches===1?'batch':'batches'}, ${invites} ${invites===1?'invitation':'invitations'}, and all candidate results. This action cannot be undone.</p>
    <small>Issued records will also be deleted.</small>
    <label><span>Type "<strong>${e(name)}</strong>" to confirm</span><input class="field" autocomplete="off" spellcheck="false"></label>
    <div class="mint-actions"><button type="button" class="btn" data-biz-action="close">Cancel</button>
    <button type="button" class="btn biz-danger-button" disabled>Permanently Delete</button></div></div>`);
   const input=body.querySelector('input'),remove=body.querySelector('.biz-danger-button');
   input.oninput=()=>{remove.disabled=submitBusy||input.value!==name;};
   remove.onclick=async()=>{
    if(submitBusy||input.value!==name||data.organization?.id!==id)return;
    submitBusy=true;remove.disabled=true;input.disabled=true;
    try{
     await api('business/delete',{organizationId:id,confirmName:input.value});
     generatedLinks.clear();dialog.close();$('biz-live-tools').open=false;
     data={organization:null,batches:[],invites:[]};render();await refresh();
    }catch(error){
     if(input.isConnected){detail(error.message);input.disabled=false;input.value='';}
     else status(error.message);
    }finally{submitBusy=false;}
   };
  }
 });
 render();await refresh();const poll=setInterval(()=>{if(!demo&&!dialog.open&&!$('business-access').open&&!document.hidden&&!submitBusy)void refresh()},15000);window.addEventListener('pagehide',()=>clearInterval(poll));
}
