import test from 'node:test';
import assert from 'node:assert/strict';
import {certificateEmail} from '../src/certificate-api.mjs';
const row={recipient:'Abhay Sharma',wpm:65,accuracy:98,environment:'live',issued_at:Date.UTC(2026,11,16),certificate_id:'a'.repeat(32)};
test('Bento email uses earned tier and canonical production links',()=>{
 for(const [wpm,accuracy,tier,tint] of [[75,100,'Platinum','#EEF2FF'],[65,98,'Gold','#FFFBEB'],[45,96,'Silver','#F8FAFC'],[20,90,'Standard','#ECFDF5']]){
  const email=certificateEmail({...row,wpm,accuracy},'http://127.0.0.1:8787');
  assert.ok(email.subject.includes(tier));assert.ok(email.html.includes(tier.toUpperCase()+' • VERIFIED RECORD'));assert.ok(email.html.includes('bgcolor="'+tint+'"'));
  assert.ok(email.html.includes('https://typingmint.com/certificate-assessment/#cert-account'));assert.ok(email.html.includes('https://typingmint.com/verify/?id='+row.certificate_id));
  assert.ok(email.html.includes('max-width:600px'));assert.ok(email.html.includes('16 December 2026'));assert.ok(email.text.includes('Net WPM: '+wpm));
 }
});
test('LinkedIn CTA prefills name, issuer, issue date and public credential',()=>{
 const email=certificateEmail(row,'https://typingmint.com');
 const link=email.html.match(/href="(https:\/\/www\.linkedin\.com\/profile\/add\?[^"]+)"/)[1];
 const p=new URL(link.replaceAll('&amp;','&')).searchParams;
 assert.equal(p.get('name'),'TypingMint Gold Typing Proficiency Certificate');assert.equal(p.get('organizationName'),'TypingMint');assert.equal(p.get('issueYear'),'2026');assert.equal(p.get('issueMonth'),'12');assert.equal(p.get('certId'),row.certificate_id);assert.equal(p.get('certUrl'),'https://typingmint.com/verify/?id='+row.certificate_id);
});
test('test credentials are marked and cannot be added to LinkedIn through email',()=>{
 const email=certificateEmail({...row,environment:'test'},'http://127.0.0.1:8787');
 assert.ok(email.subject.startsWith('[TEST]'));assert.ok(email.html.includes('TEST CERTIFICATE'));assert.ok(email.html.includes('http://127.0.0.1:8787/verify/'));assert.ok(!email.html.includes('linkedin.com/profile/add'));assert.ok(!email.text.includes('linkedin.com/profile/add'));
});
test('recipient name is escaped in HTML',()=>{
 const email=certificateEmail({...row,recipient:'<script>alert(1)</script> & Co'},'https://typingmint.com');
 assert.ok(!email.html.includes('<script>'));assert.ok(email.html.includes('&lt;script&gt;'));assert.ok(email.html.includes('&amp; Co'));
});
