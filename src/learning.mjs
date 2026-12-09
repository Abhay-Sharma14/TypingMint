export const lessons=[
  {
    "id": "home-index",
    "level": "Beginner",
    "title": "F and J – home position",
    "hint": "Rest your index fingers on the raised F and J keys.",
    "text": "fff jjj fjf jfj ff jj fj fj jff fjj"
  },
  {
    "id": "home-middle",
    "level": "Beginner",
    "title": "D and K – middle fingers",
    "hint": "Keep the index fingers on F and J. Use the middle fingers for D and K.",
    "text": "ddd kkk dkd kdk fd jk df kj fdk jkd"
  },
  {
    "id": "home-ring",
    "level": "Beginner",
    "title": "S and L – ring fingers",
    "hint": "Reach S with the left ring finger and L with the right ring finger.",
    "text": "sss lll sls lsl sdk jkl sad fall lad"
  },
  {
    "id": "home-pinky",
    "level": "Beginner",
    "title": "A and semicolon – little fingers",
    "hint": "Use your little fingers for A and semicolon. Return to the home row.",
    "text": "aaa ;;; a;a ;a; asdf jkl; dad; salad;"
  },
  {
    "id": "home-row",
    "level": "Beginner",
    "title": "Complete home row",
    "hint": "Use the home row without looking at your hands.",
    "text": "asdf jkl; fdsa ;lkj a sad lad falls; add a flask"
  },
  {
    "id": "top-row",
    "level": "Intermediate",
    "title": "Top row letters",
    "hint": "Reach upward from the home row and return after each key.",
    "text": "qwerty uiop poiuy trewq quiet power writer type quite"
  },
  {
    "id": "bottom-row",
    "level": "Intermediate",
    "title": "Bottom row letters",
    "hint": "Reach downward with the assigned finger, then return home.",
    "text": "zxcv bnm mnb vcxz mix calm move vivid zoom"
  },
  {
    "id": "common-words",
    "level": "Intermediate",
    "title": "Common words",
    "hint": "Try to maintain a consistent rhythm across words.",
    "text": "the quick brown fox jumps over the lazy dog and then runs home"
  },
  {
    "id": "capitals",
    "level": "Intermediate",
    "title": "Shift and capitals",
    "hint": "Use the opposite hand's Shift key for capitals.",
    "text": "Ada visits India. Grace writes Java. Monday starts a new week."
  },
  {
    "id": "numbers",
    "level": "Advanced",
    "title": "Numbers and punctuation",
    "hint": "Reach the number row carefully and use the appropriate Shift key.",
    "text": "Order 128 costs $42.50; delivery is on 12/08/2026!"
  },
  {
    "id": "sentences",
    "level": "Advanced",
    "title": "Sentence fluency",
    "hint": "Read ahead while maintaining accuracy and a relaxed posture.",
    "text": "A steady typing rhythm helps you work with confidence. Take a short break when your hands feel tired."
  },
  {
    "id": "symbols",
    "level": "Advanced",
    "title": "Technical symbols",
    "hint": "Practice symbols used in everyday computer work.",
    "text": "Email: hello@example.com | items[0] = {name: \"Mint\", count: 3};"
  }
];
// US QWERTY reference: shifted symbols use the corresponding physical key.
const fingerRows=[["`1qaz","Left little finger"],["2wsx","Left ring finger"],["3edc","Left middle finger"],["45rfvtgb","Left index finger"],["67yhnujm","Right index finger"],["8ik,","Right middle finger"],["9ol.","Right ring finger"],["0-=[]\\p;/'","Right little finger"],[" ","Thumb"]];
const shifted=Object.fromEntries(Array.from('~!@#$%^&*()_+{}|:"<>?').map((c,i)=>[c,Array.from('`1234567890-=[]\\;\',./')[i]]));
export function keyGuide(char){if(!char)return {key:'',finger:'',shift:''};const key=shifted[char]||char.toLowerCase(),finger=fingerRows.find(([keys])=>keys.includes(key))?.[1]||'Use the nearest appropriate finger',needsShift=Object.hasOwn(shifted,char)||/^[A-Z]$/.test(char);return {key,finger,shift:needsShift?(finger.startsWith('Left')?'Right Shift':'Left Shift'):''};}
export function fingerFor(char){return keyGuide(char).finger;}
export function missedKeys(target,typed){const result={};const a=Array.from(target.toLowerCase()),b=Array.from(typed.toLowerCase());for(let i=0;i<Math.min(a.length,b.length);i++){const k=a[i];if(/^[a-z]$/.test(k)&&k!==b[i])result[k]=(result[k]||0)+1;}return result;}
export function mergeMisses(a,b){const out={...a};for(const [k,v] of Object.entries(b))if(/^[a-z]$/.test(k)&&Number.isFinite(v)&&v>0)out[k]=(Number(out[k])||0)+v;return out;}
export function weakDrill(counts){const keys=Object.entries(counts||{}).filter(([k,v])=>/^[a-z]$/.test(k)&&Number.isFinite(v)&&v>0).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]);if(!keys.length)return "";return Array.from({length:15},(_,i)=>keys[i%keys.length]+keys[(i+1)%keys.length]+keys[i%keys.length]).join(" ");}
export function achievements(history,completed){const tests=history.filter(x=>x.mode==="words");const best=Math.max(0,...tests.map(x=>Number(x.wpm)||0));return [{name:"First steps",earned:history.length>0},{name:"Steady hands",earned:tests.some(x=>x.accuracy>=95&&x.seconds>=15)},{name:"40 WPM",earned:best>=40},{name:"60 WPM",earned:best>=60},{name:"Five lessons",earned:Object.keys(completed).length>=5},{name:"Course complete",earned:lessons.every(l=>completed[l.id])}];}
