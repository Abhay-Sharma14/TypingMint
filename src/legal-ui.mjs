import {priceFor,certificateDisplayPrice} from './pricing.mjs';
export function initLegal(){
 const render=country=>{const p=priceFor(country);
  for(const el of document.querySelectorAll('[data-certificate-price]'))el.textContent=certificateDisplayPrice(country);
  for(const el of document.querySelectorAll('[data-regional-checkout-note]'))el.hidden=p.region==='IN';for(const el of document.querySelectorAll('[data-regional-price]'))el.textContent=p.label;for(const el of document.querySelectorAll('[data-price-region]')){const active=el.dataset.priceRegion.split(' ').includes(p.region);el.classList.toggle('your-region',active);const badge=el.querySelector('.region-price-badge');if(badge)badge.hidden=!active}};
 let country=document.getElementById('site-country')?.dataset.country;try{country=country||localStorage.getItem('typingmint.region.v1')}catch{}try{country=country||new Intl.Locale(navigator.language).region}catch{}render(country);
 document.addEventListener('typingmint:regionchange',e=>render(e.detail.country));
 const search=document.getElementById('faq-search');if(search)search.addEventListener('input',()=>{const q=search.value.trim().toLowerCase();let count=0;for(const el of document.querySelectorAll('[data-faq]')){el.hidden=!el.textContent.toLowerCase().includes(q);if(!el.hidden)count++}document.getElementById('faq-empty').hidden=count>0});
 const copy=document.getElementById('support-copy');if(copy)copy.onclick=async()=>{const status=document.getElementById('support-copy-status');try{await navigator.clipboard.writeText('support@typingmint.com');status.textContent='Email copied ✓'}catch{status.textContent='Copy support@typingmint.com manually.'}};
}
