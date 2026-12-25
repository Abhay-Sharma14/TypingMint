import {catalog} from './dev-catalog.mjs';
import {source,result} from './dev-harness.mjs';
import {practiceSession} from './practice-account-api.mjs';
import {digest,randomHex,hmacValid} from './certificate-core.mjs';
import {examPackPrice} from './pricing.mjs';
import {manualInstructions,validReference} from './manual-commerce.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error,status=400)=>json({error},status);
async function read(r,max){
 const reader=r.body.getReader(),decoder=new TextDecoder();let n=0,out='';
 for(;;){const {done,value}=await reader.read();if(done)return JSON.parse(out+decoder.decode());if((n+=value.length)>max){await reader.cancel();throw Error('size')}out+=decoder.decode(value,{stream:true})}
}
export async function execute(env,s,code){
 const url=new URL(env.DEV_JUDGE_URL);
 if(url.protocol!=='https:'||!env.DEV_JUDGE_TOKEN||env.DEV_JUDGE_ISOLATED!=='true')throw Error();
 const language_id=Number(env['DEV_ID_'+s.language.toUpperCase()]||{java:62,python:71,sql:71,javascript:63,typescript:74}[s.language]);
 const response=await fetch(new URL('/submissions?wait=true&base64_encoded=false',url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','X-Auth-Token':env.DEV_JUDGE_TOKEN},body:JSON.stringify({language_id,source_code:source(s,code),enable_network:false,cpu_time_limit:3,wall_time_limit:5,memory_limit:262144,max_file_size:20,max_processes_and_or_threads:32})});
 if(!response.ok)throw Error();
 const x=await read(response,65536);
 if(!x.status||x.status.id<3||x.status.id===13)throw Error();
 const stdout=x.stdout||'',stderr=x.compile_output||x.stderr||(x.status.id===3?'':x.message||x.status.description);
 if(new TextEncoder().encode(stdout+stderr).length>20480)throw Error();
 return result(s,stdout,stderr,x.status.id===3?0:x.exit_code||1,Math.round(Number(x.time||0)*1000));
}
export async function codeAPI(req,e){
 const u=new URL(req.url),path=u.pathname.slice(10);
 if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||!req.headers.get('Content-Type')?.startsWith('application/json'))return fail('Invalid request.',403);
 let b;try{b=await read(req,30000);if(!b||typeof b!=='object')throw Error()}catch{return fail('Invalid or oversized request.')}
 const s=catalog.find(x=>x.id===b.snippetId&&x.language===b.language);
 if(path==='run'&&(!s||typeof b.code!=='string'||!b.code.trim()||new TextEncoder().encode(b.code).length>12000||!['typing','sandbox'].includes(b.mode)))return fail('Invalid snippet, mode or code.');
 if(!e.CERT_DB)return fail('Runner is not configured.',503);
 const q=(sql,...args)=>e.CERT_DB.prepare(sql).bind(...args);
 try{
  const now=Date.now(),minute=Math.floor(now/60000),account=await practiceSession(req,e),mode=e.CERTIFICATE_MODE;
  for(const key of ['ip:'+ (req.headers.get('CF-Connecting-IP')||'local'),...(account?['user:'+account.id]:[])]){
   const row=await q('INSERT INTO practice_login_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',await digest('dev:'+key+':'+minute),(minute+1)*60000).first();
   if(row.count>15)return fail('Too many requests. Retry in a minute.',429);
  }
  if(path==='verify'&&/^[0-9a-f]{32}$/.test(b.id)){
   const cert=await q("SELECT a.snippet_id,a.finished_at,a.wpm FROM dev_assessments a JOIN dev_pro_entitlements e ON e.id=a.entitlement_id WHERE a.id=? AND a.finished_at IS NOT NULL AND e.status='paid' AND e.environment=?",b.id,mode).first();
   return cert?json(cert):fail('Certificate unavailable.',404);
  }
  const ent=account&&['test','live'].includes(mode)?await q('SELECT * FROM dev_pro_entitlements WHERE email=? AND environment=?',account.email,mode).first():null;
  const pro=ent?.status==='paid';
  if(pro&&path==='start'&&s){
   const id=randomHex(16);
   await q('INSERT INTO dev_assessments(id,entitlement_id,snippet_id,started_at) VALUES(?,?,?,?)',id,ent.id,s.id,now).run();
   return json({id});
  }
  if(pro&&path==='finish'&&s){
   const a=await q('SELECT * FROM dev_assessments WHERE id=? AND entitlement_id=? AND snippet_id=? AND finished_at IS NULL',b.id,ent.id,s.id).first();
   if(!a||now-a.started_at>900000||b.code!==s.targetCode)return fail('Type the complete reference within 15 minutes.');
   const wpm=Math.round(s.targetCode.length*12000/Math.max(1000,now-a.started_at));
   if(wpm>300)return fail('Invalid duration.');
   const report=await execute(e,s,s.targetCode);
   if(!report.tests.every(t=>t.passed))return fail('Reference tests did not pass.');
   await q('UPDATE dev_assessments SET finished_at=?,wpm=? WHERE id=? AND finished_at IS NULL',now,wpm,a.id).run();
   return json({id:a.id});
  }
  if(path==='run'){
   if(!s.isFreePreview&&!pro)return fail('Developer Pro required. Both Basics snippets are free to run.',402);
   if(!e.DEV_JUDGE_URL)return fail('Remote runner unavailable. Typing practice remains free.',503);
   const extra={square:[-3,9],iseven:[-2,true],greet:['Mint','Hello, Mint'],account:[23,23],counter:[5,5],binarysearch:[5,2],twosum:[13,[0,2]],repository:[7,7]}[s.key];
   const checks=pro&&extra?{...s,testCases:[...s.testCases,{name:'Extended case',arg:extra[0],expected:extra[1]}]}:s;
   const r=await execute(e,checks,b.code);
   if(checks!==s)r.tests.at(-1).name='Extended case';
   if(pro)await q('INSERT INTO dev_runs VALUES(?,?,?,?,?,1,?)',randomHex(),ent.id,s.id,r.tests.filter(x=>x.passed).length,r.tests.length,now).run();
   return json({...r,pro});
  }
  if(!account)return fail('Sign in to My Practice first.',401);
  if(path==='history')return json({pro,certificates:pro?(await q('SELECT id,snippet_id FROM dev_assessments WHERE entitlement_id=? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 20',ent.id).all()).results:[],runs:pro?(await q('SELECT snippet_id,passed,total,created_at FROM dev_runs WHERE entitlement_id=? ORDER BY created_at DESC LIMIT 50',ent.id).all()).results:[]});
  if(pro)return json({pro});
  if(ent?.status==='revoked'||!['test','live'].includes(mode)||e.DEV_PRO_ENABLED!=='true'||e.DEV_JUDGE_ISOLATED!=='true'||!e.DEV_JUDGE_TOKEN||!e.DEV_JUDGE_URL)return fail('Developer Pro checkout is unavailable.',503);
  const key=e.RAZORPAY_KEY_ID,secret=e.RAZORPAY_KEY_SECRET;
  async function razor(endpoint,body){
   const r=await fetch('https://api.razorpay.com/v1/'+endpoint,{method:body?'POST':'GET',headers:{Authorization:'Basic '+btoa(key+':'+secret),'Content-Type':'application/json'},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(9000)});
   if(!r.ok)throw Error();return r.json();
  }
  const gateway=key?.startsWith('rzp_'+mode+'_')&&secret;
  if(path==='confirm'&&gateway&&ent?.order_id&&/^pay_\w+$/.test(b.payment)){
   if(!await hmacValid(secret,ent.order_id+'|'+b.payment,b.signature))return fail('Invalid payment signature.');
   const p=await razor('payments/'+b.payment);
   if(p.id!==b.payment||p.order_id!==ent.order_id||p.status!=='captured'||p.amount!==ent.amount||p.currency!==ent.currency||p.amount_refunded)return fail('Payment has not been confirmed.');
   await q("UPDATE dev_pro_entitlements SET status='paid',payment_id=?,purchased_at=? WHERE id=? AND status='pending'",p.id,now,ent.id).run();
   return json({pro:true});
  }
  if(path!=='order')return fail('Unknown operation.');
  if(ent?.utr)return json({pending:true});
  const country=req.cf?.country||(mode==='test'?'IN':null);
  if(!country)return fail('Unable to confirm checkout region.');
  const {amount,currency}=examPackPrice(country),id=ent?.id||randomHex(16);
  if(ent&&ent.currency!==currency)return fail('Resume checkout in the original purchase region.');
  if(!ent)await q("INSERT INTO dev_pro_entitlements(id,email,status,environment,amount,currency) VALUES(?,?,'pending',?,?,?)",id,account.email,mode,amount,currency).run();
  if(gateway){
   let order=ent?.order_id;
   if(!order){
    const o=await razor('orders',{amount,currency,receipt:id,notes:{product:'developer_pro'}});
    if(o.amount!==amount||o.currency!==currency||!/^order_\w+$/.test(o.id))throw Error();
    await q("UPDATE dev_pro_entitlements SET order_id=? WHERE id=? AND order_id IS NULL AND status='pending'",o.id,id).run();
    order=(await q('SELECT order_id FROM dev_pro_entitlements WHERE id=?',id).first()).order_id;
   }
   return json({key,order,amount,currency});
  }
  const manual=manualInstructions(e,country);
  if(!manual||manual.test)return fail('No live checkout configured.',503);
  if(!b.utr)return json({manual});
  if(typeof b.utr!=='string'||!validReference(b.utr))return fail('Enter a valid reference.');
  await q("UPDATE dev_pro_entitlements SET utr=? WHERE id=? AND status='pending' AND utr IS NULL",b.utr.trim().toUpperCase(),id).run();
  return json({pending:true});
 }catch{return fail('Service unavailable. Please retry later.',503)}
}
