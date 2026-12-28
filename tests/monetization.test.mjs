import {graphemes} from '../src/engine.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {mockCatalog,mockPrompt,assessmentPrompt,businessLanguages,scoreAssessment,matchPackPayment,csvCell} from '../src/monetize-core.mjs';
import {regionalSEO} from '../src/regional-seo.mjs';
import {monetizationAPI} from '../src/monetize-api.mjs';
import {digest} from '../src/certificate-core.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('25 distinct deterministic timed mocks, all 24 screening languages, native scoring and safe CSV',()=>{
 assert.equal(mockCatalog.length,25);assert.equal(new Set(mockCatalog.map(m=>mockPrompt(m.id))).size,25);
 for(const m of mockCatalog){assert.ok(mockPrompt(m.id).length>100);assert.equal(mockPrompt(m.id),mockPrompt(m.id));}
 assert.equal(businessLanguages.length,24);for(const lang of businessLanguages)assert.ok(assessmentPrompt(lang,60,12).length>=840);
 assert.equal(assessmentPrompt('xx',60),'');assert.deepEqual(scoreAssessment('hello world','hello',60),{wpm:1,accuracy:100,correct:5,errors:0,seconds:60});
 assert.equal(scoreAssessment('abc','',60),null);assert.equal(scoreAssessment('abc','a'.repeat(30001),60),null);
 assert.equal(csvCell(' =4+4'),'"\' =4+4"');assert.equal(csvCell('a"b'),'"a""b"');
});
test('regional landing pages link to existing tools, private pages excluded from sitemap',()=>{
 const sitemap=read('dist/sitemap.xml');for(const r of regionalSEO){const html=read('dist/'+r.slug+'/index.html');assert.ok(html.includes('data-practice-language="'+r.code+'"'));assert.ok(sitemap.includes('/'+r.slug+'/'));assert.ok(html.includes(r.native));assert.ok(!html.includes('/language-writing-studio/'));}
 for(const slug of ['business-portal','assessment']){assert.match(read('dist/'+slug+'/index.html'),/noindex,follow/);assert.ok(!sitemap.includes('/'+slug+'/'));}
 for(const slug of ['exam-pro','for-business'])assert.ok(sitemap.includes('/'+slug+'/'));
 assert.match(read('wrangler.certificates.example.jsonc'),/"CERTIFICATES_ENABLED": "true"/);assert.match(read('wrangler.jsonc'),/"CERTIFICATES_ENABLED": "false"/);
});
const origin='https://typingmint.com';
const secret='whsec_'+Buffer.from('exam-test-secret').toString('base64');
function fixture(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON;'+read('migrations/0001_certificates.sql')+read('migrations/0002_certificate_accounts.sql')+read('migrations/0003_dodo_checkout.sql')+read('migrations/0004_practice_accounts.sql')+read('migrations/0005_exam_business.sql')+read('migrations/0006_growth.sql')+read('migrations/0007_pilot_commerce.sql')+read('migrations/0008_business_lead_region.sql')+read('migrations/0009_business_candidate_identity.sql')+read('migrations/0012_institute_records.sql')+read('migrations/0013_certificate_design.sql'));
 const env={PRACTICE_ACCOUNTS_ENABLED:'true',EXAM_PACK_ENABLED:'true',BUSINESS_PILOT_ENABLED:'true',CERTIFICATE_MODE:'test',DODO_PAYMENTS_ENVIRONMENT:'test_mode',DODO_PAYMENTS_API_KEY:'test',DODO_EXAM_WEBHOOK_KEY:secret,DODO_EXAM_PRODUCT_IN:'pdt_exam',RESEND_API_KEY:'test',CERT_FROM_EMAIL:'test@example.com',TURNSTILE_SITE_KEY:'test',TURNSTILE_SECRET:'test',CERT_DB:{prepare(sql){return{bind(...args){const stmt=db.prepare(sql);return{first:async()=>stmt.get(...args),run:async()=>stmt.run(...args),all:async()=>({results:stmt.all(...args)})}}}},async batch(stmts){db.exec('BEGIN');try{for(const s of stmts)await s.run();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}}};
 async function account(seed){const id=seed.repeat(32),session=seed.repeat(64);db.prepare('INSERT INTO practice_accounts VALUES(?,?,?)').run(id,seed+'@example.com',Date.now());db.prepare('INSERT INTO practice_sessions VALUES(?,?,?)').run(await digest(session),id,Date.now()+3600000);return {id,session};}
 const post=(path,data={},a=null,orig=origin)=>monetizationAPI(new Request(origin+'/api/growth/'+path,{method:'POST',headers:{Origin:orig,'Content-Type':'application/json',...(a?{Cookie:'__Host-typingmint-practice='+a.session}:{})},body:JSON.stringify({...data,...(a?{accountId:a.id}:{})})}),env);
 return {db,env,account,post};
}
test('business pilot: private org isolation, consent, server timer, one result, revocation and quotas',async()=>{
 const {db,account,post}=fixture();try{
 const a=await account('a'),b=await account('b');
 assert.equal((await post('business/create',{name:'X',kind:'employer',terms:true})).status,401);
 assert.equal((await post('business/create',{name:'X',kind:'employer',terms:true},a,'https://other.example')).status,403);
 for(const owner of [a,b])assert.equal((await post('business/create',{name:'Institute',kind:'institute',terms:true},owner)).status,200);
 const input={title:'Hindi screening',language:'hi',seconds:60,minWpm:10,minAccuracy:90};
 const r=await post('business/batch',input,a);assert.equal(r.status,200);const {id:batchId}=await r.json();
 assert.equal((await post('business/invite',{batchId,label:'001'},b)).status,404);
 const invite=await (await post('business/invite',{batchId,label:'001'},a)).json();assert.ok(invite.link.includes('/invite/'));
 assert.equal((await post('business/revoke',{inviteId:invite.id},b)).status,404);
 assert.deepEqual((await (await post('business/dashboard',{},b)).json()).invites,[]);
 assert.equal((await post('business/candidate/start',{token:invite.token})).status,400);
 assert.equal((await post('business/candidate/finish',{token:invite.token,typed:'abc'})).status,422);
 const start=await (await post('business/candidate/start',{token:invite.token,consent:true,name:'Student 001'})).json();assert.ok(start.prompt);
 db.prepare('UPDATE business_invites SET deadline=? WHERE id=?').run(Date.now()-1,invite.id);
 assert.equal((await post('business/candidate/finish',{token:invite.token,typed:'abc',assisted:true})).status,422);
 const result=await (await post('business/candidate/finish',{token:invite.token,typed:graphemes(start.prompt).slice(0,12).join('')})).json();assert.equal(result.result.accuracy,100);
 assert.deepEqual(await (await post('business/candidate/finish',{token:invite.token,typed:'different'})).json(),result);
 assert.equal((await (await post('business/dashboard',{},a)).json()).invites[0].result.accuracy,100);
 const second=await (await post('business/invite',{batchId,label:'002'},a)).json();assert.equal((await post('business/revoke',{inviteId:second.id},a)).status,200);assert.equal((await post('business/candidate/info',{token:second.token})).status,404);
 assert.equal((await post('business/batch',input,a)).status,200);assert.equal((await post('business/batch',input,a)).status,429);
 const deletionTarget=(await (await post('business/dashboard',{},a)).json()).organization;
 assert.equal((await post('business/delete',{},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:deletionTarget.id,confirmName:'wrong'},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:'stale',confirmName:deletionTarget.name},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:deletionTarget.id,confirmName:deletionTarget.name},a)).status,200);assert.equal((await post('business/candidate/info',{token:invite.token})).status,404);
 }finally{db.close();}
});
test('paid mocks: checkout ownership and authorization, gateway verification, timed attempts and signed refund',async()=>{
 const {db,env,account,post}=fixture();const saved=globalThis.fetch;try{
 const a=await account('a'),b=await account('b');let payment;
 globalThis.fetch=async(url,options)=>{if(url.endsWith('/checkouts')){const body=JSON.parse(options.body);payment={payment_id:'pay_exam',checkout_session_id:'cks_exam',metadata:body.metadata,status:'succeeded',currency:'INR',total_amount:9900,product_cart:body.product_cart};return Response.json({session_id:'cks_exam',checkout_url:'https://test.checkout.dodopayments.com/example'});}return Response.json(payment);};
 assert.equal((await post('exam/start',{mockId:'mock-01'},a)).status,403);
 assert.equal((await post('exam/order',{terms:true},a)).status,400);
 assert.equal((await post('exam/order',{terms:true,purchaseAuthorized:true,expectedCurrency:'USD'},a)).status,409);
 assert.equal((await post('exam/order',{terms:true,purchaseAuthorized:true},a)).status,200);
 const order=db.prepare('SELECT * FROM exam_pack_orders').get();assert.ok(matchPackPayment(payment,order));
 assert.ok(!matchPackPayment({...payment,currency:'USD'},order));assert.ok(!matchPackPayment({...payment,total_amount:100},order));
 assert.equal((await post('exam/reconcile',{paymentId:'pay_exam'},b)).status,400);
 payment.currency='USD';assert.equal((await post('exam/reconcile',{paymentId:'pay_exam'},a)).status,409);
 payment.currency='INR';assert.equal((await post('exam/reconcile',{paymentId:'pay_exam'},a)).status,200);
 assert.equal((await (await post('exam/status',{},a)).json()).state,'paid');
 const start=await (await post('exam/start',{mockId:'mock-01'},a)).json();assert.ok(start.prompt);
 assert.equal((await post('exam/start',{mockId:'mock-02'},a)).status,409);
 assert.equal((await post('exam/finish',{id:start.id,typed:'abc'},a)).status,422);
 db.prepare('UPDATE exam_mock_attempts SET deadline=? WHERE id=?').run(Date.now()-1,start.id);
 assert.equal((await post('exam/finish',{id:start.id,typed:'abc',assisted:true},a)).status,422);
 assert.equal((await (await post('exam/finish',{id:start.id,typed:start.prompt.slice(0,100)},a)).json()).result.accuracy,100);
 const global=await (await post('exam/start',{mockId:'us-mock-02'},a)).json();assert.equal(global.seconds,300);assert.equal(global.language,'en');assert.match(global.prompt,/^CASE-/);db.prepare('UPDATE exam_mock_attempts SET deadline=? WHERE id=?').run(Date.now()-1,global.id);assert.equal((await (await post('exam/finish',{id:global.id,typed:global.prompt.slice(0,100)},a)).json()).result.accuracy,100);
 // A fresh device signs in via a new one-time link to the verified purchase email.
 const token='1'.repeat(64);
 const {practiceAccountAPI}=await import('../src/practice-account-api.mjs');
 db.prepare('INSERT INTO practice_login_links(token_hash,email,expires_at) VALUES(?,?,?)').run(await digest(token),'a@example.com',Date.now()+60000);
 const redeem=await practiceAccountAPI(new Request(origin+'/api/account/redeem',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({token})}),env);
 assert.equal(redeem.status,200);
 const recovered=(await redeem.json()).account,session=redeem.headers.get('Set-Cookie').split(';')[0].split('=')[1];
 assert.equal(recovered.id,a.id);
 assert.notEqual(session,a.session);
 const restored=await (await post('exam/status',{}, {id:recovered.id,session})).json();
 assert.equal(restored.state,'paid');assert.equal(restored.attempts.length,2);
 assert.ok(restored.attempts.every(x=>x.status==='finished'&&x.result));
 assert.deepEqual((await (await post('exam/status',{},b)).json()).attempts,[]);
 payment.refund_status='full';const raw=JSON.stringify({type:'refund.succeeded',data:{payment_id:'pay_exam'}}),ts=String(Math.floor(Date.now()/1000)),id='event_1',sig=createHmac('sha256',Buffer.from(secret.slice(6),'base64')).update(id+'.'+ts+'.'+raw).digest('base64');
 const hook=signature=>monetizationAPI(new Request(origin+'/api/growth/exam/webhook',{method:'POST',body:raw,headers:{'webhook-id':id,'webhook-timestamp':ts,'webhook-signature':signature}}),env);
 assert.equal((await hook('v1,invalid')).status,401);assert.equal((await hook('v1,'+sig)).status,200);assert.equal((await hook('v1,'+sig)).status,200);
 assert.equal((await (await post('exam/status',{},a)).json()).state,'revoked');assert.equal((await post('exam/start',{mockId:'mock-01'},a)).status,403);
 }finally{globalThis.fetch=saved;db.close();}
});
test('public batch invitation is opt-in, consented, scoped to owner and counts toward quota',async()=>{
 const {db,account,post}=fixture();try{
 const a=await account('a'),b=await account('b');
 for(const owner of [a,b])await post('business/create',{name:'Institute',kind:'institute',terms:true},owner);
 const {id}=await (await post('business/batch',{title:'Batch',language:'en',seconds:60,minWpm:20,minAccuracy:90},a)).json();
 assert.equal((await post('business/public/info',{batchId:id})).status,404);
 assert.equal((await post('business/settings',{batchId:id,publicEnabled:true},b)).status,404);
 assert.equal((await post('business/settings',{batchId:id,publicEnabled:true,brandName:'Institute'},a)).status,200);
 assert.equal((await post('business/public/info',{batchId:id})).status,200);
 assert.equal((await post('business/public/join',{batchId:id,name:'A'})).status,400);
 const r=await post('business/public/join',{batchId:id,name:'A',consent:true});assert.equal(r.status,200);assert.match((await r.json()).link,/\/invite\/[a-f0-9]{64}$/);
 assert.equal((await (await post('business/dashboard',{},a)).json()).invites.length,1);
 assert.equal((await (await post('business/dashboard',{},b)).json()).invites.length,0);
 await post('business/settings',{batchId:id,publicEnabled:false},a);
 assert.equal((await post('business/public/join',{batchId:id,name:'B',consent:true})).status,404);
 }finally{db.close();}
});
test('Razorpay exam purchase requires trusted order, callback HMAC and captured amount',async()=>{
 const {db,env,account,post}=fixture(),saved=globalThis.fetch;try{
 Object.assign(env,{RAZORPAY_KEY_ID:'rzp_test_abc',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_EXAM_WEBHOOK_SECRET:'hook'});
 const a=await account('a');let captured=false;
 globalThis.fetch=async(url,options)=>url.endsWith('/orders')?Response.json({id:'order_abc',amount:9900,currency:'INR'}):Response.json({id:'pay_abc',order_id:'order_abc',amount:9900,currency:'INR',status:captured?'captured':'authorized',captured});
 const order=await (await post('exam/order',{terms:true,purchaseAuthorized:true},a)).json();assert.equal(order.orderId,'order_abc');assert.equal(order.amount,9900);
 const signature=createHmac('sha256','secret').update('order_abc|pay_abc').digest('hex');
 assert.equal((await post('exam/reconcile',{orderId:'order_abc',paymentId:'pay_abc',signature:'bad'},a)).status,403);
 assert.equal((await post('exam/reconcile',{orderId:'order_abc',paymentId:'pay_abc',signature},a)).status,409);
 captured=true;assert.equal((await post('exam/reconcile',{orderId:'order_abc',paymentId:'pay_abc',signature},a)).status,200);
 assert.equal((await (await post('exam/status',{},a)).json()).state,'paid');
 }finally{globalThis.fetch=saved;db.close();}
});

