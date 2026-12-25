export const topics={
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
const names={java:'Main.java',javascript:'main.js',typescript:'main.ts',python:'main.py',sql:'query.sql'};
const seed="CREATE TABLE accounts(id INTEGER PRIMARY KEY,name TEXT,balance INTEGER,active INTEGER); INSERT INTO accounts VALUES(1,'Asha',20,1),(2,'Ben',50,0),(3,'Chen',30,1),(4,'Dev',10,0);";
const queries=[
 [['id','name'],[[1,'Asha'],[3,'Chen']]],
 [['name','balance'],[['Ben',50],['Chen',30],['Asha',20],['Dev',10]]],
 [['name','type'],[['id','INTEGER'],['name','VARCHAR(80)'],['balance','DECIMAL(10, 2)']],"SELECT name,type FROM pragma_table_info('accounts')"],
 [['id','name','balance'],[[1,'Asha',20],[3,'Chen',30]],'SELECT * FROM active_accounts ORDER BY id'],
 [['n'],Array.from({length:10},(_,i)=>[i+1])],
 [['id','balance'],[[2,50],[3,30],[1,20]]]
];
export function snippet(language,t,i){
 const targetCode=topics[language][t][i],n=t*2+i;
 const entryPoint=language==='sql'?'query':targetCode.match(/(?:function |def |class |interface |int(?:\[\])? |boolean )(\w+)/)[1];
 const cases={
 square:[[4,16],[0,0]],iseven:[[4,true],[3,false]],greet:[['Ada','Hello, Ada'],['Jo','Hello, Jo']],
 account:[[5,5],[12,12]],counter:[[1,1],[3,3]],repository:[[1,1],[2,2]],
 binarysearch:[[3,1],[7,-1]],twosum:[[9,[0,1]],[12,[]]]
 };
 const key=entryPoint.toLowerCase().replaceAll('_','');
 const [columns,rows,probe]=queries[n];
 const testCases=key==='query'?[{name:'Columns',expected:columns},{name:'Rows',expected:rows}]:cases[key].map(([arg,expected])=>({name:entryPoint+' · '+arg,arg,expected}));
 return {id:language+'-'+n,language,topic:['Basics',language==='sql'?'Schema & Views':'OOP & Classes','Algorithms'][t],difficulty:['Easy','Intermediate','Advanced'][t],filename:names[language],targetCode,entryPoint,key,testCases,sqlSetup:key==='query'&&n!==2?seed:'',probe,expectedOutputSummary:testCases.map(x=>JSON.stringify(x.expected)).join(', '),isFreePreview:t===0};
}
export const catalog=Object.keys(topics).flatMap(l=>topics[l].flatMap((r,t)=>r.map((_,i)=>snippet(l,t,i))));
