let loading;
export async function mountTurnstile(container,sitekey,action,onToken,onError){
 if(!globalThis.turnstile){
  loading??=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async=true;
   script.onload=resolve;
   script.onerror=reject;
   document.head.append(script);
  });
  await loading;
 }
 return globalThis.turnstile.render(container,{
  sitekey,action,size:container.clientWidth<300?'compact':'normal',
  'response-field':false,callback:onToken,
  'expired-callback':()=>onToken(''),
  'error-callback':()=>{onToken('');onError('Security check could not load. Refresh and try again.');}
 });
}
