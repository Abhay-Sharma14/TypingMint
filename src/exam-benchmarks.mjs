// User-configured practice benchmarks; not universal agency eligibility requirements.
export const examCountries={US:'🇺🇸 United States',IN:'🇮🇳 India',GB:'🇬🇧 United Kingdom',CA:'🇨🇦 Canada',AU:'🇦🇺 Australia',PH:'🇵🇭 Philippines',GLOBAL:'🌐 Global'};
const make=(name,wpm,accuracy=null,langs=['en'],extra={})=>({name,seconds:300,length:6000,langs,wpm,accuracy,note:'General practice benchmark, not an official recruitment test. Specific agency requirements vary by role and jurisdiction.',url:'',...extra});
export const internationalProfiles={
 us_state:make('State Civil Service',40,95),us_postal:make('USPS Data Conversion',45,null,['en'],{data:true}),us_court:make('Court & Legal Clerk',60,98),us_admin:make('Federal Admin (USAJOBS)',35),
 gb_admin:make('Civil Service Admin (AO)',40),gb_nhs:make('NHS Medical Secretary',55,97),gb_call:make('999 / Police Call Handler',45),
 ca_admin:make('GC Public Service (CR-04)',40,null,['en','fr']),ca_clerk:make('Municipal & Dispatch Clerk',45),
 au_admin:make('APS Admin (APS 2–4)',45),au_call:make('Triple Zero (000) Operator',50,96),
 ph_clerk:make('CSC Clerical & Encoder',40,95),global_clerk:make('Clerical Standard',35),global_admin:make('Executive Admin',50),global_data:make('Data Entry',null,null,['en'],{kph:10000,data:true})
};
export const countryProfiles={US:['us_state','us_postal','us_court','us_admin'],IN:['cgl','chsl','rrb','cpct','regional'],GB:['gb_admin','gb_nhs','gb_call'],CA:['ca_admin','ca_clerk'],AU:['au_admin','au_call'],PH:['ph_clerk'],GLOBAL:['global_clerk','global_admin','global_data']};
export function examCountry(code){return Object.hasOwn(examCountries,code)?code:'GLOBAL'}
export function benchmark(id,lang){if(id==='cgl')return {chars:2000};if(id==='chsl')return {wpm:lang==='en'?35:30};if(id==='rrb')return {wpm:lang==='en'?30:25};if(id==='cpct')return {wpm:30};return internationalProfiles[id]||{}}
export function benchmarkLabel(id,lang,seconds){const b=benchmark(id,lang);return [b.chars?'Approx. '+b.chars.toLocaleString('en-US')+' characters':b.kph?b.kph.toLocaleString('en-US')+' KPH':b.wpm?b.wpm+' Net WPM':'No fixed target',seconds/60+' min',b.accuracy?b.accuracy+'% accuracy':''].filter(Boolean).join(' · ')}
export function benchmarkMetrics(correct,typed,seconds){const factor=seconds>0?60/seconds:0;return {net:Math.round(correct*factor/5),gross:Math.round(typed*factor/5),kph:Math.round(correct*factor*60),accuracy:typed?Math.round(correct/typed*100):100,correct}}
export function dataPassage(country,variant=0,length=6000){const places={US:['Example City, NY','10001'],IN:['Sample Nagar, Delhi','110001'],GB:['Sampletown, London','SW1A 1AA'],CA:['Exampleville, ON','K1A 0B1'],AU:['Sampletown, NSW','2000'],PH:['Example City, NCR','1000'],GLOBAL:['Sample City','A1000']};const [city,postal]=places[examCountry(country)];let result='';for(let i=0;result.length<length;i++){const n=variant*173+i+1;result+=(i?' ':'')+'CASE-'+String(n).padStart(6,'0')+' | '+(10+n%890)+' Example Road, '+city+' '+postal+' | REF-'+(n*37)+' | '+(n*13.27).toFixed(2)+' | QTY '+(n%97+1)+';';}return result.slice(0,length+1).replace(/\s+\S*$/,'')}
export const frenchExamText=['Les services publics doivent fournir des informations claires et accessibles. Chaque dossier doit être vérifié avant son classement afin de faciliter le suivi des demandes.','Une bonne organisation du travail permet de respecter les délais et de réduire les erreurs. Les employés doivent protéger les renseignements personnels et communiquer avec précision.','La préparation des documents exige une attention particulière aux noms, aux dates et aux références. Un contrôle régulier améliore la qualité du service offert aux citoyens.'];

// Exam resources follow the selected exam country, not the website language.
const neutralExamResources={
 strictLabel:'Strict Exam Mode · No corrections, fixed timer',
 referenceNote:'Check the hiring agency’s current official notice for its typing requirements and permitted keyboard layout.',
 keyboardTip:'Practice standard QWERTY typing and use the keyboard layout specified in your recruitment notice.',
 references:[{label:'Standard QWERTY typing lessons',href:'/typing-lessons/'},{label:'Custom text and data entry practice',href:'/custom-typing-test/'}],
 explore:{href:'/typing-lessons/',title:'Touch Typing Lessons'}
};
const indiaExamResources={
 strictLabel:'Real Exam Mode (TCS/NTA) · No corrections, fixed practice timer',
 referenceNote:'Verify your current recruitment notification before choosing a layout or target speed.',
 keyboardTip:'For regional-language practice, use the keyboard layout specified in your examination notice.',
 references:[{label:'Tamil Nadu Directorate of Technical Education',href:'https://www.dte.tn.gov.in/'},{label:'MP CPCT official portal',href:'https://cpct.mp.gov.in/'},{label:'Remington GAIL (SIL) native keyboard',href:'https://keyman.com/keyboards/remington_gail'}],
 explore:{href:'/hindi-keyboard-practice/',title:'Hindi Typewriter Drills'}
};
const usExamResources={
 ...neutralExamResources,
 referenceNote:'Check the specific federal, state, court or postal job announcement. Typing requirements vary by position.',
 keyboardTip:'Practice standard US QWERTY. For numeric data entry, check Num Lock and use a 10-key numeric keypad if the official assessment allows it.',
 references:[{label:'USAJOBS — Federal job announcement requirements',href:'https://help.usajobs.gov/how-to/job-announcement'},{label:'USPS — Data Entry and Typing exams overview',href:'https://about.usps.com/careers/how-to-apply/exams.htm'},{label:'Standard US QWERTY typing lessons',href:'/typing-lessons/'},{label:'10-key numeric and custom data entry practice',href:'/custom-typing-test/'}]
};
export function examPageResources(country){return country==='IN'?indiaExamResources:country==='US'?usExamResources:neutralExamResources;}
export function examInitialCountry(preset=''){return examCountry(new URLSearchParams(preset).get('country')||'GLOBAL');}
export function examProfileIds(country,availableProfiles){
 const region=examCountry(country),ids=[...countryProfiles[region]];
 if(region==='IN')ids.push(...Object.keys(availableProfiles).filter(id=>!ids.includes(id)&&!id.includes('_')&&id!=='general'));
 return ids;
}
