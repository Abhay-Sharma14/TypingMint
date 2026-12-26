// Shared A4 artwork for preview, print and local PDF generation.
const xml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const sheetStyles=`
.tm-art{width:100%;height:auto;display:block;background:white}
@page{size:A4 landscape;margin:0}
@media print{
 html,body{padding:0!important;margin:0!important;background:white!important}
 body>*:not(#sheets),.demoOnly,.sample-label,header,button{display:none!important}
 #sheets{display:block!important;width:297mm!important;margin:0!important;padding:0!important;max-width:none!important;box-shadow:none!important}
 .tm-art{width:297mm;height:209.9mm;break-inside:avoid;break-after:page;print-color-adjust:exact}
 .tm-art:last-child{break-after:auto}
}`;
export function artwork(r,qr,origin,standard=false){
 const lang=new Intl.DisplayNames(['en'],{type:'language'});
 let language;try{language=lang.of(r.language)||r.language}catch{language=r.language}
 const issuer=standard?'TypingMint':r.issuer;
 const date=new Date(r.issued_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
 const title=standard?'Typing Practice Certificate':r.certificate_title||'Typing Performance Certificate';
 const duration=r.seconds/60+' min';
 const label=standard?'':r.exam_label;
 const url=origin+'/api/growth/verify/'+r.id;
 const green='#103f38',gold='#996c29',gray='#49645f';
 const text=(x,y,value,size,max=1230,color=green,weight=400,face='Arial, sans-serif',spacing=0)=>{
  const approx=Array.from(String(value)).reduce((n,c)=>n+(/[MW@]/.test(c)?1:c.charCodeAt(0)>255?1:/[A-Z]/.test(c)?.75:.57),0);
  const px=Math.min(size,max/Math.max(1,approx));
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="${face}" font-size="${px}" font-weight="${weight}" fill="${color}" letter-spacing="${spacing}">${xml(value)}</text>`;
 };
 const logo=!standard&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(r.logo||'')?r.logo:null;
 const mark=logo?`<image x="622" y="68" width="156" height="85" xlink:href="${logo}" preserveAspectRatio="xMidYMid meet"/>`:`<circle cx="700" cy="111" r="42" fill="${green}"/><path fill="#efcf90" d="M700 137Q676 109 700 81Q724 109 700 137M694 135Q667 133 667 102Q688 107 694 135M706 135Q733 133 733 102Q712 107 706 135"/>`;
 const meta='Issued: '+date+' · Batch: '+(r.batch_title||'General')+' · '+duration+' · '+language+(label?' / '+label:'');
 const metric=(x,n,name)=>text(x,553,n,45,275,green,700)+text(x,592,name,17,260,gray,700,undefined,2);
 const serif='Georgia, Times New Roman, serif';
 return `<svg class="tm-art" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1400 990" width="2800" height="1980" role="img" aria-label="${xml(title)}">
 <rect width="1400" height="990" fill="#fffef9"/><rect x="23" y="23" width="1354" height="944" fill="none" stroke="${green}" stroke-width="5"/><rect x="39" y="39" width="1322" height="912" fill="none" stroke="#b9914e" stroke-width="2"/>
 ${[0,1,2,3].map(i=>`<g transform="translate(${i%2?1400:0} ${i>1?990:0}) scale(${i%2?-1:1} ${i>1?-1:1})"><path d="M39 146V39H146L95 54H54V95Z" fill="${green}"/><path d="M62 62H96L62 96Z" fill="#c39b57"/></g>`).join('')}
 ${mark}${text(700,195,issuer,30,1100,green,700)}
 ${text(700,285,title,67,1200,green,400,serif)}
 ${text(700,344,'PRESENTED TO',17,500,gold,700,undefined,4)}
 ${text(700,417,r.recipient,56,1150,'#08735c',400,serif)}
 ${text(700,462,meta,23,1220,gray)}
 <path d="M168 493H1232M168 620H1232M523 515V598M877 515V598" fill="none" stroke="#cfbc93" stroke-width="2"/>
 ${metric(345,r.wpm,'NET WPM')}${metric(700,r.accuracy+'%','ACCURACY')}${metric(1055,duration,'DURATION')}
 <a xlink:href="${xml(url)}"><image x="132" y="655" width="158" height="158" xlink:href="${qr}"/>
 ${text(493,691,'CERTIFICATE ID',16,350,gold,700,undefined,2)}
 ${text(493,728,r.id,23,400,green,700)}
 ${text(493,769,origin.replace(/^https?:\/\//,'')+'/api/growth/verify/',17,390,gray)}
 ${text(493,790,r.id,17,390,gray)}</a>
 ${standard?text(1035,742,'Assessed via TypingMint',25,460,green,400,serif):`<path d="M806 733H1264" stroke="${green}"/>${text(1035,768,r.signatory||'',22,450,green,700)}${text(1035,801,'Authorized Signatory · '+issuer,19,495,gray)}`}
 ${text(700,873,'Practice participation record · Assessed via TypingMint · Unproctored',21,1200,green,700)}
 ${text(700,911,'Not a government qualification; verification confirms issuance/status, not identity.',18,1200,gray)}</svg>`;
}
export function pdfBytes(pages,links=[]){
 const enc=new TextEncoder(),chunks=[],offsets=[0];let size=0;
 function add(s){const b=typeof s==='string'?enc.encode(s):s;chunks.push(b);size+=b.length;}
 function obj(id,body){offsets[id]=size;add(id+' 0 obj\n'+body+'\n');}
 add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj');
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj');
 pages.forEach((bytes,i)=>{
  const n=3+i*3;
  const url=links[i];
  const action=/^https?:\/\/[A-Za-z0-9.:[\]-]+\/api\/growth\/verify\/[a-zA-Z0-9-]+$/.test(url)?`/Annots [<< /Type /Annot /Subtype /Link /Rect [78 105 425 205] /Border [0 0 0] /A << /S /URI /URI (${url}) >> >>]`:'';
  obj(n,`<< /Type /Page ${action} /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Art ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>\nendobj`);
  obj(n+1,`<< /Type /XObject /Subtype /Image /Width 2800 /Height 1980 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream`);
  add(bytes);add('\nendstream\nendobj\n');
  const draw='q 841.89 0 0 595.28 0 0 cm /Art Do Q\n';
  obj(n+2,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream\nendobj');
 });
 const start=size;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const off of offsets.slice(1))add(String(off).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
 return new Blob(chunks,{type:'application/pdf'});
}
export async function downloadSheets(art,name){
 const canvas=document.createElement('canvas');canvas.width=2800;canvas.height=1980;
 const ctx=canvas.getContext('2d'),pages=[];
 for(const svg of art){
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();ctx.drawImage(img,0,0,2800,1980);
  const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
  if(!jpg)throw Error('Could not generate PDF. Try Print.');
  pages.push(new Uint8Array(await jpg.arrayBuffer()));
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(pdfBytes(pages,art.map(svg=>svg.match(/<a xlink:href="([^"]+)"/)?.[1])));a.download=name+'.pdf';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
