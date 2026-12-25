import {examPackPrice} from './pricing.mjs';
const $=id=>document.getElementById(id);
function add(parent,tag,text){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
async function api(path,body){
 const r=await fetch('/api/code/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Runner unavailable. Please try again later.');
 const data=await r.json();if(!r.ok)throw Error(data.error||'Run failed');return data;
}
export function mountRunner(current,stop){
 const editor=$('dev-source'),drawer=$('dev-drawer'),runButton=$('dev-run'),offer=$('dev-offer');
 let version=0,active=false,price;
 const root=document.createElement('section');root.className='panel';root.hidden=true;offer.closest('.dev-card').after(root);
 const open=id=>{accountPanel(api,current(),root,id);root.scrollIntoView({block:'nearest'})};
 $('dev-pro').onclick=offer.onclick=e=>{e.preventDefault();open()};
 const certificate=new URLSearchParams(location.search).get('certificate');
 if(certificate)open(certificate);
 function region(){
  price=examPackPrice($('site-country')?.dataset.country).label;
  for(const el of document.querySelectorAll('[data-dev-price]'))el.textContent=price;
 }
 region();document.addEventListener('typingmint:regionchange',region);
 function tab(name){
  for(const b of drawer.querySelectorAll('[data-pane]')){
   const selected=b.dataset.pane===name;b.setAttribute('aria-pressed',String(selected));$('dev-'+b.dataset.pane).hidden=!selected;
  }
 }
 for(const b of drawer.querySelectorAll('[data-pane]'))b.onclick=()=>tab(b.dataset.pane);
 $('dev-close').onclick=()=>{drawer.hidden=true;runButton.focus()};
 function reset(){
  version++;active=false;editor.hidden=drawer.hidden=offer.hidden=true;editor.value='';runButton.disabled=false;
  $('dev-canvas').hidden=false;$('dev-mode').textContent='Typing Mode';$('dev-switch').textContent='Run & Verify';
  const s=current();$('dev-meta').textContent=s.difficulty+' · '+s.testCases.length+' tests'+(s.isFreePreview?' · Free preview':' · Pro runs');
 }
 function edit(value){
  if(active)return;
  stop();active=true;$('dev-canvas').hidden=true;editor.hidden=false;editor.value=value;
  $('dev-mode').textContent='Sandbox — not counted in WPM/streak';$('dev-switch').textContent='Return to typing';editor.focus();
 }
 function enter(){
  if(!active&&!$('typing-input').disabled&&!confirm("Running will switch to Sandbox mode and won't count toward typing WPM/streak."))return false;
  edit($('typing-input').value||current().targetCode);return true;
 }
 $('dev-switch').onclick=()=>active?$('same').click():enter();
 function display(r){
  const tests=$('dev-tests'),out=$('dev-output'),errors=$('dev-errors'),passed=r.tests.filter(t=>t.passed).length;
  $('dev-summary').textContent=passed+'/'+r.tests.length+' tests passed · '+r.timeMs+' ms · Exit '+r.exitCode;
  tests.replaceChildren();out.replaceChildren();
  for(const t of r.tests)add(tests,'pre',(t.passed?'✓ ':'✗ ')+t.name+'   Expected '+JSON.stringify(t.expected)+' · Actual '+JSON.stringify(t.actual));
  if(current().language==='sql'&&!r.exitCode&&Array.isArray(r.tests[1]?.actual)){
   const table=add(out,'table','');
   for(const [i,row] of [r.tests[0].actual,...r.tests[1].actual].entries())if(Array.isArray(row)){const tr=add(table,'tr','');for(const x of row)add(tr,i?'td':'th',String(x))}
  }else add(out,'pre',r.stdout);
  errors.textContent=r.stderr||'No errors.';if(r.stderr)add(out,'pre',r.stderr);
  if(r.errorLine){
   const lines=editor.value.split('\n'),pos=lines.slice(0,r.errorLine-1).reduce((a,b)=>a+b.length+1,0);
   editor.focus();editor.setSelectionRange(pos,pos+(lines[r.errorLine-1]?.length||0));
  }
  tab(r.stderr?'errors':'output');offer.hidden=!!r.pro||passed!==r.tests.length;
 }
 async function run(){
  if(runButton.disabled||!enter())return;
  const id=++version,s=current(),code=editor.value;
  let signed=false;try{signed=!!localStorage.getItem('typingmint.practice.signed-in')}catch{}
  runButton.disabled=true;drawer.hidden=false;offer.hidden=true;tab('output');
  for(const name of ['output','tests','errors'])$('dev-'+name).replaceChildren();
  $('dev-summary').textContent='Running…';
  try{
   if(!code.trim()||new TextEncoder().encode(code).length>12000)throw Error('Enter code up to 12 KB.');
   let r;
   if(s.isFreePreview&&['javascript','typescript'].includes(s.language)&&!signed){
    try{r=await (await import('./dev-browser.mjs')).browserRun(s,code)}catch(e){if(!(e instanceof TypeError))throw e}
   }
   if(!r)try{r=await api('run',{snippetId:s.id,language:s.language,code,mode:'sandbox'})}
   catch(e){
    if(!signed||!s.isFreePreview||!['javascript','typescript'].includes(s.language))throw e;
    r=await (await import('./dev-browser.mjs')).browserRun(s,code);
    r.stdout+='\nLocal preview only. Cloud history unavailable.';
   }
   if(version===id)display(r);
  }catch(e){if(version===id){$('dev-summary').textContent='Run unavailable';$('dev-errors').textContent=e.message;tab('errors');offer.hidden=s.isFreePreview}}
  finally{if(version===id)runButton.disabled=false}
 }
 runButton.onclick=run;
 editor.oninput=()=>{version++;runButton.disabled=false;drawer.hidden=true};
 let exit=false;
 editor.onkeydown=e=>{
  if(e.key==='Escape'){exit=true;return}
  if(e.key==='Tab'&&!exit&&!e.shiftKey){e.preventDefault();editor.setRangeText('    ',editor.selectionStart,editor.selectionEnd,'end');editor.oninput()}
  exit=false;
 };
 document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}});
 return {reset,edit,run,active:()=>active};
}

