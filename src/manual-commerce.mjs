export function manualInstructions(env,country='IN'){
 if(country!=='IN'||!['live','test'].includes(env.CERTIFICATE_MODE)||env.MANUAL_PAYMENTS_ENABLED!=='true')return null;
 const upi=typeof env.MANUAL_UPI_ID==='string'&&/^[A-Za-z0-9._-]{2,128}@[A-Za-z0-9.-]{2,64}$/.test(env.MANUAL_UPI_ID)?env.MANUAL_UPI_ID:null;
 let link=null;try{const u=new URL(env.MANUAL_PAYMENT_LINK);if(u.protocol==='https:'&&['rzp.io','razorpay.com','pay.razorpay.com','pages.razorpay.com','rzp.link'].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&u.pathname!=='/')link=u.href;}catch{}
 if(!upi&&!link)return null;
 return {upi,link,amount:9900,currency:'INR',test:env.CERTIFICATE_MODE==='test'};
}
export const validReference=v=>typeof v==='string'&&/^[A-Za-z0-9-]{6,64}$/.test(v.trim());

// Separate, verified merchant contact for Exam Pro payment confirmations.
export function examPaymentWhatsapp(env){
 const number=String(env.EXAM_WHATSAPP_NUMBER||'').trim().replace(/^\+/,'');
 return env.CERTIFICATE_MODE==='live'&&/^[1-9][0-9]{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent('Hi, I submitted an Exam Pro payment reference and would like confirmation.'):null;
}
