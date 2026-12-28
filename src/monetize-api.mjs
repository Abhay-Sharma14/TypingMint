import {verifyRecord,manageRecords} from './institute-api.mjs';
import {manualInstructions,validReference,examPaymentWhatsapp} from './manual-commerce.mjs';
import {benchmark,internationalProfiles} from './exam-benchmarks.mjs';
import {examText,profiles} from './advanced.mjs';
import {dataPassage} from './exam-benchmarks.mjs';
import {examReport} from './exam-report.mjs';
import {examPackPrice} from './pricing.mjs';
import {practiceAccountsReady,practiceSession,verifyTurnstile} from './practice-account-api.mjs';
import {randomHex,digest,hmacValid} from './certificate-core.mjs';
import {dodo,dodoMode,dodoSignature,checkoutURL} from './dodo-certificate.mjs';
import {PILOT_BATCH_LIMIT,PILOT_INVITE_LIMIT,PRO_MONTHLY_INVITE_LIMIT,utcMonthWindow} from './plans.mjs';
import {businessCommerceConfig} from './business-commerce.mjs';
import {PACK_PRICE,PACK_CURRENCY,allMockCatalog,mockPrompt,matchPackPayment,businessLanguages,assessmentPrompt,scoreAssessment} from './monetize-core.mjs';
const q=(e,s,...a)=>e.CERT_DB.prepare(s).bind(...a),first=(e,s,...a)=>q(e,s,...a).first(),run=(e,s,...a)=>q(e,s,...a).run(),all=async(e,s,...a)=>(await q(e,s,...a).all()).results||[];
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const err=(error,status=400)=>json({error},status);
const idOK=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s),tokenOK=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const paymentOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const bounded=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(s);
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const razorReady=e=>!!(e.RAZORPAY_KEY_ID&&e.RAZORPAY_KEY_SECRET&&e.RAZORPAY_EXAM_WEBHOOK_SECRET&&e.RAZORPAY_KEY_ID.startsWith('rzp_'+e.CERTIFICATE_MODE+'_'));
const dodoPackReady=e=>!!(dodoMode(e)===e.CERTIFICATE_MODE&&dodoMode(e)&&e.DODO_PAYMENTS_API_KEY&&e.DODO_EXAM_WEBHOOK_KEY&&[e.DODO_EXAM_PRODUCT_IN,e.DODO_EXAM_PRODUCT_USD].some(p=>/^pdt_[A-Za-z0-9_-]+$/.test(p||'')));
export const packReady=e=>!!(e.EXAM_PACK_ENABLED==='true'&&practiceAccountsReady(e)&&!!mode(e));
async function razor(e,path,options={}){const r=await fetch('https://api.razorpay.com/v1/'+path,{...options,headers:{Authorization:'Basic '+btoa(e.RAZORPAY_KEY_ID+':'+e.RAZORPAY_KEY_SECRET),'Content-Type':'application/json'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('gateway');return r.json();}
async function settleRazor(e,paymentId){if(!/^pay_[A-Za-z0-9]+$/.test(paymentId||''))return false;const p=await razor(e,'payments/'+paymentId);if(p.id!==paymentId)return false;const row=await first(e,"SELECT * FROM exam_pack_orders WHERE checkout_id=? AND environment=? AND pay_provider='razorpay'",p.order_id,mode(e));if(!row||p.currency!==row.pay_currency||p.amount!==row.pay_amount)return false;
 if(Number(p.amount_refunded||0)>=row.pay_amount){await e.CERT_DB.batch([q(e,'INSERT OR IGNORE INTO exam_pack_refunds(payment_id,recorded_at) VALUES(?,?)',paymentId,Date.now()),q(e,"UPDATE exam_pack_orders SET status='revoked',updated_at=? WHERE id=? AND (payment_id=? OR status='ordered')",Date.now(),row.id,paymentId)]);return true;}
 if(p.status!=='captured'||p.captured!==true)return false;if(row.status==='paid')return row.payment_id===paymentId;if(row.status==='revoked')return false;await run(e,"UPDATE exam_pack_orders SET status='paid',payment_id=?,updated_at=? WHERE id=? AND status='ordered' AND NOT EXISTS(SELECT 1 FROM exam_pack_refunds WHERE payment_id=?)",paymentId,Date.now(),row.id,paymentId);return true;
}
export const businessReady=e=>e.BUSINESS_PILOT_ENABLED==='true'&&practiceAccountsReady(e);
const mode=e=>['test','live'].includes(e.CERTIFICATE_MODE)?e.CERTIFICATE_MODE:null;
async function raw(request,limit=100000){const reader=request.body?.getReader();if(!reader)throw Error('body');let size=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('size');}text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}finally{reader.releaseLock();}}
async function body(r){const x=JSON.parse(await raw(r));if(!x||typeof x!=='object'||Array.isArray(x))throw Error('body');return x;}
const changed=r=>Number(r.meta?.changes??r.changes??0)>0;
const localExam=(request,e)=>mode(e)==='test'&&e.LOCAL_EXAM_SIMULATION==='true'&&['localhost','127.0.0.1','[::1]'].includes(new URL(request.url).hostname);
const examManual=(request,e)=>localExam(request,e)?{test:true,amount:9900,currency:'INR'}:manualInstructions(e,buyerCountry(request,e));
const buyerCountry=(request,e)=>localExam(request,e)?'IN':mode(e)==='test'?(request.cf?.country||'IN'):request.cf?.country;const buyerProduct=(request,e)=>buyerCountry(request,e)==='IN'?e.DODO_EXAM_PRODUCT_IN:e.DODO_EXAM_PRODUCT_USD;const provider=(request,e)=>buyerCountry(request,e)==='IN'&&razorReady(e)?'razorpay':'dodo';const allowedBuyer=(request,e)=>/^[A-Z]{2}$/.test(buyerCountry(request,e)||'')&&(provider(request,e)==='razorpay'||(dodoPackReady(e)&&/^pdt_[A-Za-z0-9_-]+$/.test(buyerProduct(request,e)||'')));
const mockPass=(mock,score)=>{const b=benchmark(mock.profile,mock.language);return (!b.chars||score.correct>=b.chars)&&(!b.wpm||score.wpm>=b.wpm)&&(!b.accuracy||score.accuracy>=b.accuracy)&&(!b.kph||score.correct*3600/mock.seconds>=b.kph);};
const owner=(e,id)=>first(e,'SELECT * FROM business_orgs WHERE owner_id=?',id);
// Recover newly generated links without storing bearer tokens in D1.
// A dedicated stable Worker secret enables re-copy on other devices; random tokens remain valid without it.
async function derivedInviteToken(e,id){
 if(typeof e.BUSINESS_INVITE_SECRET!=='string'||e.BUSINESS_INVITE_SECRET.length<32)return null;
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(e.BUSINESS_INVITE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=await crypto.subtle.sign('HMAC',key,enc.encode('typingmint:business-invite:v1:'+id));
 return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
const newInviteToken=async(e,id)=>(await derivedInviteToken(e,id))||randomHex(32);
// Check the current organization plan and invitation count inside the INSERT, including public joins.
const inviteQuotaSQL=`EXISTS(SELECT 1 FROM business_orgs o WHERE o.id=? AND
 (SELECT COUNT(*) FROM business_invites i JOIN business_batches b ON b.id=i.batch_id
  WHERE b.org_id=o.id AND (o.plan<>'pro' OR (i.created_at>=? AND i.created_at<?)))
 < CASE WHEN o.plan='pro' THEN ? ELSE ? END)`;
const inviteQuotaArgs=(orgId,now)=>[orgId,...utcMonthWindow(now),PRO_MONTHLY_INVITE_LIMIT,PILOT_INVITE_LIMIT];
async function captureCandidateIdentity(e,invitation,name,now){
 if(invitation.candidate_identity||invitation.started_at)return true; // resume pre-migration active sessions
 if(!bounded(name,60))return false;
 await run(e,'UPDATE business_invites SET candidate_identity=? WHERE id=? AND token_hash=? AND expires_at>? AND candidate_identity IS NULL AND started_at IS NULL AND result_json IS NULL',name.trim(),invitation.id,invitation.token_hash,now);
 const current=await first(e,'SELECT candidate_identity FROM business_invites WHERE id=? AND token_hash=? AND expires_at>?',invitation.id,invitation.token_hash,now);
 return !!current?.candidate_identity;
}


async function settle(e,paymentId,payment){
 const p=payment||await dodo(e,'payments/'+encodeURIComponent(paymentId));if(p.payment_id!==paymentId)return false;
 const orderId=p.metadata?.exam_order_id;if(!idOK(orderId))return false;
 const row=await first(e,'SELECT * FROM exam_pack_orders WHERE id=? AND environment=?',orderId,mode(e));if(!row||row.pay_provider!=='dodo')return false;
 if(p.refund_status==='full'){if(row.payment_id!==paymentId&&!(p.checkout_session_id===row.checkout_id&&p.product_cart?.length===1&&p.product_cart[0].product_id===row.product_id))return false;await e.CERT_DB.batch([q(e,'INSERT OR IGNORE INTO exam_pack_refunds(payment_id,recorded_at) VALUES(?,?)',paymentId,Date.now()),q(e,"UPDATE exam_pack_orders SET status='revoked',payment_id=?,updated_at=? WHERE id=? AND environment=? AND status IN ('ordered','paid')",paymentId,Date.now(),row.id,mode(e))]);return true;}
 if(row.status==='paid'&&row.payment_id===paymentId)return true;
 if(row.status==='revoked')return true;
 if(!matchPackPayment(p,row))return false;
 await run(e,"UPDATE exam_pack_orders SET status='paid',payment_id=?,updated_at=? WHERE id=? AND status='ordered' AND NOT EXISTS(SELECT 1 FROM exam_pack_refunds WHERE payment_id=?)",paymentId,Date.now(),row.id,paymentId);return true;
}
export async function monetizationAPI(request,e){
 const url=new URL(request.url),path=url.pathname.slice('/api/growth/'.length);
 if(request.method==='GET'&&path.startsWith('verify/'))return verifyRecord(e.CERT_DB,path.slice(7));
 if(path==='config'&&request.method==='GET'){
  const country=buyerCountry(request,e),quote=examPackPrice(country),ready=packReady(e),automated=ready&&allowedBuyer(request,e),manual=ready&&!automated?examManual(request,e):null;
  return json({examPack:!!(automated||manual),examProvider:automated?provider(request,e):manual?'manual':null,manual:manual?.test?{amount:manual.amount,currency:manual.currency,test:true}:manual,examWhatsapp:ready?examPaymentWhatsapp(e):null,examService:ready,examLeads:!!e.CERT_DB,business:businessReady(e),businessCommerce:businessCommerceConfig(e,businessReady(e)),leadSiteKey:e.CERT_DB&&e.TURNSTILE_SECRET?e.TURNSTILE_SITE_KEY||null:null,mode:mode(e),price:quote.amount,currency:quote.currency,priceLabel:quote.label,countryKnown:mode(e)==='test'||!!request.cf?.country});
 }
 if(request.method!=='POST')return err('Method not allowed.',405);
 try{
  if(path==='exam/razorpay-webhook'){
   if(!razorReady(e)||!e.CERT_DB)return err('Webhook not configured.',503);
   const text=await raw(request);if(!await hmacValid(e.RAZORPAY_EXAM_WEBHOOK_SECRET,text,request.headers.get('X-Razorpay-Signature')))return err('Invalid signature.',401);
   const event=JSON.parse(text);if(['payment.captured','refund.processed'].includes(event.event)){const id=event.payload?.payment?.entity?.id||event.payload?.refund?.entity?.payment_id;if(!await settleRazor(e,id))return err('Payment not reconciled.',409);}return json({ok:true});
  }
  if(path==='exam/webhook'){
   if(!e.CERT_DB||!dodoMode(e)||dodoMode(e)!==e.CERTIFICATE_MODE||!e.DODO_PAYMENTS_API_KEY||!e.DODO_EXAM_WEBHOOK_KEY)return err('Webhook not configured.',503);
   const text=await raw(request);if(!await dodoSignature(e.DODO_EXAM_WEBHOOK_KEY,text,request.headers))return err('Invalid signature.',401);const event=JSON.parse(text);
   if(['payment.succeeded','refund.succeeded'].includes(event.type)){const id=event.data?.payment_id;if(!paymentOK(id))return err('Invalid payment.',400);const ok=await settle(e,id);if(!ok)return err('Payment not yet reconciled.',409);}
   return json({ok:true});
  }
  if(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return err('Invalid request origin.',403);
  if(path.startsWith('exam/')&&!packReady(e))return err('Exam Pro is not configured. Free exam practice is available.',503);
  if(path.startsWith('business/')&&!businessReady(e))return err('Business pilot is not available yet.',503);
  let input;try{input=await body(request)}catch{return err('Invalid request body.')}
  const now=Date.now();
  if(path==='leads'){
   if(!e.CERT_DB)return err('Early access submissions are not connected yet.',503);
   const email=String(input.email||'').trim().toLowerCase(),product=input.product;
   if(!['business','exam_pack','certificate'].includes(product)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return err('Enter a valid email.');
   for(const [k,max] of [['orgName',80],['contactName',80],['whatsapp',40],['message',500]])if(input[k]!=null&&(typeof input[k]!=='string'||input[k].length>max))return err('Invalid contact details.');
   if(product==='business'&&(!input.orgName?.trim()||!input.contactName?.trim()||!['IN','GLOBAL'].includes(input.region)))return err('Check your organization, contact name and region.');
   const bucket=await digest('lead|'+(request.headers.get('CF-Connecting-IP')||email)+'|'+Math.floor(now/3600000));
   const rate=await first(e,'INSERT INTO practice_login_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',bucket,now+3600000);
   if(rate.count>10)return err('Please try again later.',429);
   if(product==='business'){
    if(!e.TURNSTILE_SITE_KEY||!e.TURNSTILE_SECRET)return err('Security check is not configured.',503);
    if(!await verifyTurnstile(request,e,input.turnstileToken,'business_lead'))return err('Complete the security check and try again.',403);
    // A single conditional insert avoids races. Return the same receipt for repeat requests.
    await run(e,`INSERT INTO pro_leads(id,product,org_name,contact_name,email,whatsapp,message,created_at,region)
      SELECT ?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (
       SELECT 1 FROM pro_leads WHERE email=? AND product='business' AND created_at>?
      )`,randomHex(16),product,input.orgName.trim(),input.contactName.trim(),email,input.whatsapp||'',input.message||'',now,input.region,email,now-86400000);
    return json({ok:true});
   }
   await run(e,'INSERT INTO pro_leads(id,product,org_name,contact_name,email,whatsapp,message,created_at) VALUES(?,?,?,?,?,?,?,?)',randomHex(16),product,input.orgName||'',input.contactName||'',email,input.whatsapp||'',input.message||'',now);
   return json({ok:true});
  }
  if(path==='business/public/info'||path==='business/public/join'){
   if(!idOK(input.batchId))return err('Invalid batch link.',404);
   const b=await first(e,'SELECT b.*,o.name AS organization FROM business_batches b JOIN business_orgs o ON o.id=b.org_id WHERE b.id=? AND b.public_enabled=1',input.batchId);
   if(!b)return err('Batch link unavailable.',404);
   if(path.endsWith('/info'))return json({title:b.title,organization:b.organization,language:b.language,seconds:b.seconds});
   if(!bounded(input.name,60)||input.consent!==true)return err('Enter your student name or roll number and consent to sharing your score.');
   const id=randomHex(16),token=await newInviteToken(e,id),hash=await digest(token);
   const r=await run(e,`INSERT INTO business_invites(id,batch_id,label,token_hash,created_at,expires_at,candidate_identity) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM business_batches WHERE id=? AND public_enabled=1) AND ${inviteQuotaSQL}`,id,b.id,input.name.trim(),hash,now,now+7*86400000,input.name.trim(),b.id,...inviteQuotaArgs(b.org_id,now));
   return changed(r)?json({link:url.origin+'/invite/'+token}):err('Invitation limit reached or batch closed.',429);
  }
  if(path.startsWith('business/candidate/')){
   if(!tokenOK(input.token))return err('Invalid invitation.',404);
   const invitation=await first(e,'SELECT i.*,b.title,b.language,b.seconds,b.prompt,b.exam_preset,b.brand_name,b.brand_logo,o.name AS org_name FROM business_invites i JOIN business_batches b ON b.id=i.batch_id JOIN business_orgs o ON o.id=b.org_id WHERE i.token_hash=?',await digest(input.token));
   if(!invitation||invitation.expires_at<=now)return err('Invitation expired or unavailable.',404);
   if(invitation.exam_preset?.startsWith('dev:')&&!invitation.result_json)return err('This screening has been retired. Ask your organizer for a new invitation.',410);
   if(path==='business/candidate/info')return json({title:invitation.title,organization:invitation.org_name,language:invitation.language,seconds:invitation.seconds,completed:!!invitation.result_json,started:!!invitation.started_at,identityCaptured:!!invitation.candidate_identity});
   if(path==='business/candidate/prepare'){
    if(input.consent!==true||invitation.result_json)return err('Confirm consent and use an unused invitation.',409);
    if(!await captureCandidateIdentity(e,invitation,input.name,now))return err('Enter your student name or roll number before starting.');
    return json({prompt:invitation.prompt,language:invitation.language,seconds:invitation.seconds,deadline:invitation.deadline,serverNow:now});
   }
   if(path==='business/candidate/start'){
    if(input.consent!==true)return err('Confirm that your performance metrics will be shared with the inviting organization.');
    if(invitation.result_json)return err('This invitation has already been completed.',409);
    if(!await captureCandidateIdentity(e,invitation,input.name,now))return err('Enter your student name or roll number before starting.');
    if(!invitation.started_at){await run(e,'UPDATE business_invites SET started_at=?,deadline=? WHERE id=? AND token_hash=? AND expires_at>? AND started_at IS NULL AND result_json IS NULL',now,now+invitation.seconds*1000,invitation.id,invitation.token_hash,now);}
    const row=await first(e,'SELECT started_at,deadline,result_json FROM business_invites WHERE id=? AND token_hash=? AND expires_at>?',invitation.id,invitation.token_hash,now);if(!row||!row.started_at||row.result_json||row.deadline<=now)return err('Assessment expired. Ask the recruiter for a new invitation.',409);
    return json({prompt:invitation.prompt,language:invitation.language,seconds:invitation.seconds,deadline:row.deadline,serverNow:now});
   }
   if(path==='business/candidate/finish'){
    if(invitation.result_json)return json({result:JSON.parse(invitation.result_json),branding:invitation.brand_name?{name:invitation.brand_name,logo:invitation.brand_logo,candidate:invitation.candidate_identity||invitation.label}:null});
    if(!invitation.started_at||now>invitation.deadline+60000)return err('Start the assessment before submitting, and submit within one minute of expiry.',422);
    if(input.assisted===true)return err('Assisted attempt is not eligible. Request a new invitation.',422);
    const score=scoreAssessment(invitation.prompt,input.typed,invitation.seconds);if(!score)return err('Invalid typing attempt.',422);
    await run(e,'UPDATE business_invites SET result_json=?,completed_at=? WHERE id=? AND result_json IS NULL',JSON.stringify(score),now,invitation.id);
    return json({result:JSON.parse((await first(e,'SELECT result_json FROM business_invites WHERE id=?',invitation.id)).result_json),branding:invitation.brand_name?{name:invitation.brand_name,logo:invitation.brand_logo,candidate:invitation.candidate_identity||invitation.label}:null});
   }
   return err('Unknown candidate endpoint.',404);
  }
  const account=await practiceSession(request,e);if(!account||input.accountId!==account.id)return err('Sign in again to continue.',401);
  if(path.startsWith('exam/')){
   const row=await first(e,'SELECT * FROM exam_pack_orders WHERE account_id=? AND environment=?',account.id,mode(e));
   if(path==='exam/status'){
    const manualReview=row?.status==='ordered'&&row.pay_provider==='manual'?await first(e,"SELECT status FROM manual_payment_requests WHERE product='exam_pack' AND subject_id=? AND environment=?",row.id,mode(e)):null;
    const attempts=row?.status==='paid'?await all(e,"SELECT mock_id,started_at,status,result_json,id FROM exam_mock_attempts WHERE account_id=? AND environment=? AND status='finished' AND result_json IS NOT NULL ORDER BY started_at DESC LIMIT 100",account.id,mode(e)):[];
    return json({state:row?.status||'unpaid',provider:row?.pay_provider||null,currency:row?.pay_currency||null,manualPending:row?.status==='ordered'&&row.pay_provider==='manual'&&manualReview?.status!=='rejected',manualRejected:manualReview?.status==='rejected',checkoutUrl:row?.status==='ordered'?checkoutURL(row.checkout_url):null,attempts:attempts.map(a=>({...a,result:a.result_json?JSON.parse(a.result_json):null,result_json:undefined}))});
   }
   if(path==='exam/manual'){
    if(!examManual(request,e)||allowedBuyer(request,e)||input.terms!==true||input.purchaseAuthorized!==true||!validReference(input.reference))return err('Valid manual payment reference and terms required.');
    if(row)return err('An order already exists. Refresh status before paying again.',409);
    const id=randomHex(16);
    await e.CERT_DB.batch([q(e,"INSERT INTO exam_pack_orders(id,account_id,environment,product_id,status,created_at,updated_at,pay_currency,pay_amount,pay_provider) VALUES(?,?,?,?,?,?,?,?,?,?)",id,account.id,mode(e),'manual-exam-v1','ordered',now,now,'INR',9900,'manual'),q(e,"INSERT INTO manual_payment_requests(id,product,subject_id,email,environment,reference,currency,amount,created_at) VALUES(?,?,?,?,?,?,?,?,?)",randomHex(16),'exam_pack',id,account.email,mode(e),input.reference.trim(),'INR',9900,now)]);
    return json({state:'ordered'});
   }
   if(path==='exam/order'){
    if(!allowedBuyer(request,e)||input.terms!==true||input.purchaseAuthorized!==true)return err('Regional checkout is not configured or purchase terms have not been confirmed.');
    if(row?.status==='paid')return json({state:'paid'});
    const expectedCurrency=row?.status==='ordered'?row.pay_currency:examPackPrice(buyerCountry(request,e)).currency;if(input.expectedCurrency!==undefined&&input.expectedCurrency!==expectedCurrency)return err('The checkout currency differs from your selected preview. Switch regions and refresh before purchasing.',409);
    if(row?.status==='ordered'&&row.pay_provider==='manual')return json({state:'ordered'});
    if(row?.status==='ordered'&&row.pay_provider!==provider(request,e))return err('The original checkout provider is unavailable. Contact support before paying again.',409);
    if(row?.status==='ordered')return row.pay_provider==='razorpay'?json({state:'ordered',orderId:row.checkout_id,keyId:e.RAZORPAY_KEY_ID,amount:row.pay_amount,currency:row.pay_currency}):json({state:'ordered',checkoutUrl:checkoutURL(row.checkout_url)});
    if(row)return err('This purchase needs support or reconciliation. Contact support.',409);
    const id=randomHex(16),payProvider=provider(request,e),product=payProvider==='razorpay'?'razorpay-exam-v1':buyerProduct(request,e),quote=examPackPrice(buyerCountry(request,e));
    const insert=await run(e,'INSERT OR IGNORE INTO exam_pack_orders(id,account_id,environment,product_id,status,created_at,updated_at,pay_currency,pay_amount,pay_provider) VALUES(?,?,?,?,?,?,?,?,?,?)',id,account.id,mode(e),product,'ordering',now,now,quote.currency,quote.amount,payProvider);
    if(!changed(insert))return err('An order already exists. Refresh status.',409);
    if(payProvider==='razorpay'){const order=await razor(e,'orders',{method:'POST',body:JSON.stringify({amount:quote.amount,currency:quote.currency,receipt:id,notes:{exam_order_id:id}})});if(!/^order_[A-Za-z0-9]+$/.test(order.id||'')||order.amount!==quote.amount||order.currency!==quote.currency)return err('Checkout could not be confirmed. Contact support.',502);await run(e,"UPDATE exam_pack_orders SET status='ordered',checkout_id=?,updated_at=? WHERE id=? AND status='ordering'",order.id,now,id);return json({state:'ordered',orderId:order.id,keyId:e.RAZORPAY_KEY_ID,amount:quote.amount,currency:quote.currency});}
    const returnUrl=url.origin+'/exam-pro/?payment_return=1';
    const c=await dodo(e,'checkouts',{method:'POST',body:JSON.stringify({product_cart:[{product_id:product,quantity:1}],customer:{email:account.email,name:'TypingMint learner'},billing_address:{country:buyerCountry(request,e)},billing_currency:quote.currency,metadata:{exam_order_id:id},return_url:returnUrl,cancel_url:returnUrl,feature_flags:{allow_currency_selection:false,allow_discount_code:false,allow_customer_editing_email:false,allow_customer_editing_country:false}})});
    const link=checkoutURL(c.checkout_url);if(!link||!/^cks_[A-Za-z0-9_-]+$/.test(c.session_id||''))return err('Checkout could not be confirmed. Contact support.',502);
    await run(e,"UPDATE exam_pack_orders SET status='ordered',checkout_id=?,checkout_url=?,updated_at=? WHERE id=? AND status='ordering'",c.session_id,link,now,id);return json({state:'ordered',checkoutUrl:link});
   }
   if(path==='exam/reconcile'){
    if(!row||row.pay_provider==='manual'||!paymentOK(input.paymentId))return err('Invalid payment reference.');
    if(row.pay_provider==='razorpay'){if(input.orderId!==row.checkout_id||!await hmacValid(e.RAZORPAY_KEY_SECRET,row.checkout_id+'|'+input.paymentId,input.signature))return err('Invalid payment signature.',403);if(!await settleRazor(e,input.paymentId))return err('Payment not captured yet.',409);return json({ok:true});}const payment=await dodo(e,'payments/'+encodeURIComponent(input.paymentId));if(payment.metadata?.exam_order_id!==row.id||payment.checkout_session_id!==row.checkout_id)return err('Payment not found.',404);
    if(!await settle(e,input.paymentId,payment))return err('Payment is not yet verified.',409);return json({ok:true});
   }
   if(row?.status!=='paid')return err('Purchase the mock pack first.',403);
   if(path==='exam/start'){
    const mock=allMockCatalog.find(x=>x.id===input.mockId);if(!mock)return err('Unknown mock.');
    const id=randomHex(16),prompt=mockPrompt(mock.id);
    if(!prompt)return err('Mock is unavailable.',503);
    const active=await first(e,"SELECT * FROM exam_mock_attempts WHERE account_id=? AND environment=? AND status='started' AND deadline>? ORDER BY started_at DESC LIMIT 1",account.id,mode(e),now);
    if(active){if(active.mock_id!==mock.id)return err('Another mock is active. Finish it or wait until it expires.',409);return json({id:active.id,prompt:active.prompt,language:mock.language,seconds:mock.seconds,deadline:active.deadline,serverNow:now});}
    const daily=await first(e,'SELECT COUNT(*) AS n FROM exam_mock_attempts WHERE account_id=? AND environment=? AND started_at>?',account.id,mode(e),now-86400000);if(daily.n>=100)return err('Daily practice limit reached.',429);
    const result=await run(e,"INSERT INTO exam_mock_attempts(id,account_id,environment,mock_id,prompt,started_at,deadline) SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM exam_mock_attempts WHERE account_id=? AND environment=? AND status='started' AND deadline>?)",id,account.id,mode(e),mock.id,prompt,now,now+mock.seconds*1000,account.id,mode(e),now);
    if(!changed(result))return err('Another mock is active.',409);
    return json({id,prompt,language:mock.language,seconds:mock.seconds,deadline:now+mock.seconds*1000,serverNow:now});
   }
   if(path==='exam/finish'){
    if(!idOK(input.id))return err('Invalid attempt.');
    const a=await first(e,'SELECT * FROM exam_mock_attempts WHERE account_id=? AND environment=? AND id=?',account.id,mode(e),input.id);if(!a)return err('Attempt not found.',404);
    if(a.result_json)return json({result:JSON.parse(a.result_json)});
    if(now<a.deadline-1000||now>a.deadline+60000||input.assisted===true)return err('Finish the full timer manually. Assisted or expired attempts are not scored.',422);
    const mock=allMockCatalog.find(x=>x.id===a.mock_id),score=scoreAssessment(a.prompt,input.typed,mock.seconds);if(!score)return err('Invalid result.',422);
    await run(e,"UPDATE exam_mock_attempts SET status='finished',result_json=?,prompt='' WHERE id=? AND status='started'",JSON.stringify({...score,passed:mockPass(mock,score),completedAt:now,report:examReport(a.prompt,input.typed,mock.seconds)}),a.id);
    return json({result:JSON.parse((await first(e,'SELECT result_json FROM exam_mock_attempts WHERE id=?',a.id)).result_json)});
   }
   return err('Unknown exam endpoint.',404);
  }
  if(path.startsWith('business/')){
   let org=await owner(e,account.id);
   if(path==='business/plan')return json({plan:org?.plan??null});
   if(path==='business/create'){
    if(org)return err('An organization already exists.',409);
    if(!bounded(input.name,80)||!['institute','employer'].includes(input.kind)||input.terms!==true)return err('Enter an organization name and accept the pilot terms.');
    const id=randomHex(16);await run(e,'INSERT OR IGNORE INTO business_orgs(id,owner_id,name,kind,created_at,contact_email,contact_whatsapp) VALUES(?,?,?,?,?,?,?)',id,account.id,input.name.trim(),input.kind,now,account.email,typeof input.whatsapp==="string"?input.whatsapp.slice(0,40):null);return json({ok:true});
   }
   if(path==='business/dashboard'){
    if(!org)return json({organization:null,batches:[],invites:[]});
    const batches=await all(e,'SELECT id,title,language,seconds,min_wpm,min_accuracy,created_at,public_enabled,brand_name,brand_logo,exam_preset,certificate_title,signatory,exam_label FROM business_batches WHERE org_id=? ORDER BY created_at DESC',org.id);
    const invites=await all(e,'SELECT i.id,i.batch_id,i.label,i.candidate_identity,i.created_at,i.started_at,i.expires_at,i.result_json,i.completed_at,i.student_ref,r.id AS certificate_id,r.revoked_at FROM business_invites i LEFT JOIN institute_records r ON r.invite_id=i.id JOIN business_batches b ON b.id=i.batch_id WHERE b.org_id=? ORDER BY i.created_at DESC,i.id',org.id);
    return json({organization:{id:org.id,name:org.name,kind:org.kind,plan:org.plan},serverNow:now,batches,invites:invites.map(a=>({...a,result:a.result_json?JSON.parse(a.result_json):null,result_json:undefined}))});
   }
   if(!org)return err('Create your organization first.',403);
   if(path.startsWith('business/records/'))return await manageRecords(e.CERT_DB,org,path.split('/')[2],input,now,json,err);
   if(path==='business/batch'){
    if(!bounded(input.title,80)||!businessLanguages.includes(input.language)||![60,180,300,600,900].includes(input.seconds)||!within(input.minWpm,0,200)||!within(input.minAccuracy,0,100))return err('Invalid assessment settings.');
    if(input.preset&&!Object.hasOwn(profiles,input.preset)&&!Object.hasOwn(internationalProfiles,input.preset)&&input.preset!=='regional')return err('Invalid exam preset.');
    const id=randomHex(16),seed=crypto.getRandomValues(new Uint32Array(1))[0],preset=profiles[input.preset]||internationalProfiles[input.preset];if(preset&&(!preset.langs.includes(input.language)||preset.seconds!==input.seconds))return err('Choose the preset duration and supported language, or General typing.');const prompt=preset&&preset.langs.includes(input.language)&&preset.seconds===input.seconds?(input.preset==='us_postal'?dataPassage('US',seed%10,preset.length):profiles[input.preset]?examText(input.preset,input.language,seed%10):assessmentPrompt(input.language,input.seconds,seed)):assessmentPrompt(input.language,input.seconds,seed);if(!prompt)return err('Language unavailable.');
    const result=await run(e,"INSERT INTO business_batches(id,org_id,title,language,seconds,min_wpm,min_accuracy,prompt,created_at,exam_preset,public_enabled) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ((SELECT plan FROM business_orgs WHERE id=?)='pro' OR (SELECT COUNT(*) FROM business_batches WHERE org_id=?)<?)",id,org.id,input.title.trim(),input.language,input.seconds,input.minWpm,input.minAccuracy,prompt,now,input.preset||"general",+!!input.publicEnabled,org.id,org.id,PILOT_BATCH_LIMIT);
    if(!changed(result))return err(`Pilot limit: ${PILOT_BATCH_LIMIT} batches.`,429);return json({id,link:input.publicEnabled===true?url.origin+'/invite/'+id:null});
   }
   if(path==='business/settings'){
    if(!idOK(input.batchId)||typeof input.publicEnabled!=='boolean'||(input.brandName&&!bounded(input.brandName,80)))return err('Invalid batch settings.');
    const logo=input.brandLogo||null;if(logo){if(typeof logo!=='string'||logo.length>80000||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(logo))return err('Use a small PNG or JPEG logo.');const bytes=atob(logo.split(',')[1]);if(logo.startsWith('data:image/png')?!bytes.startsWith('\x89PNG\r\n\x1a\n'):!bytes.startsWith('\xff\xd8\xff'))return err('Invalid image file.');}
    const fields=[input.certificateTitle,input.signatory,input.examLabel];
    if(fields.some(v=>v!==undefined&&v!==''&&!bounded(v,60)))return err('Use up to 60 characters per certificate field.');
    const custom=fields.some(v=>v!==undefined);
    if(custom&&org.plan!=='pro')return err('Custom certificate fields require Institute Pro.',403);
    const r=await run(e,'UPDATE business_batches SET public_enabled=?,brand_name=?,brand_logo=?'+(custom?',certificate_title=?,signatory=?,exam_label=?':'')+' WHERE id=? AND org_id=?',+input.publicEnabled,input.brandName?.trim()||null,logo,...(custom?fields.map(v=>v?.trim()||null):[]),input.batchId,org.id);
    return changed(r)?json({ok:true}):err('Batch not found.',404);
   }
   if(path==='business/invite'){
    if(!idOK(input.batchId)||!bounded(input.label,60))return err('Use a candidate or student reference (not sensitive PII).');
    const batch=await first(e,'SELECT id FROM business_batches WHERE id=? AND org_id=?',input.batchId,org.id);if(!batch)return err('Assessment not found.',404);
    const id=randomHex(16),token=await newInviteToken(e,id),hash=await digest(token);
    const result=await run(e,`INSERT INTO business_invites(id,batch_id,label,token_hash,created_at,expires_at) SELECT ?,?,?,?,?,? WHERE ${inviteQuotaSQL}`,id,batch.id,input.label.trim(),hash,now,now+7*86400000,...inviteQuotaArgs(org.id,now));
    return changed(result)?json({id,token,link:url.origin+'/invite/'+token}):err(org.plan==='pro'?'Monthly invitation limit: 1,000 invitations (UTC).':`Pilot limit: ${PILOT_INVITE_LIMIT} invitations.`,429);
   }
   if(path==='business/invite-link'){
    if(!idOK(input.inviteId))return err('Invalid invitation.');
    const invite=await first(e,'SELECT i.id,i.token_hash FROM business_invites i JOIN business_batches b ON b.id=i.batch_id WHERE b.org_id=? AND i.id=? AND i.started_at IS NULL AND i.result_json IS NULL AND i.expires_at>?',org.id,input.inviteId,now);
    if(!invite)return err('Pending invitation unavailable. Refresh your dashboard.',404);
    const derived=await derivedInviteToken(e,invite.id);
    for(const token of [input.knownToken,derived]){
     if(tokenOK(token)&&await digest(token)===invite.token_hash)return json({token,link:url.origin+'/invite/'+token});
    }
    if(input.replace!==true)return json({replacementRequired:true});
    // Explicitly replace legacy hash-only links in place, never consume another slot.
    const token=derived||randomHex(32),hash=await digest(token);
    const result=await run(e,'UPDATE business_invites SET token_hash=? WHERE id=? AND token_hash=? AND started_at IS NULL AND result_json IS NULL AND expires_at>? AND batch_id IN (SELECT id FROM business_batches WHERE org_id=?)',hash,invite.id,invite.token_hash,now,org.id);
    return changed(result)?json({token,link:url.origin+'/invite/'+token}):err('Invitation changed. Refresh and retry.',409);
   }
   if(path==='business/revoke'){
    if(!idOK(input.inviteId))return err('Invalid invitation.');
    const result=await run(e,'UPDATE business_invites SET expires_at=0 WHERE id=? AND batch_id IN (SELECT id FROM business_batches WHERE org_id=?) AND result_json IS NULL',input.inviteId,org.id);
    return changed(result)?json({ok:true}):err('Invitation unavailable.',404);
   }
   if(path==='business/delete'){
    if(input.organizationId!==org.id||input.confirmName!==org.name)return err('Confirm the current organization name before deleting.',400);
    await e.CERT_DB.batch([q(e,'DELETE FROM business_invites WHERE batch_id IN (SELECT id FROM business_batches WHERE org_id=?)',org.id),q(e,'DELETE FROM business_batches WHERE org_id=?',org.id),q(e,'DELETE FROM business_orgs WHERE id=?',org.id)]);return json({ok:true});
   }
  }
  return err('Unknown endpoint.',404);
 }catch{return err('Service temporarily unavailable. Please try again or contact support.',503);}
}
