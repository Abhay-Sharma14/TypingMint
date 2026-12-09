import test from 'node:test';
import assert from 'node:assert/strict';
import {transliterate,committedRoman,suggestions,chooseSuggestion} from '../src/hindi.mjs';
import {practiceScore} from '../src/engine.mjs';
import {hindi} from '../src/data.mjs';
const cases=[["niyamit abhyas","नियमित अभ्यास"],["namaste mera naam bharat hai.","नमस्ते मेरा नाम भारत है।"],["aaj ka din nai cheezen seekhne ka achha avsar hai.","आज का दिन नई चीजें सीखने का अच्छा अवसर है।"],["niyamit abhyas se typing ki gati aur shuddhata mein sudhar hota hai. har din kuch samay abhyas karein aur galtiyon ko dhyan se dekhein. dhairya aur nirantar prayas safalta ki kunji hain.","नियमित अभ्यास से टाइपिंग की गति और शुद्धता में सुधार होता है। हर दिन कुछ समय अभ्यास करें और गलतियों को ध्यान से देखें। धैर्य और निरंतर प्रयास सफलता की कुंजी हैं।"],["aaj ka din nai cheezen seekhne ka achha avsar hai. apne lakshya ko chhote bhagon mein baante aur pratyek karya ko dhyan se pura karein.","आज का दिन नई चीजें सीखने का अच्छा अवसर है। अपने लक्ष्य को छोटे भागों में बांटें और प्रत्येक कार्य को ध्यान से पूरा करें।"],["हिंदी 123\nnamaste","हिंदी 123\nनमस्ते"]];
for(const [input,expected] of cases)test('converts '+input.slice(0,30),()=>assert.equal(transliterate(input),expected));
test('incomplete word is excluded from scoring',()=>assert.equal(committedRoman('niyamit ab'),'niyamit '));
test('ni offers niyamit',()=>assert.ok(suggestions('ni').some(x=>x.hindi==='नियमित')));
test('select suggestion commits word',()=>assert.equal(chooseSuggestion('mera na','naam'),'mera naam '));
test('unknown word fallback',()=>assert.equal(transliterate('kavi'),'कवि'));
test('both complete passages score 100%',()=>{for(let i=0;i<2;i++)assert.equal(practiceScore(hindi[i],transliterate(cases[i+3][0])).accuracy,100);});

test('common English sounds and case-insensitive names remain transliteration, not translation',()=>{assert.equal(transliterate('My name is ABhay sharma'),'माय नेम इज़ अभय शर्मा');assert.equal(transliterate('mera naam abhay sharma hai'),'मेरा नाम अभय शर्मा है');assert.equal(transliterate('namaste dosto'),'नमस्ते दोस्तों');assert.equal(transliterate('GOOD MORNING'),'गुड मॉर्निंग')});
