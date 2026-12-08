// Keep native paste/drop usable, but separate assisted practice from measured results.
export const ASSISTED_NOTICE='Pasted or dropped text detected. This attempt is assisted practice and will not count toward saved results, achievements or analytics.';
export function observeAssistedInput(input,onChange=()=>{}){
 let assisted=false;
 function mark(){if(!assisted){assisted=true;onChange(true);}}
 input.addEventListener('paste',mark);
 input.addEventListener('drop',mark);
 input.addEventListener('beforeinput',e=>{if(['insertFromPaste','insertFromPasteAsQuotation','insertFromDrop'].includes(e.inputType))mark();});
 input.addEventListener('input',e=>{if(['insertFromPaste','insertFromPasteAsQuotation','insertFromDrop'].includes(e.inputType))mark();});
 return {get assisted(){return assisted;},reset(){assisted=false;onChange(false);}};
}
export function practiceInput(input){
 const notice=document.createElement('p');notice.className='hint assisted-notice';notice.setAttribute('role','status');notice.hidden=true;notice.textContent=ASSISTED_NOTICE;input.insertAdjacentElement('afterend',notice);
 return observeAssistedInput(input,value=>{notice.hidden=!value;});
}
