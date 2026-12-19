// Prices are base product prices in minor currency units; checkout may include tax.
export const PRICES=Object.freeze({IN:{amount:9900,currency:'INR',label:'₹99 INR'},GLOBAL:{amount:499,currency:'USD',label:'$4.99 USD'},UK:{amount:399,currency:'GBP',label:'£3.99 GBP'},EU:{amount:499,currency:'EUR',label:'€4.99 EUR'},EMERGING:{amount:199,currency:'USD',label:'$1.99 USD'}});
const eu=new Set('AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES BG'.split(' '));
const emerging=new Set('BD NP LK PH ID BR NG PK VN KE GH TZ UG EG MA TH MY CO PE MX KH'.split(' '));
export function regionFor(country){const c=String(country||'').toUpperCase();return c==='IN'?'IN':c==='GB'?'UK':eu.has(c)?'EU':emerging.has(c)?'EMERGING':'GLOBAL'}
export function priceFor(country){const region=regionFor(country);return {region,...PRICES[region]}}
export function requestPrice(request){return priceFor(request.cf?.country||request.headers.get('CF-IPCountry')||'')}
export const PURCHASE_POLICY='The 10-minute typing assessment is free. Review your WPM, accuracy and earned tier (Standard, Silver, Gold or Platinum) before paying. Certificate purchases are final after successful digital delivery, except verified duplicate charges, unresolved technical delivery failures, or remedies required by applicable law. Payment-provider terms and mandatory consumer rights apply.';

// Exam Pro has its own product: India and international pricing are configured independently; checkout requires provider credentials.
export function examPackPrice(country){return String(country||'').toUpperCase()==='IN'?{amount:9900,currency:'INR',label:'₹99'}:{amount:499,currency:'USD',label:'$4.99'};}

export function institutePrice(country){
 return regionFor(country)==='IN'
  ? {region:'IN',label:'₹999/month'}
  : {region:'GLOBAL',label:'$19/month'};
}

// The certificate landing page groups all non-India selections under Global.
export function certificateDisplayPrice(country){
 const {amount,currency}=PRICES[regionFor(country)==='IN'?'IN':'GLOBAL'];
 return new Intl.NumberFormat('en-US',{style:'currency',currency}).format(amount/100);
}
