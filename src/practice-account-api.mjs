import {randomHex,digest,validEmail} from './certificate-core.mjs';
import {cleanPractice,cleanLesson} from './practice-account-core.mjs';
import {lessons} from './learning.mjs';
const COOKIE='__Host-typingmint-practice',TTL=30*86400000;
const tokenOK=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const q=(env,sql,...args)=>env.CERT_DB.prepare(sql).bind(...args);
const first=(env,sql,...args)=>q(env,sql,...args).first();
const run=(env,sql,...args)=>q(env,sql,...args).run();
const cookieToken=r=>r.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
const cookie=(value,age)=>COOKIE+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
const json=(data,status=200,c)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(c?{'Set-Cookie':c}:{})}});
const error=(message,status=400)=>json({error:message},status);
export const practiceAccountsReady=env=>env.PRACTICE_ACCOUNTS_ENABLED==='true'&&!!(env.CERT_DB&&env.RESEND_API_KEY&&(env.PRACTICE_FROM_EMAIL||env.CERT_FROM_EMAIL)&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET);
export async function practiceSession(request,env){const token=cookieToken(request);if(!tokenOK(token))return null;return first(env,'SELECT a.id,a.email FROM practice_sessions s JOIN practice_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>?',await digest(token),Date.now());}
async function limit(env,key,max,window){const now=Date.now(),bucket=await digest('practice|'+key+'|'+Math.floor(now/window));const row=await first(env,'INSERT INTO practice_login_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',bucket,(Math.floor(now/window)+1)*window);return row.count<=max;}
async function boundedBody(request){let size=0,out='';const reader=request.body?.getReader();if(!reader)throw Error('body');const decoder=new TextDecoder('utf-8',{fatal:true});try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32000){await reader.cancel();throw Error('size');}out+=decoder.decode(value,{stream:true});}return JSON.parse(out+decoder.decode());}finally{reader.releaseLock();}}
export function validPracticeCaptchaResult(result,env,hostname){
 const dummySite='1x00000000000000000000AA',dummySecret='1x0000000000000000000000000000000AA';
 if(result?.success!==true)return false;
 // The official dummy credentials are permitted only for loopback development in test mode.
 if(env.TURNSTILE_SITE_KEY===dummySite||env.TURNSTILE_SECRET===dummySecret)return env.CERTIFICATE_MODE==='test'&&['localhost','127.0.0.1','[::1]'].includes(hostname)&&env.TURNSTILE_SITE_KEY===dummySite&&env.TURNSTILE_SECRET===dummySecret;
 return result.action==='practice_login'&&result.hostname===hostname;
}
async function captcha(request,env,token){if(typeof token!=='string'||!token||token.length>2048)return false;const body=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});const ip=request.headers.get('CF-Connecting-IP');if(ip)body.set('remoteip',ip);const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body,signal:AbortSignal.timeout(10000)});if(!res.ok)return false;const j=await res.json();return validPracticeCaptchaResult(j,env,new URL(request.url).hostname);}
export async function practiceAccountAPI(request,env){
 const url=new URL(request.url),path=url.pathname.slice('/api/account/'.length),ready=practiceAccountsReady(env);
 if(path==='config'&&request.method==='GET')return json({enabled:ready,siteKey:ready?env.TURNSTILE_SITE_KEY:null});
 if(request.method!=='POST')return error('Method not allowed.',405);
 if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return error('Invalid request.',403);
 if(!ready)return error('Practice accounts are not configured yet. Guest practice remains free.',503);
 let input;try{input=await boundedBody(request);}catch{return error('Invalid request body.');}if(!input||typeof input!=='object'||Array.isArray(input))return error('Invalid request body.');
 try{
  const now=Date.now();
  if(path==='session'){const account=await practiceSession(request,env);return json({account});}
  if(path==='logout'){const t=cookieToken(request);if(tokenOK(t))await run(env,'DELETE FROM practice_sessions WHERE token_hash=?',await digest(t));return json({ok:true},200,cookie('',0));}
  if(path==='request'){
   const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
   if(!validEmail(email))return error('Enter a valid email address.');
   if(!await captcha(request,env,input.turnstileToken))return error('Complete the security check.',403);
   const ip=request.headers.get('CF-Connecting-IP')||'unknown';
   if(!await limit(env,'ip:'+ip,10,3600000)||!await limit(env,'email:'+email,3,3600000)||!await limit(env,'all',80,86400000))return error('Too many requests. Try again later.',429);
   await env.CERT_DB.batch([q(env,'DELETE FROM practice_login_links WHERE expires_at<?',now),q(env,'DELETE FROM practice_sessions WHERE expires_at<?',now),q(env,'DELETE FROM practice_login_limits WHERE expires_at<?',now)]);
   const token=randomHex(32),hash=await digest(token);
   await run(env,'INSERT INTO practice_login_links(token_hash,email,expires_at) VALUES(?,?,?)',hash,email,now+15*60000);
   const purpose=['checkout','business'].includes(input.purpose)?input.purpose:null;const link=url.origin+'/account/'+(purpose?'?purpose='+purpose:'')+'#login='+token;
   try{const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.PRACTICE_FROM_EMAIL||env.CERT_FROM_EMAIL,to:[email],subject:'Sign in to TypingMint practice',text:'Open this link within 15 minutes and confirm sign-in: '+link+'\nIgnore this message if you did not request it.'}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('mail');}catch{await run(env,'DELETE FROM practice_login_links WHERE token_hash=?',hash);return error('Email could not be sent. Try again later.',503);}
   return json({sent:true});
  }
  if(path==='redeem'){
   if(!tokenOK(input.token))return error('Invalid or expired sign-in link.');
   const row=await first(env,'UPDATE practice_login_links SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>? RETURNING email',now,await digest(input.token),now);
   if(!row)return error('Invalid or expired sign-in link.');
   await run(env,'INSERT OR IGNORE INTO practice_accounts(id,email,created_at) VALUES(?,?,?)',randomHex(16),row.email,now);
   const account=await first(env,'SELECT id,email FROM practice_accounts WHERE email=?',row.email),token=randomHex(32),old=cookieToken(request);
   await run(env,'INSERT INTO practice_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)',await digest(token),account.id,now+TTL);
   if(tokenOK(old))await run(env,'DELETE FROM practice_sessions WHERE token_hash=?',await digest(old));
   return json({account},200,cookie(token,TTL/1000));
  }
  const account=await practiceSession(request,env);if(!account||input.accountId!==account.id)return error('Sign in again to continue.',401);
  if(path==='progress'){
   const events=await q(env,'SELECT record_json FROM practice_events WHERE account_id=? ORDER BY recorded_at DESC,event_id DESC LIMIT 250',account.id).all(),done=await q(env,'SELECT lesson_id FROM practice_lessons WHERE account_id=?',account.id).all();
   return json({history:events.results.map(x=>JSON.parse(x.record_json)),lessons:done.results.map(x=>x.lesson_id)});
  }
  if(path==='save'){
   if(!await limit(env,'save:'+account.id,200,3600000))return error('Too many progress updates. Try again later.',429);
   if(!Array.isArray(input.history)||input.history.length>40||!Array.isArray(input.lessons)||input.lessons.length>12)return error('Invalid progress batch.');
   const records=input.history.map(cleanPractice),ids=input.lessons.map(cleanLesson);
   if(records.some(x=>!x)||ids.some(x=>!x||!lessons.some(l=>l.id===x)))return error('Invalid practice record.');
   if(records.some(x=>Date.parse(x.date)>now+300000))return error('Invalid practice date.');
   const statements=[];
   for(const item of records)statements.push(q(env,'INSERT OR IGNORE INTO practice_events(account_id,event_id,record_json,recorded_at) VALUES(?,?,?,?)',account.id,await digest(JSON.stringify(item)),JSON.stringify(item),Date.parse(item.date)));
   for(const id of ids)statements.push(q(env,'INSERT OR IGNORE INTO practice_lessons(account_id,lesson_id) VALUES(?,?)',account.id,id));
   statements.push(q(env,'DELETE FROM practice_events WHERE account_id=? AND event_id NOT IN (SELECT event_id FROM practice_events WHERE account_id=? ORDER BY recorded_at DESC,event_id DESC LIMIT 250)',account.id,account.id));
   await env.CERT_DB.batch(statements);return json({ok:true});
  }
  if(path==='delete'){
   await env.CERT_DB.batch([q(env,'DELETE FROM practice_login_links WHERE email=?',account.email),q(env,'DELETE FROM practice_events WHERE account_id=?',account.id),q(env,'DELETE FROM practice_lessons WHERE account_id=?',account.id),q(env,'DELETE FROM practice_sessions WHERE account_id=?',account.id),q(env,'DELETE FROM practice_accounts WHERE id=?',account.id)]);
   return json({ok:true},200,cookie('',0));
  }
  return error('Unknown endpoint.',404);
 }catch{return error('Practice accounts are temporarily unavailable. Try again later.',503);}
}
