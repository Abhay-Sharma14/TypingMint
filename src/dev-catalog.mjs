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

// One more practical exercise per topic and language.
const extra={
 java:['String label(String name) {\n    return name.trim().toUpperCase();\n}', 'record Order(long id, int amount) {\n    boolean isPaid() { return amount > 0; }\n}', 'int sum(int[] values) {\n    return Arrays.stream(values).sum();\n}'],
 javascript:['const names = users.map(user => user.name);','class Cart {\n    items = [];\n    add(item) { this.items.push(item); }\n}', 'const unique = values => [...new Set(values)];'],
 python:['names = [user.name for user in users if user.active]', 'class Task:\n    def __init__(self, title):\n        self.title = title', 'def frequencies(items):\n    counts = {}\n    for item in items:\n        counts[item] = counts.get(item, 0) + 1\n    return counts'],
 sql:['SELECT COUNT(*) AS total\nFROM orders\nWHERE amount > 0;', 'CREATE INDEX orders_by_date\nON orders (created_at);', 'SELECT customer_id, SUM(amount) AS total\nFROM orders\nGROUP BY customer_id\nHAVING SUM(amount) > 100;'],
 typescript:['const double = (n: number): number => n * 2;', 'type User = {\n    id: number;\n    email: string;\n};', 'function first<T>(items: T[]): T | undefined {\n    return items[0];\n}']
};
for(const [lang,items] of Object.entries(extra))items.forEach((code,i)=>topics[lang][i].push(code));

export function codeMistakes(target,typed){
 const counts={Indentation:0,Spacing:0,'Line breaks':0,Brackets:0,Symbols:0,'Letters and digits':0};
 let first='';
 for(let i=0;i<Math.min(target.length,typed.length);i++){
  const c=target[i];
  if(c===typed[i])continue;
  const line=target.slice(0,i).split('\n');
  const group=c==='\n'?'Line breaks':c===' '?(!line.at(-1).trim()?'Indentation':'Spacing'):'(){}[]'.includes(c)?'Brackets':/[a-z0-9]/i.test(c)?'Letters and digits':'Symbols';
  counts[group]++;
  const label=x=>x===' '?'space':x==='\n'?'Enter':x;
  if(!first)first='Line '+line.length+', column '+(line.at(-1).length+1)+' · Expected “'+label(c)+'”, typed “'+label(typed[i])+'”.';
 }
 return [Object.entries(counts).filter(([,n])=>n).map(([k,n])=>k+' '+n).join(' · '),first].filter(Boolean).join(' — ')||'No mismatches in the code you typed.';
}
