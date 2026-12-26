import {randomHex} from './certificate-core.mjs';
import {escapeDashboard as escape} from './business-dashboard-core.mjs';

const owned=`FROM business_invites i JOIN business_batches b ON b.id=i.batch_id
 JOIN business_orgs o ON o.id=b.org_id WHERE o.id=? AND i.id IN (SELECT value FROM json_each(?))`;
const records=`FROM institute_records r JOIN business_invites i ON i.id=r.invite_id
 JOIN business_batches b ON b.id=i.batch_id WHERE b.org_id=? AND i.id IN (SELECT value FROM json_each(?))`;
export async function manageRecords(db,org,action,input,now,json,err){
 const ids=input.inviteIds;
 if(!Array.isArray(ids)||!ids.length||ids.length>25||new Set(ids).size!==ids.length||
    !ids.every(id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)))return err('Select 1 to 25 distinct results.');
 const params=[org.id,JSON.stringify(ids)];
 const query=async sql=>(await db.prepare(sql).bind(...params).all()).results;
 if(action==='print'){
  const sheets=await query('SELECT r.* '+records+' AND r.revoked_at IS NULL ORDER BY r.recipient,r.id');
  return sheets.length===ids.length?json({sheets}):err('Select only active certificates.',409);
 }
 if(action==='revoke'){
  if(ids.length!==1)return err('Revoke one certificate at a time.');
  const row=await db.prepare('UPDATE institute_records SET revoked_at=? WHERE id IN (SELECT r.id '+records+') AND revoked_at IS NULL RETURNING id').bind(now,...params).first();
  return row?json({revoked:true}):err('Active record not found.',404);
 }
 if(action!=='link'&&action!=='issue')return err('Unknown action.',404);
 const rows=await query(`SELECT i.id,i.completed_at,i.result_json,b.min_wpm,b.min_accuracy,(SELECT revoked_at FROM institute_records WHERE invite_id=i.id) AS revoked_at `+owned);
 if(rows.length!==ids.length||rows.some(r=>!r.result_json||!r.completed_at))return err('Select completed results from your institute.',409);
 if(action==='link'){
  if(typeof input.studentRef!=='string')return err('Enter a student ID.');
  const ref=input.studentRef.trim().toUpperCase();
  if(ref&&!/^[A-Z0-9._-]{1,40}$/.test(ref))return err('Use letters, numbers, dots, hyphens or underscores for student IDs.');
  await db.prepare('UPDATE business_invites SET student_ref=? WHERE id IN (SELECT i.id '+owned+')').bind(ref||null,...params).run();
  return json({updated:ids.length});
 }
 if(org.plan!=='pro')return err('Institute Pro is required for certificate issuance.',403);
 if(input.approved!==true)return err('Confirm recipient details and permission to share results.');
 for(const row of rows){
  if(row.revoked_at)return err('A revoked certificate cannot be reissued.',409);
  const r=JSON.parse(row.result_json);
  if(!Number.isFinite(r.wpm)||!Number.isFinite(r.accuracy)||r.wpm<row.min_wpm||r.accuracy<row.min_accuracy)
   return err('Every selected result must meet both batch thresholds.',409);
 }
 // Snapshot display values in a transaction. Retries retain IDs and never undo a revocation.
 await db.batch(ids.map(id=>db.prepare(`INSERT INTO institute_records
  (id,invite_id,issued_at,issuer,logo,recipient,language,seconds,wpm,accuracy,completed_at,batch_title,certificate_title,signatory,exam_label)
  SELECT ?,i.id,?,COALESCE(NULLIF(b.brand_name,''),o.name),b.brand_logo,COALESCE(NULLIF(i.candidate_identity,''),i.label),
   b.language,b.seconds,json_extract(i.result_json,'$.wpm'),json_extract(i.result_json,'$.accuracy'),i.completed_at,b.title,b.certificate_title,b.signatory,COALESCE(b.exam_label,NULLIF(b.exam_preset,'general'))
  FROM business_invites i JOIN business_batches b ON b.id=i.batch_id JOIN business_orgs o ON o.id=b.org_id
  WHERE i.id=? AND o.id=? AND o.plan='pro' AND i.completed_at IS NOT NULL
   AND json_extract(i.result_json,'$.wpm')>=b.min_wpm AND json_extract(i.result_json,'$.accuracy')>=b.min_accuracy
  ON CONFLICT(invite_id) DO NOTHING`).bind(randomHex(16),now,id,org.id)));
 const issued=await query('SELECT r.id,r.invite_id,r.revoked_at '+records);
 return issued.length===ids.length&&issued.every(r=>r.revoked_at==null)?json({issued}):err('Some records are unavailable or revoked. Refresh to check status.',409);
}

export async function verifyRecord(db,id){
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"};
 if(id==='TM-LCA-2026-0248')return new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Design preview</title><main style="font:18px system-ui;margin:10%"><h1>Sample certificate</h1>TM-LCA-2026-0248 is a design example. No credential was issued.</main>',{headers});
 let r;
 try{
  if(/^[a-f0-9]{32}$/.test(id))r=await db.prepare('SELECT id,issuer,recipient,certificate_title,issued_at,completed_at,wpm,accuracy,language,seconds,revoked_at FROM institute_records WHERE id=?').bind(id).first();
 }catch{return new Response('Verification temporarily unavailable. Please retry.',{status:503,headers});}
 const status=!r?404:r.revoked_at?410:200;
 const date=ms=>new Date(ms).toISOString().slice(0,10);
 const title=status===200?'Active institute record':status===410?'Certificate revoked':'Record not found';
 const masked=status===200?Array.from(r.recipient)[0]+'•••':'';
 return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title} | TypingMint</title><style>body{font:16px/1.6 system-ui;background:#edf6f2;color:#163730;padding:4vw}main{background:white;margin:6vh auto;max-width:540px;border-radius:22px;padding:5%;border-top:5px solid ${status===200?'#00815a':'#b91c1c'};overflow-wrap:anywhere}h1{line-height:1.2}small{color:#526561}strong{font-size:21px}</style>
 <main><b>TypingMint · Institute verification</b><h1>${title}</h1>
 ${status===200?`<strong>${escape(r.issuer)}</strong><p>${escape(r.certificate_title||'Typing Performance Certificate')}</p><p>Recipient · ${escape(masked)}</p>
 <strong>${r.wpm} WPM · ${r.accuracy}% accuracy</strong><p>${escape(r.language.toUpperCase())} · ${r.seconds/60} min · Passed batch targets</p>
 <p>Tested ${date(r.completed_at)} · Issued ${date(r.issued_at)} (UTC)</p><small>ID · ${r.id}</small>
 <p>This confirms the institute’s recorded score for an unproctored test. Confirm the recipient with the institute. This is not identity verification or a government qualification.</p>`:'<p>Do not rely on this certificate. Contact the issuing institute.</p>'}</main></html>`,{status,headers});
}
