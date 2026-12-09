// Optional first-party consent gate for GA4; no Google requests before opt-in.
export const MEASUREMENT_ID='G-H25X1KF31P';
const KEY='typingmint.analytics-consent.v1';
const modes=new Set(['words','english','hindi','java','javascript','python','sql','lessons','weak','custom','game','exam','daily','quest','global']);
export function isProduction(location){return location.protocol==='https:'&&location.hostname==='typingmint.com';}
export function completionParams(mode,seconds,metrics){
 if(!modes.has(mode))return null;
 const result={practice_mode:mode};
 for(const [key,value,max] of [['duration_seconds',seconds,3600],['wpm',metrics?.wpm,2000],['accuracy',metrics?.accuracy,100]])if(Number.isFinite(value)&&value>=0)result[key]=Math.min(max,Math.round(value));
 return result;
}
let active=false,chosen=null;
function read(){try{return localStorage.getItem(KEY)}catch{return null}}
function store(value){try{localStorage.setItem(KEY,value)}catch{}}
function gtag(){window.dataLayer.push(arguments)}
function start(){
 if(active||!isProduction(location)||chosen!=='granted')return;
 active=true;window['ga-disable-'+MEASUREMENT_ID]=false;window.dataLayer=window.dataLayer||[];window.gtag=gtag;
 gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 gtag('js',new Date());
 let referrer='';try{if(document.referrer)referrer=new URL(document.referrer).origin;}catch{}
 gtag('config',MEASUREMENT_ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:referrer});
 gtag('event','page_view',{page_location:location.origin+location.pathname,page_referrer:referrer});
 const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+MEASUREMENT_ID;document.head.append(script);
}
function removeCookies(){
 for(const entry of document.cookie.split(';')){const name=entry.split('=')[0].trim();if(name==='_ga'||name.startsWith('_ga_')){document.cookie=name+'=; Max-Age=0; path=/';document.cookie=name+'=; Max-Age=0; path=/; domain=typingmint.com';}}
}
export function initAnalytics(){
 if(!isProduction(location))return;
 const banner=document.getElementById('analytics-choice'),settings=document.getElementById('analytics-settings'),status=document.getElementById('analytics-status');
 if(!banner||!settings)return;
 chosen=read();settings.hidden=false;
 function render(){status.textContent=chosen==='granted'?'Analytics enabled':chosen==='denied'?'Analytics disabled':'Analytics optional';}
 function choose(value){const wasActive=active;chosen=value;store(value);banner.hidden=true;render();if(value==='granted')start();else{window['ga-disable-'+MEASUREMENT_ID]=true;if(wasActive){gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}active=false;removeCookies();if(wasActive)location.reload();}}
 document.getElementById('analytics-accept').onclick=()=>choose('granted');
 document.getElementById('analytics-reject').onclick=()=>choose('denied');
 settings.onclick=()=>{banner.hidden=!banner.hidden;if(!banner.hidden){banner.scrollIntoView({block:'nearest'});document.getElementById('analytics-reject').focus({preventScroll:true});}};
 render();if(chosen==='granted')start();else if(chosen!=='denied')banner.hidden=false;
}
export function trackCompletion(mode,seconds,metrics){
 if(!active||chosen!=='granted'||!isProduction(location))return;
 const params=completionParams(mode,seconds,metrics);if(params)gtag('event','practice_completed',params);
}
