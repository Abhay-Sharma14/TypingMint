import test from 'node:test';
import assert from 'node:assert/strict';
import {attempts,studentHistory,printSheet,verifyPath} from '../src/institute-records.mjs';
import qr from '../src/qrcode-vendor.mjs';
test('student trend compares complete equivalent attempts across batches and isolates unlinked names',()=>{
 const batches=['en','en','hi','en'].map((language,id)=>({id,language,seconds:id===3?300:60,min_wpm:35,min_accuracy:95}));
 const invites=[0,1,2,3,0,0,1].map((batch_id,i)=>({id:String(i),batch_id,label:'Alex',completed_at:100+i,student_ref:i<4?'S-001':null,result:i===6?null:{wpm:34+i,accuracy:96+i/2}}));
 const rows=attempts({batches,invites});assert.equal(rows.length,6);
 assert.equal(studentHistory(rows,rows[0]).list.length,1);
 const history=studentHistory(rows,rows.at(-1));
 assert.equal(history.list.length,4);assert.equal(history.comparable.length,2);
 assert.equal(history.delta,1);assert.equal(history.accuracyDelta,0.5);
 assert.equal(history.list[0].passed,false);assert.equal(history.list[1].passed,true);
});
test('QR uses opaque ID and sheet escapes untrusted branding',()=>{
 const id='a'.repeat(32),code=qr(0,'M');
 code.addData('https://typingmint.com'+verifyPath(id));code.make();
 const html=printSheet({id,issuer:'<img onerror=alert(1)>',recipient:'<script>',language:'en',seconds:60,wpm:50,accuracy:98,issued_at:1,completed_at:1},code.createDataURL(5,20));
 assert.match(html,/data:image\/gif;base64/);assert.match(html,/api\/growth\/verify/);assert.doesNotMatch(html,/<script>|<img onerror/);
});
import {artwork,pdfBytes} from '../src/institute-design.mjs';
test('institute artwork includes metadata, signature, scope and switchable branding',async()=>{
 const r={id:'a'.repeat(32),batch_title:'Dec 2026',language:'en',seconds:600,exam_label:'CHSL',issuer:'Lotus',signatory:'R. Rao',certificate_title:'Typing Award',recipient:'Asha',wpm:50,accuracy:99,issued_at:Date.UTC(2026,11,27)};
 const sample=standard=>artwork(r,'data:image/gif;base64,AA','https://typingmint.com',standard);
 assert.match(sample(false),/Issued: 27 Dec 2026 · Batch: Dec 2026 · 10 min · English \/ CHSL/);
 assert.match(sample(false),/Authorized Signatory · Lotus/);
 assert.match(sample(false),/R. Rao/);assert.match(sample(false),/Typing Award/);
 assert.doesNotMatch(sample(true),/R. Rao|Lotus|Typing Award|ERRORS/);
 const bytes=await pdfBytes([new Uint8Array(4),new Uint8Array(4)],['https://typingmint.com'+verifyPath(r.id)]).text();
 assert.match(bytes,/Count 2/);assert.match(bytes,/Subtype \/Link/);assert.match(bytes,/841.89 595.28/);
});
