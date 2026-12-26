import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {artwork,sheetStyles} from '../src/institute-design.mjs';
import qrcode from '../src/qrcode-vendor.mjs';
export async function buildInstitutePreview(out){
 const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const moduleText=(await read('src/institute-design.mjs')).replaceAll('export ','');
 const r={issuer:'Lotus Computer Academy',recipient:'Riya Singh · Roll 024',id:'TM-LCA-2026-0248',batch_title:'English A · December 2026',exam_label:'SSC CHSL',certificate_title:'Typing Practice Certificate',signatory:'Meera Kapoor',issued_at:Date.UTC(2026,11,27),language:'en',seconds:600,wpm:52,accuracy:98};
 const origin='https://typingmint.com';
 const code=qrcode(0,'M');code.addData(origin+'/api/growth/verify/'+r.id);code.make();
 const qr=code.createDataURL(7,28);
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Institute certificate preview · TypingMint</title>
 <style>${sheetStyles}
 *{box-sizing:border-box}body{margin:0;background:#edf4f1;color:#163d34;font:15px/1.5 system-ui,sans-serif}
 header{background:white;border-bottom:1px solid #dbe4dc;padding:14px 5%;display:flex;align-items:center;gap:15px}
 header b{font-size:23px;letter-spacing:-1px}header span{color:#078460}header small{font-weight:700;font-size:11px;letter-spacing:1.4px;background:#e0f6ea;padding:5px 11px;border-radius:20px}
 .demoOnly,#sheets{max-width:1080px;width:93%;margin:20px auto}
 .tools,.switch{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 .switch{margin-right:auto;background:#dce9e4;padding:4px;border-radius:14px}
 button,input{font:inherit;border-radius:10px;padding:10px 14px;border:1px solid #cbdcd6;background:white;color:#124c3c}
 button{cursor:pointer;font-weight:650}button[aria-pressed=false]{background:transparent;border-color:transparent}
 #pdf{background:#007958;color:white;border-color:#007958}button:disabled{opacity:.5}
 details{background:white;padding:12px 18px;margin-top:14px;border-radius:12px}summary{cursor:pointer;font-weight:650}
 .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:12px;margin:12px 0}
 label{font-size:13px;font-weight:600}input{display:block;width:100%;margin-top:5px;font-weight:400}
 #sheets{box-shadow:0 14px 40px #113d3217;margin-bottom:42px}
 #notice{font-size:13px;color:#48675c} @media(max-width:640px){button{font-size:13px;padding:9px}.switch{width:100%}.switch button{flex:1}}
 </style></head><body><header><b>Typing<span>Mint</span></b><small>DESIGN PREVIEW</small></header>
 <section class="demoOnly"><div class="tools"><div class="switch" role="group" aria-label="Certificate style"><button id="standard" aria-pressed="false">Standard</button><button id="brand" aria-pressed="true">Institute Branded</button></div><button id="pdf">Download PDF ↓</button><button id="print">Print</button></div>
 <details id="custom"><summary>Customize institute branding</summary><div class="fields">
 <label>Institute name<input id="issuer" maxlength="80" value="Lotus Computer Academy"></label>
 <label>Certificate title<input id="certificate_title" maxlength="60" value="Typing Practice Certificate"></label>
 <label>Signatory name<input id="signatory" maxlength="60" value="Meera Kapoor"></label>
 <label>Batch name<input id="batch_title" maxlength="80" value="English A · December 2026"></label>
 <label>Exam label<input id="exam_label" maxlength="60" value="SSC CHSL"></label>
 <label>Logo · PNG/JPEG up to 55 KB<input id="logo" type="file" accept="image/png,image/jpeg"></label></div>
 <button id="reset">Reset example</button></details>
 <p id="notice" role="status">Sample only. Edits stay on this page. Save real branding in Batch settings. The example QR does not represent an issued record.</p></section>
 <main id="sheets">${artwork(r,qr,origin)}</main>
 <script>
 ${moduleText}
 const byId=id=>document.getElementById(id),example=${JSON.stringify(r)},record={...example},qr=${JSON.stringify(qr)},originURL=${JSON.stringify(origin)};
 let standard=false,svg='';
 function render(){
  svg=artwork(record,qr,originURL,standard);
  byId('sheets').innerHTML=svg;
  byId('standard').setAttribute('aria-pressed',String(standard));
  byId('brand').setAttribute('aria-pressed',String(!standard));
  byId('custom').hidden=standard;
 }
 for(const input of document.querySelectorAll('input:not([type=file])'))input.oninput=()=>{record[input.id]=input.value.trim();render()};
 byId('standard').onclick=()=>{standard=true;render()};
 byId('brand').onclick=()=>{standard=false;render()};
 const hint=byId('notice').textContent;
 byId('logo').onchange=async event=>{
  const file=event.target.files[0];byId('notice').textContent=hint;
  if(!file){record.logo=null;render();return;}
  try{
   if(file.size>55000||!['image/png','image/jpeg'].includes(file.type))throw Error();
   const data=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file)});
   const img=new Image();img.src=data;await img.decode();record.logo=data;render();
  }catch{byId('notice').textContent='Choose a PNG or JPEG logo up to 55 KB.';}
 };
 byId('reset').onclick=()=>{for(const input of document.querySelectorAll('input'))input.value=example[input.id]||'';Object.assign(record,example,{logo:null});byId('notice').textContent=hint;render()};
 byId('pdf').onclick=async()=>{byId('pdf').disabled=true;try{await downloadSheets([svg],'TypingMint-'+record.id)}catch{byId('notice').textContent='Download failed. Use Print to save a PDF.'}finally{byId('pdf').disabled=false}};
 byId('print').onclick=()=>window.print();render();
 </script></body></html>`;
 const folder=new URL('institute-certificate-preview/',out);
 await mkdir(folder,{recursive:true});await writeFile(new URL('index.html',folder),html);
}