test('manual payment references never grant access until verified by operator',async()=>{
 const {db,env,account,post}=fixture();try{
  delete env.DODO_PAYMENTS_API_KEY;env.MANUAL_PAYMENTS_ENABLED='true';env.MANUAL_UPI_ID='merchant@bank';
  const a=await account('a'),b=await account('b');
  const terms={reference:'UTR123456789',terms:true,purchaseAuthorized:true};
  assert.equal((await post('exam/manual',terms,a)).status,200);
  assert.equal((await (await post('exam/status',{},a)).json()).manualPending,true);
  assert.equal((await post('exam/start',{mockId:mockCatalog[0].id},a)).status,403);
  assert.notEqual((await post('exam/manual',terms,b)).status,200);
  assert.equal((await (await post('exam/status',{},b)).json()).state,'unpaid');
  db.prepare("UPDATE manual_payment_requests SET status='approved',reviewed_at=? WHERE reference=? AND status='pending'").run(Date.now(),terms.reference);
  assert.equal((await (await post('exam/status',{},a)).json()).state,'paid');
  assert.equal((await post('exam/start',{mockId:mockCatalog[0].id},a)).status,200);
  assert.equal(db.prepare('SELECT status FROM exam_pack_entitlements WHERE email=?').get('a@example.com').status,'active');
  assert.equal((await post('exam/manual',{...terms,reference:'OTHERUTR123456'},b)).status,200);
  db.prepare("UPDATE manual_payment_requests SET status='rejected',reviewed_at=? WHERE reference=?").run(Date.now(),'OTHERUTR123456');
  const rejected=await (await post('exam/status',{},b)).json();
  assert.equal(rejected.manualRejected,true);assert.equal(rejected.manualPending,false);
  assert.equal((await post('exam/start',{mockId:mockCatalog[0].id},b)).status,403);
  assert.equal((await post('exam/manual',{...terms,reference:'NEWUTR123456'},b)).status,409);

 }finally{db.close();}
});
test('business leads validate Turnstile, store region, deduplicate and rate limit without a login',async t=>{
 const {db,post}=fixture();
 t.after(()=>db.close());
 let action='practice_login';
 t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  return Response.json({success:true,hostname:'typingmint.com',action});
 });
 const lead={product:'business',email:'Owner@example.com',orgName:'Institute',contactName:'Owner',region:'IN'};
 const send=(fields={})=>post('leads',{...lead,turnstileToken:'mock',...fields});
 assert.equal((await post('leads',lead)).status,403);
 assert.equal((await send()).status,403);
 action='business_lead';
 assert.equal((await send({region:'US'})).status,400);
 assert.equal((await send({email:'invalid'})).status,400);
 assert.equal((await send()).status,200);
 assert.equal((await send({email:' owner@example.com '})).status,200);
 assert.equal((await send({email:'global@example.com',region:'GLOBAL'})).status,200);
 assert.deepEqual(db.prepare('SELECT email,region FROM pro_leads ORDER BY email').all().map(x=>[x.email,x.region]),[['global@example.com','GLOBAL'],['owner@example.com','IN']]);
 db.exec('UPDATE pro_leads SET created_at=0');
 assert.equal((await send()).status,200);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM pro_leads').get().n,3);
 for(let i=0;i<10;i++)assert.equal((await send({email:'limit@example.com'})).status,200);
 assert.equal((await send({email:'limit@example.com'})).status,429);
 assert.equal((await post('leads',{product:'exam_pack',email:'owner@example.com'})).status,200);
});

