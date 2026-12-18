import {languagePassages} from './global.mjs';
// English guidance for script-specific practice; these are not translated site locales.
export const regionalSEO=Object.freeze([
 ['bn','bengali','Bengali','বাংলা','Bengali conjunct letters and vowel signs','Use a Bengali Unicode keyboard or your system IME; complete each combined letter before moving to the next.'],
 ['mr','marathi','Marathi','मराठी','Devanagari Marathi','Practice Marathi-specific letters such as ळ and vowel signs. Use the keyboard prescribed by your exam notice.'],
 ['ta','tamil','Tamil','தமிழ்','Tamil vowel and consonant combinations','Use a Tamil Unicode keyboard or system IME and focus on complete letter combinations.'],
 ['te','telugu','Telugu','తెలుగు','Telugu clusters and vowel signs','Practice complete syllables rather than individual key presses; compare the rendered text carefully.'],
 ['gu','gujarati','Gujarati','ગુજરાતી','Gujarati conjuncts and vowel marks','Use a Gujarati Unicode input method and check combined characters against the prompt.'],
 ['kn','kannada','Kannada','ಕನ್ನಡ','Kannada vowel signs and consonants','Use a Kannada IME and practice short words before moving to continuous passages.'],
 ['ml','malayalam','Malayalam','മലയാളം','Malayalam vowel signs and conjuncts','Practice complete Malayalam grapheme clusters and check the displayed text after IME composition.'],
 ['pa','punjabi','Punjabi','ਪੰਜਾਬੀ','Gurmukhi script','This practice uses Gurmukhi, not Shahmukhi; use a compatible native Unicode keyboard.'],
 ['or','odia','Odia','ଓଡ଼ିଆ','Odia vowel marks and consonant combinations','Use an Odia Unicode keyboard and check compound letters and diacritics in the prompt.'],
 ['ur','urdu','Urdu','اردو','Right-to-left Urdu script','Use an Urdu system keyboard or IME. Follow the displayed right-to-left text; phonetic suggestions are limited.']
].map(([code,slug,name,native,focus,tip])=>({code,slug:slug+'-typing-test',name,native,focus,tip})));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function regionalInfo(p){const dir=p.code==='ur'?'rtl':'ltr';return `<section class="panel regional-support"><h2>${esc(p.name)} typing practice: ${esc(p.focus)}</h2><p>${esc(p.tip)}</p><h3>Example passage</h3><p lang="${p.code}" dir="${dir}">${esc(languagePassages(p.code)[0]||'')}</p><h3>Practice for recruitment</h3><p>Use timed drills to build speed and accuracy for regional-language clerical and data-entry roles. Recruitment rules, permitted input methods and qualifying thresholds depend on the notice for the specific post. This free tool is not an official state examination or a verified exam replica.</p><p><a href="/exam-typing-practice/?country=IN&profile=regional">Configure regional exam practice</a> · <a href="/online-keyboards/">Online keyboards</a> · <a href="/language-typing-studio/">Writing studio</a></p></section>`;}
