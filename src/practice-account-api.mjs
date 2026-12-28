import {randomHex,digest,validEmail,paymentEnvironment} from './certificate-core.mjs';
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
async function limit(env,key,max,window,now=Date.now()){const bucket=await digest('practice|'+key+'|'+Math.floor(now/window));const row=await first(env,'INSERT INTO practice_login_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',bucket,(Math.floor(now/window)+1)*window);return row.count<=max;}
async function boundedBody(request){let size=0,out='';const reader=request.body?.getReader();if(!reader)throw Error('body');const decoder=new TextDecoder('utf-8',{fatal:true});try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32000){await reader.cancel();throw Error('size');}out+=decoder.decode(value,{stream:true});}return JSON.parse(out+decoder.decode());}finally{reader.releaseLock();}}
export function validPracticeCaptchaResult(result,env,hostname,action='practice_login'){
 const dummySite='1x00000000000000000000AA',dummySecret='1x0000000000000000000000000000000AA';
 if(result?.success!==true)return false;
 // The official dummy credentials are permitted only for loopback development in test mode.
 if(env.TURNSTILE_SITE_KEY===dummySite||env.TURNSTILE_SECRET===dummySecret)return env.CERTIFICATE_MODE==='test'&&['localhost','127.0.0.1','[::1]'].includes(hostname)&&env.TURNSTILE_SITE_KEY===dummySite&&env.TURNSTILE_SECRET===dummySecret;
 return result.action===action&&result.hostname===hostname;
}
export async function verifyTurnstile(request,env,token,action){if(typeof token!=='string'||!token||token.length>2048)return false;const body=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});const ip=request.headers.get('CF-Connecting-IP');if(ip)body.set('remoteip',ip);const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body,signal:AbortSignal.timeout(10000)});if(!res.ok)return false;const j=await res.json();return validPracticeCaptchaResult(j,env,new URL(request.url).hostname,action);}
export async function practiceAccountAPI(request,env){
 const url=new URL(request.url),path=url.pathname.slice('/api/account/'.length),ready=practiceAccountsReady(env);
 if(path==='config'&&request.method==='GET'){
  const config={enabled:ready,siteKey:ready?env.TURNSTILE_SITE_KEY:null,businessEnabled:ready&&env.BUSINESS_PILOT_ENABLED==='true'};
  if(['localhost','127.0.0.1','[::1]'].includes(url.hostname)){
   config.businessMissing=['PRACTICE_ACCOUNTS_ENABLED','BUSINESS_PILOT_ENABLED'].filter(k=>env[k]!=='true');
   for(const name of ['CERT_DB','RESEND_API_KEY','TURNSTILE_SITE_KEY','TURNSTILE_SECRET'])if(!env[name])config.businessMissing.push(name);
   if(!env.PRACTICE_FROM_EMAIL&&!env.CERT_FROM_EMAIL)config.businessMissing.push('PRACTICE_FROM_EMAIL or CERT_FROM_EMAIL');
  }
  return json(config);
 }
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
   if(!await verifyTurnstile(request,env,input.turnstileToken,'practice_login'))return error('Complete the security check.',403);
   const ip=request.headers.get('CF-Connecting-IP')||'unknown';
   for(const [key,max,window] of [['ip:'+ip,10,3600000],['email:'+email,3,3600000],['all',80,86400000]]){
    if(await limit(env,key,max,window,now))continue;
    const retryAt=(Math.floor(now/window)+1)*window;
    const response=error('Sign-in request limit reached. Check your inbox for an unused link.',429);
    response.headers.set('Retry-After',String(Math.max(1,Math.ceil((retryAt-Date.now())/1000))));
    return response;
   }
   await env.CERT_DB.batch([q(env,'DELETE FROM practice_login_links WHERE expires_at<?',now),q(env,'DELETE FROM practice_sessions WHERE expires_at<?',now),q(env,'DELETE FROM practice_login_limits WHERE expires_at<?',now)]);
   const token=randomHex(32),hash=await digest(token);
   await run(env,'INSERT INTO practice_login_links(token_hash,email,expires_at) VALUES(?,?,?)',hash,email,now+15*60000);
   const message=practiceSignInEmail(url.origin,token,input.purpose);
   try{const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.PRACTICE_FROM_EMAIL||env.CERT_FROM_EMAIL,to:[email],...message}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('mail');}catch{await run(env,'DELETE FROM practice_login_links WHERE token_hash=?',hash);return error('Email could not be sent. Try again later.',503);}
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
  if(path==='purchases'){
   // The practice magic link verifies the same email used by the separate certificate
   // account. Return only status, never another account's purchase or certificate details.
   const mode=['test','live'].includes(env.CERTIFICATE_MODE)?env.CERTIFICATE_MODE:null;
   const certMode=paymentEnvironment(env);
   const exam=async()=>{if(!mode)return null;try{
    const row=await first(env,'SELECT status FROM exam_pack_orders WHERE account_id=? AND environment=?',account.id,mode);
    return row?.status||'unpaid';
   }catch{return null;}};
   const certificate=async()=>{if(!certMode)return null;try{
    const row=await first(env,"SELECT status FROM certificate_attempts WHERE owner_email=? AND environment=? AND status IN ('issued','ordering','ordered','revoked') ORDER BY CASE status WHEN 'issued' THEN 0 WHEN 'ordered' THEN 1 WHEN 'ordering' THEN 2 ELSE 3 END LIMIT 1",account.email,certMode);
    return row?.status||'not_issued';
   }catch{return null;}};
   const [examPack,certificateStatus]=await Promise.all([exam(),certificate()]);
   return json({examPack,certificate:certificateStatus,mode});
  }
  if(path==='progress'){
   const [events,done]=await Promise.all([
    q(env,'SELECT record_json FROM practice_events WHERE account_id=? ORDER BY recorded_at DESC,event_id DESC LIMIT 250',account.id).all(),
    q(env,'SELECT lesson_id FROM practice_lessons WHERE account_id=?',account.id).all()
   ]);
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

export function practiceSignInEmail(origin,token,purpose){
 const business=purpose==='business',checkout=purpose==='checkout';
 const section=business?'Business Pilot':checkout?'Exam Pro':'My Practice';
 const subject='Sign in to TypingMint '+section;
 const title=business?'Open your business dashboard':checkout?'Continue to Exam Pro':'Sync your typing progress';
 const action=business?'Sign in to Business Pilot':checkout?'Sign in to Exam Pro':'Sign in to My Practice';
 const description=business?'Confirm your sign-in to create batches, invite candidates and review results.':checkout?'Confirm your sign-in to access your mock tests and score history.':'Confirm your sign-in to save your results and continue lessons across devices.';
 const url=new URL(business?'/auth/business/':'/account/',origin);
 if(checkout)url.searchParams.set('purpose',purpose);
 url.hash='login='+token;
 const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
 const note=local?'Local test link. Open it on the computer running TypingMint.':'';
 const safety='Keep this link private. If you didn’t request it, you can ignore this email.';
 const text=[subject,description,business?'Open this link within 15 minutes to sign in automatically.':'Open this one-time link within 15 minutes, then select Sign in.',url.href,note,safety].filter(Boolean).join('\n\n');
 const html=`<!doctype html><html lang="en"><body style="margin:0;background:#f4f7fa;font-family:Arial,Helvetica,sans-serif;color:#142b29">
 <div style="display:none;max-height:0;overflow:hidden">Your one-time sign-in link expires in 15 minutes. ${note}</div>
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f4f7fa"><tr><td align="center" style="padding:28px 12px">
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:560px;border:1px solid #dfe9e6;border-radius:18px;overflow:hidden;text-align:left">
 <tr><td height="5" bgcolor="#059669" style="background:linear-gradient(90deg,#059669,#38bdf8,#a78bfa);font-size:0"> </td></tr>
 <tr><td style="padding:24px 26px;font-size:23px;font-weight:bold;letter-spacing:-1px">Typing<span style="color:#047857">Mint</span><span style="float:right;font-size:12px;letter-spacing:0;color:#065f46;background:#e2f8ef;border-radius:16px;padding:6px 11px">${section}</span></td></tr>
 <tr><td bgcolor="#ecfdf5" style="padding:26px;background:linear-gradient(115deg,#e3fbef,#edf6ff,#f3efff)">
 <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;letter-spacing:-0.7px">${title}</h1>
 <p style="margin:0;color:#354c54;font-size:16px;line-height:24px">${description}</p></td></tr>
 <tr><td style="padding:26px">
 <a href="${url.href}" style="display:inline-block;background:#047857;color:#fff;border:14px solid #047857;border-radius:10px;font-size:16px;font-weight:bold;text-decoration:none">&nbsp; ${action} &rarr; &nbsp;</a>
 <p style="font-size:15px;line-height:23px;margin:18px 0 8px">${business?'Your business dashboard opens automatically after verification.':'On the next page, select <strong>Sign in</strong> to finish.'}</p>
 <p style="margin:0;color:#52636b;font-size:14px;line-height:22px">Single use &nbsp;·&nbsp; Expires in <strong>15 minutes</strong></p>
 ${local?'<p style="color:#854d0e;font-size:14px;line-height:21px">'+note+'</p>':''}
 </td></tr><tr><td style="border-top:1px solid #e6ebef;padding:20px 26px;font-size:13px;line-height:20px;color:#52636b">${safety}</td></tr>
 </table></td></tr></table></body></html>`;
 return {subject,text,html};
}