test('certificate manual approval issues a persistent, uniquely verifiable certificate only after approval',async()=>{
 const {db,env}=fixture();try{
  const {certificateAPI}=await import('../src/certificate-api.mjs');
  env.CERTIFICATES_ENABLED='true';delete env.DODO_PAYMENTS_ENVIRONMENT;delete env.DODO_PAYMENTS_API_KEY;env.MANUAL_PAYMENTS_ENABLED='true';env.MANUAL_UPI_ID='merchant@bank';
  const id='e'.repeat(32),token='f'.repeat(64),now=Date.now();
  db.prepare("INSERT INTO certificate_attempts(id,token_hash,environment,prompt,started_at,deadline,status,wpm,accuracy,correct,typed,updated_at) VALUES(?,?,?,?,?,?,'scored',70,100,3500,3500,?)").run(id,await digest(token),'test','',now-600000,now,now);
  const post=(path,body={})=>certificateAPI(new Request(origin+'/api/certificates/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,...body})}),env);
  const r=await post('manual',{name:'Test Learner',email:'learner@example.com',reference:'CERTUTR123456',publicConsent:true,purchaseAuthorized:true,terms:true});
  assert.equal(r.status,200);assert.equal((await r.json()).manualPending,true);
  assert.equal(db.prepare('SELECT certificate_id FROM certificate_attempts WHERE id=?').get(id).certificate_id,null);
  db.prepare("UPDATE manual_payment_requests SET status='approved',reviewed_at=? WHERE product='certificate' AND subject_id=?").run(now,id);
  const result=await (await post('status')).json();assert.equal(result.status,'issued');assert.equal(result.certificate.level,'Platinum');assert.match(result.certificate.id,/^[a-f0-9]{32}$/);
  const verification=await certificateAPI(new Request(origin+'/api/certificates/verify?id='+result.certificate.id),env);assert.equal(verification.status,200);
 }finally{db.close();}
});

test('general English batches rotate through varied passages without consecutive repeats',()=>{
 for(const seed of [0,1,5,42,4294967295]){
  const full=assessmentPrompt('en',900,seed);
  assert.ok(full.startsWith(assessmentPrompt('en',60,seed)));
  const first=full.slice(0,4500).split(/(?<=[.!?]) /).filter(s=>s.length>35);
  assert.ok(first.length>30);
  assert.equal(new Set(first).size,first.length);
 }
});
test('candidate screen uses a single form and collapses review after submission',()=>{
 const html=read('dist/assessment/index.html').split('<main')[1].split('</main>')[0];
 assert.equal((html.match(/<form/g)||[]).length,1);
 assert.match(html,/mint-rainbow/);
 assert.match(html,/<details><summary>View Submitted Passage/);
 assert.doesNotMatch(html,/₹99 in India|id="pro-input"/);
 for(const id of ['accuracy','errors','wpm','correct','cert','typed','original'])assert.ok(html.includes('id="invite-'+id+'"'));
});
test('reusable invite joins once and prepares the stored batch passage without starting the clock',async()=>{
 const {db,account,post}=fixture();
 try{
  const a=await account('a');
  await post('business/create',{name:'Apex',kind:'institute',terms:true},a);
  const {id}=await (await post('business/batch',{title:'SSC Batch C',language:'en',seconds:60,minWpm:30,minAccuracy:90,publicEnabled:true},a)).json();
  const {link}=await (await post('business/public/join',{batchId:id,name:'Roll 123',consent:true})).json();
  const token=link.split('/').pop();
  const prepared=await (await post('business/candidate/prepare',{token,consent:true})).json();
  assert.equal(prepared.deadline,null);
  const started=await (await post('business/candidate/start',{token,consent:true})).json();
  assert.ok(started.deadline>started.serverNow);
  assert.equal(started.prompt,prepared.prompt);
  assert.equal(db.prepare('SELECT count(*) AS n FROM business_invites').get().n,1);
 }finally{db.close();}
});
test('pilot quotas combine direct and public invites across batches and increase for Pro',async()=>{
 const {db,account,post}=fixture();
 try{
  const a=await account('a');
  const plan=async()=> (await post('business/plan',{},a)).json();
  assert.equal((await post('business/plan')).status,401);
  assert.deepEqual(await plan(),{plan:null});
  await post('business/create',{name:'Academy',kind:'institute',terms:true},a);
  assert.deepEqual(await plan(),{plan:'free_pilot'});
  const batch=()=>post('business/batch',{title:'Batch',language:'en',seconds:60,minWpm:20,minAccuracy:90,publicEnabled:true},a);
  const first=await (await batch()).json(),second=await (await batch()).json();
  assert.equal((await batch()).status,429);
  const invite=i=>post('business/invite',{batchId:first.id,label:'Student '+i},a);
  const join=()=>post('business/public/join',{batchId:second.id,name:'Student',consent:true});
  for(let i=1;i<=24;i++)assert.equal((await invite(i)).status,200);
  assert.equal((await join()).status,200);
  assert.equal((await invite(26)).status,429);
  assert.equal((await join()).status,429);
  db.prepare("UPDATE business_orgs SET plan='pro' WHERE owner_id=?").run(a.id);
  assert.deepEqual(await plan(),{plan:'pro'});
  assert.equal((await batch()).status,200);
  assert.equal((await invite(26)).status,200);
  assert.equal((await join()).status,200);
  const dashboard=await (await post('business/dashboard',{},a)).json();
  assert.equal(dashboard.invites.length,27);
  assert.equal(dashboard.batches.length,3);
 }finally{db.close();}
});

test('pending invite copy is owner-only, preserves quota, and requires explicit legacy replacement',async()=>{
 const {db,env,account,post}=fixture();try{
 const a=await account('a'),b=await account('b');
 for(const owner of [a,b])assert.equal((await post('business/create',{name:'Institute',kind:'institute',terms:true},owner)).status,200);
 const batch=await (await post('business/batch',{title:'Batch',language:'en',seconds:60,minWpm:20,minAccuracy:90,publicEnabled:true},a)).json();
 const make=async label=>(await post('business/invite',{batchId:batch.id,label},a)).json();
 const legacy=await make('Candidate 123f90d0');
 const copy=(id,input={},owner=a)=>post('business/invite-link',{inviteId:id,...input},owner);
 assert.equal((await copy(legacy.id,{},null)).status,401);
 assert.equal((await copy(legacy.id,{knownToken:legacy.token},b)).status,404);
 assert.equal((await copy(legacy.id,{replace:true},b)).status,404);
 assert.deepEqual(await (await copy(legacy.id)).json(),{replacementRequired:true});
 assert.equal((await (await copy(legacy.id,{knownToken:legacy.token})).json()).link,legacy.link);
 const randomLegacy=await make('Random legacy');
 const randomReplacement=await (await copy(randomLegacy.id,{replace:true})).json();
 assert.notEqual(randomReplacement.link,randomLegacy.link);
 assert.equal((await copy(randomLegacy.id,{knownToken:randomReplacement.token})).status,200);
 assert.equal((await post('business/candidate/info',{token:randomLegacy.token})).status,404);
 assert.equal((await post('business/candidate/start',{token:randomReplacement.token,consent:true,name:'Student Legacy'})).status,200);
 // Earlier user-requested early submit stays supported once the assessment has started.
 assert.equal((await post('business/candidate/finish',{token:randomReplacement.token,typed:'abc'})).status,200);
 const before=db.prepare('SELECT expires_at,created_at,token_hash FROM business_invites WHERE id=?').get(legacy.id);
 assert.equal(before.token_hash,await digest(legacy.token));
 // Enable recoverable future links without storing raw tokens.
 env.BUSINESS_INVITE_SECRET='a-test-only-random-secret-at-least-32-characters';
 const future=await make('Candidate 123f90d0');
 assert.equal((await (await copy(future.id)).json()).link,future.link);
 assert.equal((await (await copy(future.id,{replace:true})).json()).link,future.link);
 const dashboard=await (await post('business/dashboard',{},a)).json();
 assert.equal(dashboard.invites.length,3);
 assert.ok(dashboard.invites.every(i=>i.created_at&&!Object.hasOwn(i,'token_hash')&&!Object.hasOwn(i,'token')));
 const replacement=await (await copy(legacy.id,{replace:true})).json();
 assert.notEqual(replacement.link,legacy.link);
 assert.equal((await (await copy(legacy.id)).json()).link,replacement.link);
 const after=db.prepare('SELECT expires_at,created_at,token_hash FROM business_invites WHERE id=?').get(legacy.id);
 assert.equal(after.expires_at,before.expires_at);assert.equal(after.created_at,before.created_at);
 assert.equal(after.token_hash,await digest(replacement.token));
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM business_invites').get().n,3);
 assert.equal((await post('business/candidate/info',{token:legacy.token})).status,404);
 assert.equal((await post('business/candidate/info',{token:replacement.token})).status,200);
 assert.equal((await post('business/candidate/start',{token:replacement.token,consent:true,name:'Student Replaced'})).status,200);
 assert.equal((await copy(legacy.id,{replace:true})).status,404);
 assert.equal((await post('business/revoke',{inviteId:future.id},a)).status,200);
 assert.equal((await copy(future.id,{replace:true})).status,404);
 const expired=await make('Expired');
 db.prepare('UPDATE business_invites SET expires_at=? WHERE id=?').run(Date.now()-1,expired.id);
 assert.equal((await copy(expired.id,{replace:true})).status,404);
 const pub=await (await post('business/public/join',{batchId:batch.id,name:'Public candidate',consent:true})).json();
 const pubId=db.prepare("SELECT id FROM business_invites WHERE label='Public candidate'").get().id;
 assert.equal((await (await copy(pubId)).json()).link,pub.link);
 }finally{db.close();}
});

test('individual and reusable invites require candidate identity and consent before a new timer',async()=>{
 const {db,account,post}=fixture();try{
  const a=await account('a'),b=await account('b');
  for(const owner of [a,b])await post('business/create',{name:'Institute',kind:'institute',terms:true},owner);
  const batch=await (await post('business/batch',{title:'Batch',language:'en',seconds:60,minWpm:35,minAccuracy:95,publicEnabled:true},a)).json();
  const invite=await (await post('business/invite',{batchId:batch.id,label:'ADMIN-001'},a)).json();
  assert.equal((await post('business/candidate/prepare',{token:invite.token,consent:true,name:'   '})).status,400);
  assert.equal((await post('business/candidate/start',{token:invite.token,consent:true})).status,400);
  assert.equal((await post('business/candidate/prepare',{token:invite.token,consent:false,name:'Priya'})).status,409);
  assert.equal((await post('business/public/join',{batchId:batch.id,consent:true,name:''})).status,400);
  assert.equal((await post('business/public/join',{batchId:batch.id,consent:true,name:'a'.repeat(61)})).status,400);
  const prepare=await (await post('business/candidate/prepare',{token:invite.token,consent:true,name:' Priya Sharma '})).json();
  assert.equal(prepare.deadline,null);
  const record=db.prepare('SELECT label,candidate_identity,started_at FROM business_invites WHERE id=?').get(invite.id);
  assert.equal(record.label,'ADMIN-001');assert.equal(record.candidate_identity,'Priya Sharma');assert.equal(record.started_at,null);
  const info=await (await post('business/candidate/info',{token:invite.token})).json();
  assert.equal(info.identityCaptured,true);assert.ok(!JSON.stringify(info).includes('Priya Sharma'));
  const start=await (await post('business/candidate/start',{token:invite.token,consent:true,name:'Other name'})).json();
  assert.ok(start.deadline>start.serverNow);
  const dashboard=await (await post('business/dashboard',{},a)).json();
  assert.equal(dashboard.invites[0].candidate_identity,'Priya Sharma');
  assert.equal(dashboard.invites[0].label,'ADMIN-001');
  assert.deepEqual((await (await post('business/dashboard',{},b)).json()).invites,[]);
  const publicJoin=await (await post('business/public/join',{batchId:batch.id,consent:true,name:'Roll 42'})).json();
  const publicToken=publicJoin.link.split('/').pop();
  assert.equal((await (await post('business/candidate/info',{token:publicToken})).json()).identityCaptured,true);
  assert.equal((await post('business/candidate/start',{token:publicToken,consent:true})).status,200);
  assert.equal(db.prepare("SELECT candidate_ref FROM batch_candidates WHERE organizer_ref='ADMIN-001'").get().candidate_ref,'Priya Sharma');
  // A pre-migration already-started candidate can still resume using its original reference.
  const old=await (await post('business/invite',{batchId:batch.id,label:'OLD'},a)).json();
  db.prepare('UPDATE business_invites SET started_at=?,deadline=? WHERE id=?').run(Date.now(),Date.now()+60000,old.id);
  assert.equal((await post('business/candidate/start',{token:old.token,consent:true})).status,200);
 }finally{db.close();}
});

test('Pro monthly limit counts individual and public joins in the UTC month, not historical invitations',async()=>{
 const {db,account,post}=fixture();try{
  const a=await account('a');
  await post('business/create',{name:'Institute',kind:'institute',terms:true},a);
  db.prepare("UPDATE business_orgs SET plan='pro' WHERE owner_id=?").run(a.id);
  const batch=await (await post('business/batch',{title:'Batch',language:'en',seconds:60,minWpm:35,minAccuracy:95,publicEnabled:true},a)).json();
  const now=Date.now(),month=new Date(now),previous=Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),1)-1;
  const stmt=db.prepare('INSERT INTO business_invites(id,batch_id,label,token_hash,created_at,expires_at) VALUES(?,?,?,?,?,?)');
  db.exec('BEGIN');
  for(let i=0;i<1000;i++)stmt.run('i'+i,batch.id,'Candidate '+i,'hash'+i,i===0?previous:now,0);
  db.exec('COMMIT');
  const join=()=>post('business/public/join',{batchId:batch.id,name:'Roll 42',consent:true});
  const direct=()=>post('business/invite',{batchId:batch.id,label:'ADMIN'},a);
  assert.equal((await join()).status,200); // exactly 1,000 in current month
  assert.equal((await direct()).status,429);
  assert.equal((await join()).status,429);
  const current=db.prepare("SELECT id FROM business_invites WHERE label='Roll 42'").get().id;
  assert.equal((await post('business/revoke',{inviteId:current},a)).status,200);
  assert.equal((await direct()).status,429); // revocation does not return a quota slot
  assert.equal((await post('business/batch',{title:'More batches',language:'en',seconds:60,minWpm:35,minAccuracy:95},a)).status,200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM business_invites').get().n,1001);
 }finally{db.close();}
});

test('candidate client requires name or roll number for individual and public invite links before prepare',async t=>{
 const {initMonetize}=await import('../src/monetize-ui.mjs');
 const token='a'.repeat(64),batchId='b'.repeat(32),calls=[],elements=new Map();
 function el(id){
  if(!elements.has(id))elements.set(id,{hidden:true,value:'',disabled:false,focus(){this.focused=true},querySelector(){return el('start')}});
  return elements.get(id);
 }
 const location={pathname:'/invite/'+token,hash:''};
 const globals={
  document:{getElementById:el},location,history:{replaceState(_s,_t,path){location.pathname=path;}},
  fetch:async(url,options)=>{
   const path=url.split('/api/growth/')[1],payload=JSON.parse(options.body);calls.push({path,payload});
   if(path.endsWith('/info'))return Response.json({organization:'academy',title:'Batch',language:'en',seconds:60,started:false,identityCaptured:false});
   if(path==='business/public/join')return Response.json({link:'https://typingmint.com/invite/'+token});
   // Stop before the inline test renderer: we are testing the successful setup request and retry.
   if(path==='business/candidate/prepare')return Response.json({error:'Retry prepare'},{status:503});
   throw Error('Unexpected request: '+path);
  }
 };
 for(const [key,value] of Object.entries(globals)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
  Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 const consent={preventDefault(){}};
 for(const id of [token,batchId]){
  location.pathname='/invite/'+id;calls.length=0;el('invite-name').value='';
  await initMonetize('candidate-assessment');
  assert.equal(el('invite-name-field').hidden,false);
  assert.equal(el('invite-name').required,true);
  assert.equal(el('invite-name').disabled,false);
  await el('candidate-form').onsubmit(consent);
  assert.equal(calls.length,1);assert.equal(el('invite-name').focused,true);
  el('invite-name').value='Roll 24';
  await el('candidate-form').onsubmit(consent);
  if(id===batchId){assert.deepEqual(calls[1],{path:'business/public/join',payload:{batchId,name:'Roll 24',consent:true}});assert.equal(location.pathname,'/invite/'+token);}
  assert.deepEqual(calls.at(-1),{path:'business/candidate/prepare',payload:{token,name:'Roll 24',consent:true}});
  assert.equal(el('start').disabled,false);
 }
});

test('checkout config prioritizes regional Razorpay, safely exposes verified manual destinations, and keeps test mode isolated',async()=>{
 const {db,env}=fixture();try{
  const config=async country=>{const request=new Request(origin+'/api/growth/config');Object.defineProperty(request,'cf',{value:{country}});return (await monetizationAPI(request,env)).json();};
  Object.assign(env,{CERTIFICATE_MODE:'live',RAZORPAY_KEY_ID:'rzp_live_merchant',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_EXAM_WEBHOOK_SECRET:'webhook',MANUAL_PAYMENTS_ENABLED:'true',MANUAL_UPI_ID:'merchant@bank',MANUAL_PAYMENT_LINK:'https://rzp.io/i/merchant',EXAM_WHATSAPP_NUMBER:'919876543210'});
  let data=await config('IN');
  assert.equal(data.examProvider,'razorpay');assert.equal(data.price,9900);assert.equal(data.currency,'INR');assert.equal(data.manual,null);
  delete env.RAZORPAY_KEY_SECRET;
  data=await config('IN');assert.equal(data.examProvider,'manual');assert.equal(data.manual.amount,9900);assert.equal(data.manual.upi,'merchant@bank');
  assert.equal(data.manual.link,'https://rzp.io/i/merchant');assert.match(data.examWhatsapp,/^https:\/\/wa\.me\/919876543210\?/);
  data=await config('US');assert.equal(data.examPack,false);assert.equal(data.manual,null);assert.equal(data.price,499);
  env.EXAM_WHATSAPP_NUMBER='https://evil.example/919876543210';assert.equal((await config('IN')).examWhatsapp,null);
  env.CERTIFICATE_MODE='test';env.EXAM_WHATSAPP_NUMBER='919876543210';delete env.DODO_PAYMENTS_API_KEY;
  data=await config('IN');assert.deepEqual(data.manual,{amount:9900,currency:'INR',test:true});assert.equal(data.examWhatsapp,null);
  delete env.MANUAL_UPI_ID;env.MANUAL_PAYMENT_LINK='https://evil.example/pay';data=await config('IN');assert.equal(data.examPack,false);assert.equal(data.manual,null);
 }finally{db.close();}
});

test('local Exam Pro accepts simulated references only in local test mode',async()=>{
 const {db,env,account}=fixture();
 try{
  delete env.DODO_PAYMENTS_API_KEY;
  env.LOCAL_EXAM_SIMULATION='true';
  const origin='http://localhost:8787',a=await account('a');
  const config=async host=>(await monetizationAPI(new Request(host+'/api/growth/config'),env)).json();
  assert.equal((await config('https://typingmint.com')).examPack,false);
  assert.deepEqual((await config(origin)).manual,{amount:9900,currency:'INR',test:true});
  const response=await monetizationAPI(new Request(origin+'/api/growth/exam/manual',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-typingmint-practice='+a.session},body:JSON.stringify({accountId:a.id,reference:'TEST12345678',terms:true,purchaseAuthorized:true})}),env);
  assert.equal(response.status,200);
  env.CERTIFICATE_MODE='live';
  assert.equal((await config(origin)).examPack,false);
 }finally{db.close();}
});

test('institute records: ownership, batch approval, stable IDs, private QR, revoke and deletion',async()=>{
 const {db,env,account,post}=fixture();
 try{
  const a=await account('a'),b=await account('b');
  for(const who of [a,b])await post('business/create',{name:'Test Institute',kind:'institute',terms:true},who);
  const {id:batchId}=await (await post('business/batch',{title:'English',language:'en',seconds:60,minWpm:35,minAccuracy:95},a)).json();
  const ids=[];
  for(const [label,wpm] of [['Ann',39],['Bob',52],['Chris',32],['Dan',0]]){
   const {id}=await (await post('business/invite',{batchId,label},a)).json();
   ids.push(id);
   if(wpm)db.prepare('UPDATE business_invites SET candidate_identity=?,result_json=?,completed_at=? WHERE id=?').run(label+' Private',JSON.stringify({wpm,accuracy:98}),Date.now(),id);
  }
  const action=(op,inviteIds,who=a,opts={})=>post('business/records/'+op,{inviteIds,approved:true,...opts},who);
  const verify=id=>monetizationAPI(new Request(origin+'/api/growth/verify/'+id),env);
  const pair=ids.slice(0,2);
  assert.equal((await action('issue',pair)).status,403);
  assert.equal((await action('link',pair,b,{studentRef:'A1'})).status,409);
  assert.equal((await action('link',pair,a,{studentRef:'a-45'})).status,200);
  assert.equal((await (await post('business/dashboard',{},a)).json()).invites.filter(i=>i.student_ref==='A-45').length,2);
  assert.equal((await action('link',pair,a,{studentRef:''})).status,200);
  const custom={batchId,publicEnabled:false,brandName:'Bright <Academy>',certificateTitle:'Typing Award',signatory:'R. Rao',examLabel:'SSC CHSL'};
  assert.equal((await post('business/settings',custom,a)).status,403);
  db.exec("UPDATE business_orgs SET plan='pro'");
  assert.equal((await post('business/settings',custom,a)).status,200);
  assert.equal((await post('business/settings',{...custom,signatory:'x'.repeat(61)},a)).status,400);
  for(const bad of [[ids[0],ids[0]],[...pair,ids[2]],[...pair,ids[3]],Array(26).fill(ids[0])])assert.ok((await action('issue',bad)).status>=400);
  assert.equal((await action('issue',pair,a,{approved:false})).status,400);
  assert.equal((await action('issue',pair,b)).status,409);
  assert.equal(db.prepare('SELECT count(*) n FROM institute_records').get().n,0);
  db.prepare('UPDATE business_batches SET brand_name=?').run('Bright <Academy>');
  const issued=await action('issue',pair);assert.equal(issued.status,200);
  const records=(await issued.json()).issued;
  assert.equal(records.length,2);
  const id=records[0].id;
  assert.match(id,/^[0-9a-f]{32}$/);
  assert.deepEqual((await (await action('issue',pair)).json()).issued,records);
  assert.equal((await action('print',pair,b)).status,409);
  assert.equal((await action('revoke',[records[0].invite_id],b)).status,404);
  db.exec("UPDATE business_batches SET brand_name='Changed'");
  const sheet=(await (await action('print',pair)).json()).sheets[0];
  assert.equal(sheet.certificate_title,'Typing Award');assert.equal(sheet.signatory,'R. Rao');
  assert.equal(sheet.exam_label,'SSC CHSL');assert.equal(sheet.batch_title,'English');
  assert.equal(sheet.issuer,'Bright <Academy>');assert.match(sheet.recipient,/Private/);
  const res=await verify(id);assert.equal(res.status,200);
  assert.match(res.headers.get('Cache-Control'),/no-store/);
  const html=await res.text();assert.match(html,/Bright &lt;Academy&gt;/);assert.doesNotMatch(html,/Private|A-45|example.com/);
  assert.match(await (await verify('TM-LCA-2026-0248')).text(),/No credential was issued/);
  assert.equal((await verify('bad')).status,404);
  assert.equal((await action('revoke',[records[0].invite_id])).status,200);
  assert.equal((await verify(id)).status,410);
  assert.equal((await action('issue',pair)).status,409);
  assert.equal((await action('print',pair)).status,409);
  const deletionTarget=(await (await post('business/dashboard',{},a)).json()).organization;
 assert.equal((await post('business/delete',{},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:deletionTarget.id,confirmName:'wrong'},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:'stale',confirmName:deletionTarget.name},a)).status,400);
 assert.equal((await post('business/delete',{organizationId:deletionTarget.id,confirmName:deletionTarget.name},a)).status,200);
  assert.equal((await verify(records[1].id)).status,404);
 }finally{db.close();}
});
