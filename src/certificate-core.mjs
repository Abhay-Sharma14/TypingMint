import {topics} from './dev-catalog.mjs';
import {dodoMode,dodoReady} from './dodo-certificate.mjs';
import {words} from './data.mjs';
import {certificateLevel} from './certificate-levels.mjs';
export const PRICE=9900, CURRENCY='INR', DURATION=600, GRACE=45;
export function paymentEnvironment(env){const mode=env.CERTIFICATE_MODE;if(!['test','live'].includes(mode))return null;if(env.RAZORPAY_KEY_ID&&!env.RAZORPAY_KEY_ID.startsWith('rzp_'+mode+'_'))return null;if(env.DODO_PAYMENTS_ENVIRONMENT&&dodoMode(env)!==mode)return null;return mode}
export function assessmentReady(env){return Boolean(env.CERT_DB&&env.CERTIFICATES_ENABLED==='true'&&paymentEnvironment(env)&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET)}
export function certificateAccountReady(env){return assessmentReady(env)&&!!(env.RESEND_API_KEY&&env.CERT_FROM_EMAIL)}
export function certificatesReady(env){return Boolean(assessmentReady(env)&&(env.DODO_PAYMENTS_ENVIRONMENT?dodoReady(env)&&dodoMode(env)===paymentEnvironment(env):env.RAZORPAY_KEY_ID?.startsWith('rzp_'+paymentEnvironment(env)+'_')&&env.RAZORPAY_KEY_SECRET&&env.RAZORPAY_WEBHOOK_SECRET))}
export function randomHex(bytes=24){return [...crypto.getRandomValues(new Uint8Array(bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')}
const enc=new TextEncoder();
export async function digest(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function hmacValid(secret,text,signature){if(typeof signature!=='string'||!/^[a-fA-F0-9]{64}$/.test(signature))return false;const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);return crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),enc.encode(text))}
export function developerPrompt(){
 const pool=Object.values(topics).flat(2).map(code=>code.replace(/\s+/g,' '));
 return Array.from(crypto.getRandomValues(new Uint16Array(400)),n=>pool[n%pool.length]).join(' ');
}
export function makePrompt(){const pool=words.map(x=>x.toLowerCase()).filter(x=>/^[a-z]+$/.test(x));return Array.from(crypto.getRandomValues(new Uint16Array(3200)),n=>pool[n%pool.length]).join(' ')}
export function calculateAssessment(prompt,typed,started,now){if(now<started+DURATION*1000||now>started+(DURATION+GRACE)*1000)return null;if(typeof typed!=='string'||! /^[\x20-\x7E]{50,14000}$/.test(typed)||typed.length>prompt.length)return null;let correct=0;for(let i=0;i<typed.length;i++)if(typed[i]===prompt[i])correct++;const wpm=Math.round(correct/5/(DURATION/60));if(correct<50||wpm>250)return null;return {wpm,accuracy:Math.round(correct/typed.length*100),correct,typed:typed.length}}
export function validName(s){return typeof s==='string'&&s.trim().length>=2&&s.trim().length<=80&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(s)}
export function validEmail(s){return typeof s==='string'&&s.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s)}
export function paymentMatches(p,order){return p&&typeof p.id==='string'&&/^pay_[A-Za-z0-9]+$/.test(p.id)&&p.order_id===order&&p.amount===PRICE&&p.currency===CURRENCY&&p.status==='captured'&&p.captured===true&&Number(p.amount_refunded||0)===0}
export function publicCertificate(row){return {id:row.certificate_id,name:row.recipient,wpm:row.wpm,accuracy:row.accuracy,level:certificateLevel(row.wpm,row.accuracy),duration:DURATION,language:row.typing_track==='developer'?'Developer code':'English',issuedAt:new Date(row.issued_at).toISOString(),status:row.status,environment:row.environment,assessment:'Unproctored online assessment'}}
