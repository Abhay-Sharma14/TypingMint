// Business is a separate subscription product. Never reuse exam/certificate payment links.
import {institutePrice} from './pricing.mjs';

const razorpayHosts=new Set(['rzp.io','razorpay.com','pay.razorpay.com','pages.razorpay.com','rzp.link']);
const dodoHosts=new Set(['checkout.dodopayments.com','pay.dodopayments.com']);
const indiaHosts=new Set([...razorpayHosts,...dodoHosts]);
const globalHosts=new Set(['buy.stripe.com','checkout.stripe.com',...dodoHosts]);
function secureLink(value,hosts){
 try{
  const url=new URL(value);
  return url.protocol==='https:'&&hosts.has(url.hostname)&&!url.username&&!url.password&&!url.port&&url.pathname!=='/'?url.href:null;
 }catch{return null;}
}
export function businessCommerceConfig(env,checkoutEnabled=true){
 const live=checkoutEnabled&&env.CERTIFICATE_MODE==='live';
 const number=String(env.BUSINESS_WHATSAPP_NUMBER||'').trim().replace(/^\+/,'');
 return {
  checkoutIN:live?secureLink(env.BUSINESS_CHECKOUT_IN_URL,indiaHosts):null,
  checkoutGlobal:live?secureLink(env.BUSINESS_CHECKOUT_GLOBAL_URL,globalHosts):null,
  whatsapp:/^[1-9][0-9]{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent('Hi, I am interested in TypingMint Institute Pro.'):null
 };
}
export function businessUpgrade(country,commerce={}){
 const {region,label}=institutePrice(country);
 const checkout=region==='IN'?secureLink(commerce?.checkoutIN,indiaHosts):secureLink(commerce?.checkoutGlobal,globalHosts);
 const candidateWhatsApp=secureLink(commerce?.whatsapp,new Set(['wa.me']));
 const whatsapp=candidateWhatsApp&&/^\/[1-9][0-9]{7,14}\/?$/.test(new URL(candidateWhatsApp).pathname)?candidateWhatsApp:null;
 return {label,region,checkout,whatsapp,cta:checkout?'Upgrade — Pay '+label+(region==='IN'&&razorpayHosts.has(new URL(checkout).hostname)?' (UPI/Razorpay)':''):'Upgrade — '+label};
}
