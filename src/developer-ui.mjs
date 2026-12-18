import {score,normalize} from './engine.mjs';
import {historyEntry} from './account-client.mjs';
import {practiceInput} from './assisted.mjs';
import {trackCompletion} from './analytics.mjs';
const $=id=>document.getElementById(id);
const topics={
  "java": [
    [
      "int square(int value) {\n    return value * value;\n}",
      "boolean isEven(int value) {\n    return value % 2 == 0;\n}"
    ],
    [
      "interface Repository<T> {\n    T findById(int id);\n    void save(T value);\n}",
      "class Account {\n    private int balance;\n    public void deposit(int amount) {\n        balance += amount;\n    }\n    public int getBalance() {\n        return balance;\n    }\n}"
    ],
    [
      "int binarySearch(int[] items, int target) {\n    int low = 0, high = items.length - 1;\n    while (low <= high) {\n        int mid = low + (high - low) / 2;\n        if (items[mid] == target) return mid;\n        if (items[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}",
      "int[] twoSum(int[] nums, int target) {\n    Map<Integer, Integer> seen = new HashMap<>();\n    for (int i = 0; i < nums.length; i++) {\n        int need = target - nums[i];\n        if (seen.containsKey(need)) {\n            return new int[] {seen.get(need), i};\n        }\n        seen.put(nums[i], i);\n    }\n    return new int[0];\n}"
    ]
  ],
  "javascript": [
    [
      "function square(value) {\n    return value * value;\n}",
      "function isEven(value) {\n    return value % 2 === 0;\n}"
    ],
    [
      "class Account {\n    constructor(balance) {\n        this.balance = balance;\n    }\n    deposit(amount) {\n        this.balance += amount;\n    }\n}",
      "class Counter {\n    count = 0;\n    increment() {\n        return ++this.count;\n    }\n}"
    ],
    [
      "function twoSum(nums, target) {\n    const seen = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const need = target - nums[i];\n        if (seen.has(need)) {\n            return [seen.get(need), i];\n        }\n        seen.set(nums[i], i);\n    }\n    return [];\n}",
      "function binarySearch(items, target) {\n    let low = 0, high = items.length - 1;\n    while (low <= high) {\n        const mid = Math.floor((low + high) / 2);\n        if (items[mid] === target) return mid;\n        if (items[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}"
    ]
  ],
  "python": [
    [
      "def square(value):\n    result = value * value\n    return result",
      "def is_even(value):\n    remainder = value % 2\n    return remainder == 0"
    ],
    [
      "class Account:\n    def __init__(self, balance):\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance += amount",
      "class Counter:\n    def __init__(self):\n        self.count = 0\n\n    def increment(self):\n        self.count += 1\n        return self.count"
    ],
    [
      "def binary_search(items, target):\n    low, high = 0, len(items) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if items[mid] == target:\n            return mid\n        if items[mid] < target:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1",
      "def two_sum(nums, target):\n    seen = {}\n    for i, value in enumerate(nums):\n        need = target - value\n        if need in seen:\n            return [seen[need], i]\n        seen[value] = i\n    return []"
    ]
  ],
  "sql": [
    [
      "SELECT id, name\nFROM accounts\nWHERE active = TRUE;",
      "SELECT name, balance\nFROM accounts\nORDER BY balance DESC;"
    ],
    [
      "CREATE TABLE accounts (\n    id INTEGER PRIMARY KEY,\n    name VARCHAR(80) NOT NULL,\n    balance DECIMAL(10, 2)\n);",
      "CREATE VIEW active_accounts AS\nSELECT id, name, balance\nFROM accounts\nWHERE active = TRUE;"
    ],
    [
      "WITH RECURSIVE sequence(n) AS (\n    SELECT 1\n    UNION ALL\n    SELECT n + 1\n    FROM sequence\n    WHERE n < 10\n)\nSELECT n FROM sequence;",
      "WITH ranked AS (\n    SELECT id, balance,\n        DENSE_RANK() OVER (\n            ORDER BY balance DESC\n        ) AS position\n    FROM accounts\n)\nSELECT id, balance FROM ranked\nWHERE position <= 3;"
    ]
  ],
  "typescript": [
    [
      "function square(value: number): number {\n    return value * value;\n}",
      "function greet(name: string): string {\n    return `Hello, ${name}`;\n}"
    ],
    [
      "interface Repository<T> {\n    findById(id: number): T | undefined;\n    save(value: T): void;\n}",
      "class Account {\n    constructor(private balance: number) {}\n    deposit(amount: number): void {\n        this.balance += amount;\n    }\n    getBalance(): number {\n        return this.balance;\n    }\n}"
    ],
    [
      "function binarySearch<T>(items: T[], target: T,\n    compare: (a: T, b: T) => number): number {\n    let low = 0, high = items.length - 1;\n    while (low <= high) {\n        const mid = Math.floor((low + high) / 2);\n        const result = compare(items[mid], target);\n        if (result === 0) return mid;\n        if (result < 0) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}",
      "function twoSum(nums: number[], target: number): number[] {\n    const seen = new Map<number, number>();\n    for (let i = 0; i < nums.length; i++) {\n        const need = target - nums[i];\n        const index = seen.get(need);\n        if (index !== undefined) return [index, i];\n        seen.set(nums[i], i);\n    }\n    return [];\n}"
    ]
  ]
};
export function initDeveloper(lang){
 const input=$('typing-input'),prompt=$('prompt'),editor=$('dev-editor'),assist=practiceInput(input),bestKey='typingmint.dev.best.v1.'+lang;
 let topic=0,duration=0,index=0,target='',started=0,finished=false,timer=null,exit=false,finalSeconds=0;
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const best=()=>Math.max(0,Number(read(bestKey,0))||0);
 function pool(){return topics[lang][topic]}
 function elapsed(){return finished?finalSeconds:started?Math.max(0,(performance.now()-started)/1000):0}
 function clock(n){n=Math.max(0,Math.ceil(n));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
 function stats(){const t=elapsed(),m=score(target,input.value,t);$('wpm').textContent=assist.assisted?'—':m.wpm+' WPM';$('accuracy').textContent=m.accuracy+'%';$('time').textContent=m.errors;$('dev-best').textContent=best()?best()+' WPM':'—';$('dev-countdown').textContent=duration?clock(duration-t):'Untimed';$('dev-clock').textContent=!started?'Start typing to begin':finished?'Finished':duration?'Timed practice':clock(t)+' elapsed';return m}
 function render(){const typed=Array.from(input.value),frag=document.createDocumentFragment();let offset=0;target.split('\n').forEach((line,i)=>{const row=document.createElement('div');row.className='dev-line';const num=document.createElement('span');num.className='dev-line-number';num.textContent=i+1;num.setAttribute('aria-hidden','true');const content=document.createElement('span');content.className='dev-line-text';const tokens=line.match(/"[^"]*"|'[^']*'|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|./g)||[];for(const token of tokens){const kind=/^(public|private|class|static|void|return|const|let|function|def|for|in|if|else|while|int|interface|number|string|SELECT|FROM|WHERE|GROUP|BY|ORDER|CREATE|TABLE|AS|OVER|DESC|PRIMARY|KEY)$/.test(token)?'keyword':/^["']/.test(token)?'string':/^\d/.test(token)?'number':'';for(const ch of token){const el=document.createElement('span');el.textContent=ch;el.className=(kind?'syntax-'+kind+' ':'')+(offset<typed.length?(typed[offset]===ch?'correct':'wrong'):offset===typed.length?'cursor':'');if(ch===' ')el.classList.add('dev-space');content.append(el);offset++;}}if(i<target.split('\n').length-1){const nl=document.createElement('span');nl.className='dev-newline '+(offset<typed.length?(typed[offset]==='\n'?'correct':'wrong'):offset===typed.length?'cursor':'');nl.textContent='↵';content.append(nl);offset++;}row.append(num,content);frag.append(row)});prompt.replaceChildren(frag);const cursor=prompt.querySelector('.cursor');if(cursor){const a=prompt.getBoundingClientRect(),b=cursor.getBoundingClientRect();if(b.bottom>a.bottom-12)prompt.scrollTop+=b.bottom-a.bottom+12;if(b.top<a.top+12)prompt.scrollTop+=b.top-a.top-12;}}
 function reset(next=false,focus=false){clearInterval(timer);started=0;finished=false;finalSeconds=0;exit=false;assist.reset();if(next)index++;target=pool()[index%pool().length];input.value='';input.disabled=false;$('end').disabled=true;$('result').hidden=true;prompt.scrollTop=0;render();stats();if(focus)input.focus();}
 function finish(){if(!started||finished)return;finalSeconds=duration?Math.min(duration,elapsed()):elapsed();finished=true;clearInterval(timer);const m=stats();input.disabled=true;$('end').disabled=true;$('result').hidden=false;$('result-text').textContent=m.wpm+' WPM · '+m.accuracy+'% accuracy · '+m.errors+' errors';if(assist.assisted){$('save-status').textContent='Assisted practice — not saved.';}else{const full=input.value.length>=target.length;if(full&&m.accuracy>=90&&m.wpm>best())write(bestKey,m.wpm);const history=read('typingmint.history.v1',[]);write('typingmint.history.v1',[historyEntry(lang,Math.round(finalSeconds),m),...(Array.isArray(history)?history:[])].slice(0,100));trackCompletion(lang,finalSeconds,m);$('save-status').textContent='Practice result saved on this device.';}stats();$('restart').focus();}
 function handle(){if(finished)return;const normalized=normalize(input.value).slice(0,target.length);if(input.value!==normalized)input.value=normalized;if(!started&&input.value){started=performance.now();$('end').disabled=false;timer=setInterval(()=>{if(duration&&elapsed()>=duration)finish();else stats()},100);}render();stats();if(started&&input.value.length>=target.length)finish();}
 input.addEventListener('input',e=>{if(!e.isComposing)handle()});input.addEventListener('compositionend',handle);
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){exit=true;return;}if(e.key==='Tab'&&!e.shiftKey&&!exit){e.preventDefault();input.setRangeText('    ',input.selectionStart,input.selectionEnd,'end');handle();}exit=false;});
 $('same').onclick=()=>reset(false,true);$('restart').onclick=()=>reset(true,true);$('end').onclick=finish;
 for(const [attr,set] of [['devTimer',v=>duration=Number(v)],['devTopic',v=>{topic=Number(v);index=0}]]){const buttons=[...document.querySelectorAll(attr==='devTimer'?'[data-dev-timer]':'[data-dev-topic]')];for(const b of buttons)b.onclick=()=>{if(b.getAttribute('aria-pressed')==='true')return;if(started&&!finished&&!confirm('Change settings and restart?'))return;set(b.dataset[attr]);for(const x of buttons)x.setAttribute('aria-pressed',String(x===b));reset();};}
 $('dev-whitespace').checked=read('typingmint.dev.whitespace',false)===true;function dots(){editor.classList.toggle('show-whitespace',$('dev-whitespace').checked)}$('dev-whitespace').onchange=()=>{write('typingmint.dev.whitespace',$('dev-whitespace').checked);dots()};dots();
 const theme=$('dev-theme');function applyTheme(dark){editor.dataset.editorTheme=dark?'dark':'light';theme.setAttribute('aria-pressed',String(dark));}applyTheme(read('typingmint.dev.dark.v1',false)===true);theme.onclick=()=>{const dark=editor.dataset.editorTheme!=='dark';applyTheme(dark);write('typingmint.dev.dark.v1',dark);};
 window.addEventListener('pagehide',()=>clearInterval(timer));reset();
}
