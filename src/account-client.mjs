import {historyEntry as localEntry} from './engine.mjs';
import {cleanPractice,cleanLesson} from './practice-account-core.mjs';
const marker='typingmint.practice.signed-in',pendingKey='typingmint.practice.pending.';
let account=null,queue=[],completed=[],sending=null,cloudLessons=[];
const get=(store,key)=>{try{return store.getItem(key)}catch{return null}};
const put=(store,key,value)=>{try{if(value===null)store.removeItem(key);else store.setItem(key,value)}catch{}};
export async function accountAPI(path,data={},options={}){
 const response=await fetch('/api/account/'+path,{method:path==='config'?'GET':'POST',credentials:'same-origin',cache:'no-store',...(path==='config'?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),...options});
 let result;try{result=await response.json()}catch{throw Error('Practice accounts are unavailable. Guest practice is still free.')}
 if(path==='request'&&response.status===429){
  const seconds=Number(response.headers.get('Retry-After'));
  if(seconds>0&&seconds<=86400){
   const when=new Date(Date.now()+seconds*1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
   throw Error(result.error+' Request another link after '+when+'.');
  }
 }
 if(!response.ok)throw Error(result.error||'Account request failed.');return result;
}
function nav(){for(const id of ['practice-account-nav','practice-account-mobile']){const link=document.getElementById(id);if(link)link.textContent='My Practice';}}
export function activeAccount(){return account;}
function persist(){if(!account)return;put(sessionStorage,pendingKey+account.id,JSON.stringify({history:queue,lessons:completed}));}
function scope(value){
 if(account&&account.id===value?.id)return;
 account=value||null;queue=[];completed=[];cloudLessons=[];
 if(account){put(localStorage,marker,'1');try{const pending=JSON.parse(get(sessionStorage,pendingKey+account.id)||'{}');queue=(pending.history||[]).map(cleanPractice).filter(Boolean).slice(-100);completed=(pending.lessons||[]).map(cleanLesson).filter(Boolean).slice(0,12)}catch{}}
 else put(localStorage,marker,null);
 nav();
}
export async function checkPilotSession(){
 const data=await accountAPI('session',{}, {signal:AbortSignal.timeout(8000)});
 scope(data.account);
 return account;
}
export async function initAccount(force=false){
 if(!force&&!get(localStorage,marker))return null;
 try{const data=await accountAPI('session',{}, {signal:AbortSignal.timeout(2500)});scope(data.account);if(account)void flushProgress();return account;}catch{return null;}
}
export function businessCallback({search,hash,pathname}){
 const params=new URLSearchParams(search);
 if(!['/auth/business','/auth/business/'].includes(pathname)&&params.get('purpose')!=='business')return null;
 const token=hash.startsWith('#login=')?hash.slice(7):params.get('token_hash')??params.get('code');
 return token===null?null:{token,manual:params.get('manual')==='1'};
}
export async function redeemAccount(token,signal){const reply=await accountAPI('redeem',{token},{signal});scope(reply.account);return account;}
export async function signOut(remove=false){if(!account)return;const id=account.id;await accountAPI(remove?'delete':'logout',{accountId:id});put(sessionStorage,pendingKey+id,null);scope(null);}
function notify(message){const el=document.getElementById('account-sync-status');if(el)el.textContent=message;else{const navLink=document.getElementById('practice-account-nav');if(navLink)navLink.title=message;}}
export function flushProgress(){
 if(!account||(!queue.length&&!completed.length))return Promise.resolve(true);
 if(sending)return sending;
 const id=account.id,records=queue.slice(0,40),ids=completed.slice();
 sending=(async()=>{try{await accountAPI('save',{accountId:id,history:records,lessons:ids},{keepalive:true});if(account?.id===id){queue.splice(0,records.length);completed=completed.filter(x=>!ids.includes(x));persist();notify('Practice synced to your account.');}return true;}catch{if(account?.id===id)notify('Cloud sync pending. Retry from My progress.');return false;}finally{sending=null;}})();
 return sending.then(ok=>ok&&account?.id===id&&(queue.length||completed.length)?flushProgress():ok);
}
export function historyEntry(mode,seconds,metrics,now=new Date()){
 const entry=localEntry(mode,seconds,metrics,now),clean=cleanPractice(entry);
 if(account&&clean){queue.push(clean);queue=queue.slice(-100);persist();void flushProgress();}
 return entry;
}
export function accountLessons(){return account?cloudLessons.slice():[];}
export async function loadAccountLessons(){if(account){try{const data=await fetchProgress();cloudLessons=Array.isArray(data.lessons)?data.lessons.filter(cleanLesson):[];}catch{}}}
export function recordAccountLesson(id){if(account&&cleanLesson(id)&&!completed.includes(id)){if(!cloudLessons.includes(id))cloudLessons.push(id);completed.push(id);persist();void flushProgress();}}
export async function importLocalProgress(){
 if(!account)return false;const id=account.id;
 let records=[],ids=[];try{records=JSON.parse(get(localStorage,'typingmint.history.v1')||'[]').map(cleanPractice).filter(Boolean).slice(0,100);ids=Object.keys(JSON.parse(get(localStorage,'typingmint.lessons.v1')||'{}')).map(cleanLesson).filter(Boolean).slice(0,12);}catch{}
 for(let i=records.length;i>0;i-=40)await accountAPI('save',{accountId:id,history:records.slice(Math.max(0,i-40),i),lessons:[]});
 await accountAPI('save',{accountId:id,history:[],lessons:ids});return true;
}
export async function fetchProgress(){if(!account)throw Error('Sign in to view progress.');return accountAPI('progress',{accountId:account.id});}
