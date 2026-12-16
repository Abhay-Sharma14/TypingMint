import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,languageNames,examText,regionalPractice} from '../src/advanced.mjs';
import {extraWidget} from '../src/advanced-view.mjs';
test('Recruitment practice profiles default to English and expose valid language names',()=>{
 for(const p of Object.values(profiles)){assert.equal(p.langs[0],'en');for(const lang of p.langs)assert.ok(languageNames[lang]);}
 assert.deepEqual(profiles.cgl.langs,['en']);assert.deepEqual(profiles.ca_admin.langs,['en','fr']);assert.equal(languageNames.fr,'Français');assert.ok(examText('ca_admin','fr').length>100);
});
test('regional practice produces nonempty bounded passages and rejects unsupported languages',()=>{
 for(const [id,state,lang] of regionalPractice){assert.ok(examText(id,lang).length>100,state);assert.ok(examText(id,lang).length<=profiles[id].length);assert.match(profiles[id].note,/not a verified exam format/);}
 assert.equal(examText('cgl','hi'),'');
 assert.equal(examText('missing','en'),'');
});
test('exam UI exposes free practice and all profiles',()=>{
 const html=extraWidget({mode:'exam'});
 assert.match(html,/100% free/);
 assert.match(html,/value="IN"/);
 for(const id of Object.keys(profiles).filter(id=>id!=='general'))assert.ok(html.includes('value="'+id+'"'));
});
