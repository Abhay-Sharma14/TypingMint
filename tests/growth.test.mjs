import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {challengePrompt,encodeChallenge,decodeChallenge,compareChallenge} from '../src/challenge-core.mjs';
import {cleanPractice} from '../src/practice-account-core.mjs';
import {practiceAccountAPI,validPracticeCaptchaResult} from '../src/practice-account-api.mjs';
import {digest} from '../src/certificate-core.mjs';
import {lessons} from '../src/learning.mjs';
const rec={mode:'words',seconds:60,wpm:50,accuracy:98,errors:2,date:new Date().toISOString(),language:'en'};
test('same friend challenge seed is deterministic and includes enough words',()=>{assert.equal(challengePrompt(42),challengePrompt(42));assert.notEqual(challengePrompt(42),challengePrompt(43));assert.equal(challengePrompt(42).split(' ').length,500);});
test('challenge links validate version, unsigned seed and bounded metrics',()=>{const x={v:1,seed:0xffffffff,wpm:50,accuracy:98};assert.deepEqual(decodeChallenge(encodeChallenge(x)),x);for(const invalid of ['1.4294967296','1.42.50.101','1.42.2001.99','1.-5','2.42','1.42.5','1.2.5.1.extra','1.42.<script>'])assert.equal(decodeChallenge(invalid),null);assert.equal(compareChallenge({wpm:50,accuracy:99},x),1);assert.equal(compareChallenge(x,x),0);});
test('progress saves only allowlisted score fields; no text, PII or assisted attempts',()=>{assert.deepEqual(cleanPractice({...rec,text:'secret',email:'user@foo.com',typed:'private',token:'private'}),rec);assert.equal(cleanPractice({...rec,assisted:true}),null);assert.equal(cleanPractice({...rec,accuracy:101}),null);assert.equal(cleanPractice({...rec,mode:'certificate'}),null);assert.equal(cleanPractice({...rec,date:'nonsense'}),null);});
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('account and challenge pages are noindex with no sitemap entries; feature modules shipped',()=>{for(const route of ['account','typing-challenge']){assert.match(read('dist/'+route+'/index.html'),/noindex,follow/);assert.ok(!read('dist/sitemap.xml').includes('/'+route+'/'));}for(const f of ['account-client','challenge-core','growth-ui','practice-account-core'])assert.ok(read('dist/'+f+'.mjs'));assert.ok(read('dist/index.html').includes('id="practice-account-nav"'));assert.ok(read('dist/privacy/index.html').includes('Optional free practice accounts'));});
const origin='https://typingmint.com';
function req(path,body={},token='',sameOrigin=true){return new Request(origin+'/api/account/'+path,{method:'POST',headers:{Origin:sameOrigin?origin:'https://other.example','Content-Type':'application/json',...(token?{Cookie:'__Host-typingmint-practice='+token}:{})},body:JSON.stringify(body)});}
const api=(request,env)=>practiceAccountAPI(request,env);
test('account API disabled independently from certificates; rejects cross-origin POST',async()=>{assert.equal((await api(req('session'),{})).status,503);assert.equal((await api(req('session',{},'',false),{})).status,403);const c=await api(new Request(origin+'/api/account/config'),{});assert.deepEqual(await c.json(),{enabled:false,siteKey:null,businessEnabled:false});assert.match(c.headers.get('cache-control'),/no-store/);});
let sqlite;try{sqlite=await import('node:sqlite');}catch{}
test('D1-compatible migration, magic link single use, private cross-account progress, dedup and deletion',{skip:!sqlite},async()=>{
 const db=new sqlite.DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON;'+read('migrations/0004_practice_accounts.sql'));
 const env={PRACTICE_ACCOUNTS_ENABLED:'true',RESEND_API_KEY:'test',CERT_FROM_EMAIL:'test@example.com',TURNSTILE_SITE_KEY:'test',TURNSTILE_SECRET:'test',CERT_DB:{prepare(sql){return{bind(...args){const stmt=db.prepare(sql);return {first:async()=>stmt.get(...args),run:async()=>stmt.run(...args),all:async()=>({results:stmt.all(...args)})};}}},async batch(stmts){db.exec('BEGIN');try{for(const s of stmts)await s.run();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}}};
 async function login(email,seed){const token=seed.repeat(64);db.prepare('INSERT INTO practice_login_links(token_hash,email,expires_at) VALUES(?,?,?)').run(await digest(token),email,Date.now()+60000);const res=await api(req('redeem',{token}),env);assert.equal(res.status,200);assert.match(res.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);const session=res.headers.get('set-cookie').split(';')[0].split('=')[1],account=(await res.json()).account;assert.equal((await api(req('redeem',{token}),env)).status,400);return {session,account};}
 const a=await login('a@example.com','a'),b=await login('b@example.com','b');
 const expired='e'.repeat(64);db.prepare('INSERT INTO practice_login_links(token_hash,email,expires_at) VALUES(?,?,?)').run(await digest(expired),'e@example.com',Date.now()-1);assert.equal((await api(req('redeem',{token:expired}),env)).status,400);
 const body={accountId:a.account.id,history:[{...rec,text:'not saved'}],lessons:[lessons[0].id]};
 assert.equal((await api(req('save',body,b.session),env)).status,401);assert.equal((await api(req('save',body,a.session),env)).status,200);assert.equal((await api(req('save',body,a.session),env)).status,200);
 const p=await api(req('progress',{accountId:a.account.id},a.session),env);assert.equal(p.status,200);assert.deepEqual(await p.json(),{history:[rec],lessons:[lessons[0].id]});
 assert.equal((await api(req('progress',{accountId:a.account.id},b.session),env)).status,401);
 assert.deepEqual(await (await api(req('progress',{accountId:b.account.id},b.session),env)).json(),{history:[],lessons:[]});
 assert.equal((await api(req('save',{...body,history:[{...rec,assisted:true}]},a.session),env)).status,400);
 assert.equal((await api(req('delete',{accountId:a.account.id},a.session),env)).status,200);assert.equal((await api(req('progress',{accountId:a.account.id},a.session),env)).status,401);assert.equal(db.prepare('SELECT count(*) AS n FROM practice_events').get().n,0);assert.equal(db.prepare('SELECT count(*) AS n FROM practice_accounts').get().n,1);db.close();
});

test('practice Turnstile test credentials work only on local test hosts, real credentials still require hostname and action',()=>{
 const env={CERTIFICATE_MODE:'test',TURNSTILE_SITE_KEY:'1x00000000000000000000AA',TURNSTILE_SECRET:'1x0000000000000000000000000000000AA'};
 const result={success:true,hostname:'example.com',action:'test'};
 assert.equal(validPracticeCaptchaResult(result,env,'localhost'),true);
 assert.equal(validPracticeCaptchaResult(result,env,'127.0.0.1'),true);
 assert.equal(validPracticeCaptchaResult(result,env,'typingmint.com'),false);
 assert.equal(validPracticeCaptchaResult(result,{...env,CERTIFICATE_MODE:'live'},'localhost'),false);
 assert.equal(validPracticeCaptchaResult({...result,success:false},env,'localhost'),false);
 assert.equal(validPracticeCaptchaResult(result,{...env,TURNSTILE_SECRET:'real'},'localhost'),false);
 const real={TURNSTILE_SITE_KEY:'real',TURNSTILE_SECRET:'real'};
 assert.equal(validPracticeCaptchaResult({success:true,hostname:'typingmint.com',action:'practice_login'},real,'typingmint.com'),true);
 assert.equal(validPracticeCaptchaResult(result,real,'typingmint.com'),false);
});

test('sign-in email has one private CTA, matching text fallback and scoped destination',async()=>{
 const {practiceSignInEmail}=await import('../src/practice-account-api.mjs');
 const token='c'.repeat(64);
 for(const [purpose,label,query] of [['business','Business Pilot','?purpose=business'],['checkout','Exam Pro','?purpose=checkout'],[null,'My Practice',''],['<img>','My Practice','']]){
  const {subject,text,html}=practiceSignInEmail(origin,token,purpose);
  const link=origin+(purpose==='business'?'/auth/business/':'/account/'+query)+'#login='+token;
  assert.equal(subject,'Sign in to TypingMint '+label);
  assert.ok(text.includes(link)&&html.includes('href="'+link+'"'));
  assert.equal(html.split(token).length,2);
  assert.ok(!html.replace(/<[^>]+>/g,'').includes(token));
  assert.match(html,/15 minutes/);
  assert.doesNotMatch(html,/Local test link|<img>/);
 }
 const local=practiceSignInEmail('http://localhost:8787',token,'business');
 assert.match(local.html,/Local test link/);
 assert.ok(local.text.includes('http://localhost:8787/auth/business/#login='+token));
});

test('purchase summary uses verified practice account identity, isolates environments and handles unavailable tables',{skip:!sqlite},async()=>{
 const db=new sqlite.DatabaseSync(':memory:');
 try{
  for(const name of ['0001_certificates.sql','0002_certificate_accounts.sql','0004_practice_accounts.sql','0005_exam_business.sql'])db.exec(read('migrations/'+name));
  const env={PRACTICE_ACCOUNTS_ENABLED:'true',CERTIFICATE_MODE:'live',RESEND_API_KEY:'test',CERT_FROM_EMAIL:'test@example.com',TURNSTILE_SITE_KEY:'test',TURNSTILE_SECRET:'test',CERT_DB:{prepare(sql){return{bind(...args){const stmt=db.prepare(sql);return {first:async()=>stmt.get(...args)};}}}}};
  const now=Date.now(),email='verified@example.com',token='f'.repeat(64),other='e'.repeat(64);
  for(const [id,address,t] of [['a',email,token],['b','another@example.com',other]]){
   db.prepare('INSERT INTO practice_accounts(id,email,created_at) VALUES(?,?,?)').run(id,address,now);
   db.prepare('INSERT INTO practice_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)').run(await digest(t),id,now+60000);
  }
  const purchase=(accountId='a',session=token)=>api(req('purchases',{accountId,email:'another@example.com'},session),env);
  assert.equal((await purchase('b')).status,401);
  assert.equal((await purchase('a','')).status,401);
  assert.deepEqual(await (await purchase()).json(),{examPack:'unpaid',certificate:'not_issued',mode:'live'});
  const exam=(id,account,mode,state)=>db.prepare('INSERT INTO exam_pack_orders(id,account_id,environment,product_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(id,account,mode,'price',state,now,now);
  const cert=(id,owner,mode,state)=>db.prepare('INSERT INTO certificate_attempts(id,token_hash,environment,prompt,started_at,deadline,updated_at,owner_email,status) VALUES(?,?,?,?,?,?,?,?,?)').run(id,'hash',mode,'',now,now,now,owner,state);
  exam('test-a','a','test','paid');cert('test-cert',email,'test','issued');
  exam('other','b','live','paid');cert('other-cert','another@example.com','live','issued');
  assert.deepEqual(await (await purchase()).json(),{examPack:'unpaid',certificate:'not_issued',mode:'live'});
  exam('live-a','a','live','ordered');cert('pending',email,'live','ordered');
  assert.deepEqual(await (await purchase()).json(),{examPack:'ordered',certificate:'ordered',mode:'live'});
  db.exec("UPDATE exam_pack_orders SET status='paid' WHERE id='live-a'");
  cert('issued',email,'live','issued');
  const response=await purchase();
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.deepEqual(await response.json(),{examPack:'paid',certificate:'issued',mode:'live'});
  db.exec("UPDATE exam_pack_orders SET status='revoked' WHERE id='live-a'; UPDATE certificate_attempts SET status='revoked' WHERE owner_email='verified@example.com' AND environment='live'");
  assert.deepEqual(await (await purchase()).json(),{examPack:'revoked',certificate:'revoked',mode:'live'});
  db.exec('DROP TABLE exam_pack_orders');
  assert.deepEqual(await (await purchase()).json(),{examPack:null,certificate:'revoked',mode:'live'});
  env.CERTIFICATE_MODE='disabled';
  assert.deepEqual(await (await purchase()).json(),{examPack:null,certificate:null,mode:null});
 }finally{db.close();}
});

test('sign-in throttle reports retry delay without sending another email',async t=>{
 const original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original;});
 const calls=[];
 globalThis.fetch=async url=>{calls.push(url);return Response.json({success:true,hostname:'typingmint.com',action:'practice_login'});};
 for(const blocked of [1,2,3]){
  let count=0;
  const env={PRACTICE_ACCOUNTS_ENABLED:'true',RESEND_API_KEY:'test',CERT_FROM_EMAIL:'test@example.com',TURNSTILE_SITE_KEY:'site',TURNSTILE_SECRET:'secret',CERT_DB:{prepare(){return {bind:()=>({first:async()=>({count:++count===blocked?100:1})})};}}};
  const res=await api(req('request',{email:'user@example.com',turnstileToken:'test'}),env);
  assert.equal(res.status,429);
  const delay=Number(res.headers.get('Retry-After'));
  assert.ok(delay>0&&delay<=(blocked===3?86400:3600));
 }
 assert.equal(calls.length,3);
 assert.ok(calls.every(url=>url.includes('siteverify')));
});
