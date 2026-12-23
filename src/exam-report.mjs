import {graphemes,normalize} from './engine.mjs';
import {certificateDisplayPrice} from './pricing.mjs';
export function examReport(prompt,typed,seconds){
 const a=graphemes(normalize(prompt)),b=graphemes(normalize(typed)),weak={};let correct=0;
 b.forEach((c,i)=>{if(c===a[i])correct++;else if(a[i])weak[a[i]]=(weak[a[i]]||0)+1});
 const expected=a.slice(0,b.length).join('').split(/\s+/),actual=b.join('').split(/\s+/);let full=0,half=0;
 const simplified=s=>s.toLocaleLowerCase().replace(/[\p{P}\p{S}]/gu,'');
 for(let i=0;i<Math.max(expected.length,actual.length);i++){const x=expected[i]||'',y=actual[i]||'';if(x!==y){if(x&&y&&simplified(x)===simplified(y))half++;else full++;}}
 return {gross:Math.round(b.length*12/Math.max(seconds,1)),net:Math.round(correct*12/Math.max(seconds,1)),full,half,weak:Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,8)};
}
export function renderExamReport(parent,report,samples=[]){
 parent.replaceChildren();const make=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;return el};
 parent.append(make('h2','Error Report Card'));
 const grid=make('div','');grid.className='growth-report-grid';
 for(const [label,value] of [['Gross WPM',report.gross],['Net WPM',report.net],['Full mistakes',report.full],['Half mistakes',report.half]]){const card=make('div','');card.className='metric';card.append(make('span',label),make('strong',value));grid.append(card)}parent.append(grid,make('p','Weak keys: '+(report.weak.map(([c,n])=>(c===' '?'Space':c)+' × '+n).join(' · ')||'None')));
 if(samples.length>1){const chart=make('div','');chart.className='growth-speed-chart';const max=Math.max(1,...samples.map(x=>x.wpm));for(const s of samples){const bar=make('span','');bar.style.height=Math.max(2,s.wpm/max*100)+'%';bar.title=s.seconds+'s: '+s.wpm+' WPM';chart.append(bar)}parent.append(make('h3','Speed over time'),chart,make('small','Interval speed (WPM), from start to finish. Hover over a bar for the value.'))}
 parent.append(make('p','Practice estimate: full = word mismatch, half = case or punctuation only. Not official TCS/NTA scoring.'));
 const link=make('a','Unlock Exam Pro history & reports →');link.href='/exam-pro/';link.className='btn primary';const share=make('button','Copy error summary');share.type='button';share.className='btn';share.onclick=async()=>{try{await navigator.clipboard.writeText('TypingMint practice · '+report.net+' Net WPM · '+report.gross+' Gross WPM · '+report.full+' full / '+report.half+' half mistakes · https://typingmint.com/exam-pro/');share.textContent='Summary copied!'}catch{share.textContent='Clipboard unavailable'}};parent.append(share,link);parent.hidden=false;
}

export function renderExamResultOffers(container,country){
 const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
 const title=make('h3','Take your result further'),description=make('p','Earn a separate verifiable certificate with the 10-minute assessment, or run typing assessments for your institute.');
 const actions=make('div','');actions.className='mint-actions';
 const certificate=make('a','Get TypingMint Certificate — '+certificateDisplayPrice(country).replace(/\.00$/,'')+' →');
 certificate.href='/certificate/';certificate.className='btn primary';
 const pilot=make('a','Try Business / Coaching Pilot →');pilot.href='/for-business/';pilot.className='btn mint-outline';
 actions.append(certificate,pilot);container.className='exam-result-offers';container.replaceChildren(title,description,actions);container.hidden=false;
}
export async function downloadExamReport(report,score,title='Exam Pro mock'){
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;const ctx=canvas.getContext('2d');if(!ctx)throw Error('PDF rendering unavailable');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);const gradient=ctx.createLinearGradient(0,0,1240,0);gradient.addColorStop(0,'#047857');gradient.addColorStop(.5,'#38bdf8');gradient.addColorStop(1,'#a78bfa');ctx.fillStyle=gradient;ctx.fillRect(0,0,1240,16);
 function line(value,x,y,size=35,color='#172b28',weight=500){ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.fillText(String(value),x,y,1100);}
 line('TypingMint · Exam Pro',65,100,44,'#047857',700);line(title,65,170,40,'#172b28',700);line('Independent typing practice report',65,230,28);
 const rows=[['Gross WPM',report.gross],['Net WPM',report.net],['Accuracy',score.accuracy+'%'],['Full mistakes',report.full],['Half mistakes',report.half],['Duration',score.seconds+' seconds']];
 rows.forEach(([label,value],i)=>{const x=65+i%2*565,y=290+Math.floor(i/2)*190;ctx.fillStyle=['#ecfdf5','#eff6ff','#f5f3ff'][i%3];ctx.fillRect(x,y,530,155);line(label,x+25,y+48,28);line(value,x+25,y+119,52,'#047857',700)});
 line('Weak keys',65,950,38,'#172b28',700);report.weak.forEach(([key,count],i)=>line((key===' '?'Space':key)+' — '+count,65+i%2*565,1025+Math.floor(i/2)*70,32));
 line('Practice estimate: full = word mismatch; half = case or punctuation.',65,1460,26);line('Not official TCS/NTA scoring or an accredited qualification.',65,1510,26);line('typingmint.com',65,1620,30,'#047857',700);
 const image=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PDF rendering unavailable')),'image/jpeg',.94));
 const pixels=new Uint8Array(await image.arrayBuffer()),enc=new TextEncoder(),chunks=[],offsets=[0];let length=0;
 const add=v=>{const data=typeof v==='string'?enc.encode(v):v;chunks.push(data);length+=data.length;};
 const obj=(n,body)=>{offsets[n]=length;add(n+' 0 obj\n'+body+'\nendobj\n');};
 add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
 offsets[4]=length;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pixels.length+' >>\nstream\n');add(pixels);add('\nendstream\nendobj\n');
 const stream='q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n';obj(5,'<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');const xref=length;add('xref\n0 6\n0000000000 65535 f \n');for(const offset of offsets.slice(1))add(String(offset).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const url=URL.createObjectURL(new Blob(chunks,{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download='TypingMint-Exam-Pro-Report.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
