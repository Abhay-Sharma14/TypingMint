// Stable v1 thresholds applied only to server-recorded, rounded assessment scores.
export const CERTIFICATE_LEVELS=Object.freeze([{name:'Platinum',wpm:70,accuracy:100},{name:'Gold',wpm:50,accuracy:98},{name:'Silver',wpm:40,accuracy:96}].map(Object.freeze));
export function certificateLevel(wpm,accuracy){if(!Number.isFinite(wpm)||!Number.isFinite(accuracy)||wpm<0||accuracy<0||accuracy>100)return null;return CERTIFICATE_LEVELS.find(x=>wpm>=x.wpm&&accuracy>=x.accuracy)?.name||'Standard'}
