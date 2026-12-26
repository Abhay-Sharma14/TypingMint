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