async function accountPanel(api,s,root,action){
 const link=id=>location.origin+'/developer/'+s.language+'-typing-practice/?certificate='+id;
 const payload={language:s.language,snippetId:s.id};
 root.replaceChildren();root.hidden=false;
 const status=add(root,'p','Checking access…');status.setAttribute('role','status');
 const button=(text,fn)=>{
  const b=add(root,'button',text);b.className='btn';
  b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){status.textContent=e.message}finally{b.disabled=false}};
 };
 async function verify(id){
  const data=await api('verify',{id});
  const {default:qr}=await import('./qrcode-vendor.mjs'),q=qr(0,'M');q.addData(link(id));q.make();
  const cert=add(root,'article','');cert.id='dev-certificate';
  add(cert,'h2','TypingMint · Verified Developer Typing & Code Accuracy');
  add(cert,'p',data.snippet_id+' · '+data.wpm+' WPM · 100% exact match · Tests passed');
  add(cert,'p','Unproctored exercise · '+new Date(data.finished_at).toLocaleDateString());
  const img=add(cert,'img','');img.src=q.createDataURL(4,12);img.alt='Verification QR';
  add(cert,'p',link(id));status.textContent='Verified assessment record';
  button('Print / Save PDF',()=>window.print());
 }
 async function order(utr){
  const o=await api('order',{utr});
  if(o.pro)return accountPanel(api,s,root);
  if(o.pending){status.textContent='Payment reference pending manual review.';return}
  if(o.manual){
   status.textContent='Pay ₹99 via '+(o.manual.upi||'the payment link')+'. Access follows manual verification.';
   if(o.manual.link)add(root,'a','Open payment link →').href=o.manual.link;
   const field=add(root,'input','');field.placeholder='UTR / Reference';field.className='field';
   button('I have paid — Submit reference',()=>order(field.value.trim()));return;
  }
  if(!window.Razorpay)await new Promise((ok,no)=>{const tag=document.createElement('script');tag.src='https://checkout.razorpay.com/v1/checkout.js';tag.onload=ok;tag.onerror=()=>no(Error('Checkout unavailable.'));document.head.append(tag)});
  new window.Razorpay({key:o.key,order_id:o.order,amount:o.amount,currency:o.currency,name:'TypingMint Developer Pro',handler:async r=>{
   try{await api('confirm',{payment:r.razorpay_payment_id,signature:r.razorpay_signature});await accountPanel(api,s,root)}catch(e){status.textContent=e.message}
  }}).open();
 }
 try{
  if(action)return await verify(action);
  const data=await api('history',{});
  if(!data.pro){status.textContent='Developer Pro · One-time payment';button('Open secure checkout',()=>order());return}
  status.textContent='Developer Pro · Unlocked';
  button('Start verified exercise · 15 min',async()=>{
   const a=await api('start',payload);root.replaceChildren(status);status.textContent='Type the reference exactly. This unproctored exercise is separate from practice scores.';
   add(root,'pre',s.targetCode);
   const field=add(root,'textarea','');field.className='field';field.rows=10;field.setAttribute('aria-label','Assessment code');
   for(const event of ['paste','drop'])field.addEventListener(event,e=>e.preventDefault());
   field.focus();button('Submit assessment',async()=>{const cert=await api('finish',{...payload,id:a.id,code:field.value});location.assign(link(cert.id))});
  });
  for(const c of data.certificates)add(root,'a','View certificate · '+c.snippet_id+' →').href=link(c.id);
  for(const r of data.runs)add(root,'p',r.snippet_id+' · '+r.passed+'/'+r.total+' · '+new Date(r.created_at).toLocaleString());
 }catch(e){status.textContent=e.message;add(root,'a','My Practice →').href='/my-practice/'}
}
