import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {catalog} from '../src/dev-catalog.mjs';
import {source,result} from '../src/dev-harness.mjs';
import {codeAPI} from '../src/dev-api.mjs';
// Fixed repository fixtures only. Production submissions go to the isolated runner.
for(const s of catalog)test('reference '+s.id,t=>{
 if(s.language==='typescript'&&Number(process.versions.node.split('.')[0])<23)return t.skip('TypeScript fixture requires Node 23+');
 const dir=mkdtempSync(join(tmpdir(),'tm-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,s.language==='sql'?'query.py':s.filename);
 writeFileSync(file,source(s,s.targetCode));
 const cmd={python:'python3',sql:'python3',java:'java'}[s.language]||process.execPath;
 const r=spawnSync(cmd,[...(s.language==='typescript'?['--experimental-transform-types']:[]),file],{encoding:'utf8',timeout:12000});
 if(r.error?.code==='ENOENT')return t.skip(cmd+' unavailable');
 assert.equal(r.status,0,r.stderr);
 const report=result(s,r.stdout,'',0,1);
 assert.ok(report.tests.every(t=>t.passed),JSON.stringify(report));
 assert.ok(existsSync('dist/developer/'+s.language+'-typing-practice/index.html'));
});
test('code API rejects oversized, mismatched and cross-origin submissions',async()=>{
 const post=(code,language='java',origin='https://typingmint.com')=>codeAPI(new Request('https://typingmint.com/api/code/run',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({code,language,snippetId:'java-0',mode:'sandbox'})}),{});
 assert.equal((await post('x'.repeat(12001))).status,400);
 assert.equal((await post('x','sql')).status,400);
 assert.equal((await post('x','java','https://example.org')).status,403);
 assert.equal((await post('x')).status,503);
});
import {readFileSync} from 'node:fs';
import {digest} from '../src/certificate-core.mjs';
import {businessCSV,reviewLabel} from '../src/business-dashboard-core.mjs';
test('developer screening requires tests and typing thresholds and exports both',()=>{
 const b={id:'b',min_wpm:30,min_accuracy:90},r={wpm:45,accuracy:100,testsPassed:2,testsTotal:2,sandbox:false};
 assert.equal(reviewLabel(r,b),'Pass');
 assert.equal(reviewLabel({...r,testsPassed:1},b),'Below threshold');
 assert.equal(reviewLabel({...r,sandbox:true},b),'Below threshold');
 assert.match(businessCSV({batches:[b],invites:[{id:'a',batch_id:'b',result:r}]}),/Tests passed.*Tests total.*Sandbox/);
});
test('manual UTR stays pending, paid runs use isolated service and persist separately',async t=>{
 if(Number(process.versions.node.split('.')[0])<23)return t.skip('SQLite integration requires Node 23+');
 const {DatabaseSync}=await import('node:sqlite');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const file of ['0004_practice_accounts','0010_developer_pro'])db.exec(readFileSync('migrations/'+file+'.sql','utf8'));
 const token='a'.repeat(64);
 db.exec("INSERT INTO practice_accounts VALUES('a','dev@example.org',1)");
 db.prepare('INSERT INTO practice_sessions VALUES(?,?,?)').run(await digest(token),'a',Date.now()+60000);
 const env={CERT_DB:{prepare(sql){const q=db.prepare(sql);return {bind:(...a)=>({first:()=>q.get(...a),all:()=>({results:q.all(...a)}),run:()=>q.run(...a)})}}},CERTIFICATE_MODE:'live',DEV_PRO_ENABLED:'true',DEV_JUDGE_ISOLATED:'true',DEV_JUDGE_URL:'https://judge.example.org',DEV_JUDGE_TOKEN:'fixture',MANUAL_PAYMENTS_ENABLED:'true',MANUAL_UPI_ID:'test@upi'};
 async function post(path,body={}){
  const r=new Request('https://typingmint.com/api/code/'+path,{method:'POST',headers:{Origin:'https://typingmint.com','Content-Type':'application/json',Cookie:'__Host-typingmint-practice='+token},body:JSON.stringify(body)});
  r.cf={country:'IN'};return codeAPI(r,env);
 }
 const run={mode:'sandbox',language:'python',snippetId:'python-4',code:'example'};
 assert.equal((await post('run',run)).status,402);
 assert.equal((await (await post('order')).json()).manual.amount,9900);
 assert.equal((await (await post('order',{utr:'123456789012'})).json()).pending,true);
 assert.equal((await post('run',run)).status,402);
 db.exec("UPDATE dev_pro_entitlements SET status='paid'");
 const original=globalThis.fetch;t.after(()=>globalThis.fetch=original);
 globalThis.fetch=async(url,o)=>{
  const p=JSON.parse(o.body);assert.equal(p.enable_network,false);assert.equal(p.wall_time_limit,5);assert.equal(p.memory_limit,262144);
  return Response.json({stdout:'[1,-1,2]',status:{id:3},time:0.01});
 };
 const data=await (await post('run',run)).json();
 assert.equal(data.tests.filter(t=>t.passed).length,3);
 assert.equal((await (await post('history')).json()).runs.length,1);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM practice_events').get().n,0);
 const {id}=await (await post('start',run)).json();
 assert.equal((await post('finish',{...run,id})).status,400);
 db.prepare('UPDATE dev_assessments SET started_at=?').run(Date.now()-60000);
 assert.equal((await post('finish',{...run,id,code:catalog.find(x=>x.id===run.snippetId).targetCode})).status,200);
 assert.equal((await post('verify',{id})).status,200);
 db.exec("UPDATE dev_pro_entitlements SET status='revoked'");
 assert.equal((await post('verify',{id})).status,404);
 for(let i=0;i<16;i++)await post('history');
 assert.equal((await post('history')).status,429);
});
