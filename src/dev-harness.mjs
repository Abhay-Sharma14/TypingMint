export function source(s,code){
 const {language:l,key:k,entryPoint:f,testCases:cases}=s;
 const args=JSON.stringify(cases.map(c=>c.arg));
 if(l==='sql')return `import sqlite3,json
db=sqlite3.connect(':memory:')
db.executescript(${JSON.stringify(s.sqlSetup)})
q=db.execute(${JSON.stringify(code)})
${s.probe?'q=db.execute('+JSON.stringify(s.probe)+')':''}
print(json.dumps([[x[0] for x in q.description],q.fetchmany(101)]))`;
 if(l==='python')return code+`
import json
def check(x):
    ${k==='account'?'a=Account(0); a.deposit(x); return a.balance':k==='counter'?'a=Counter(); return [a.increment() for _ in range(x)][-1]':'return '+f+'('+({binarysearch:'[1,3,5],',twosum:'[2,7,11],'}[k]||'')+'x)'}
print(json.dumps([check(x) for x in ${args}]))`;
 if(l==='java')return `import java.util.*; public class Main {
${code}
Object check(int x){
${k==='repository'?'Repository<Integer> r=new Repository<Integer>(){int v; public void save(Integer a){v=a;} public Integer findById(int id){return v;}}; r.save(x); return r.findById(0);':k==='account'?'Account a=new Account(); a.deposit(x); return a.getBalance();':k==='twosum'?'return Arrays.toString(twoSum(new int[]{2,7,11},x));':k==='binarysearch'?'return binarySearch(new int[]{1,3,5},x);':'return '+f+'(x);'}
}
public static void main(String[] args){StringJoiner j=new StringJoiner(",", "[", "]"); for(int x:new int[]{${cases.map(c=>c.arg).join(',')}})j.add(String.valueOf(new Main().check(x)));System.out.println(j);}
}`;
 const body={account:'const a=new Account(0);a.deposit(x);return '+(l==='typescript'?'a.getBalance()':'a.balance'),counter:'const a=new Counter();return Array.from({length:x},()=>a.increment()).pop()',repository:'let v=0;const r:Repository<number>={save(y){v=y},findById(){return v}};r.save(x);return r.findById(0)',binarysearch:'return binarySearch([1,3,5],x'+(l==='typescript'?',(a,b)=>a-b':'')+')',twosum:'return twoSum([2,7,11],x)'}[k]||'return '+f+'(x)';
 return code+'\nconsole.log(JSON.stringify('+args+'.map(x=>{'+body+'})));';
}
export function result(s,stdout,stderr,exitCode,timeMs){
 const lines=stdout.trimEnd().split('\n');let values=[];
 if(!exitCode)try{values=JSON.parse(lines.at(-1));if(!Array.isArray(values))throw Error();}catch{stderr+=' Missing test output.';exitCode=1;values=[]}
 const tests=s.testCases.map(({name,expected},i)=>({name,expected,actual:values[i]??null,passed:!exitCode&&JSON.stringify(expected)===JSON.stringify(values[i])}));
 const line=Number(stderr.match(/(?:Main.java:|line |\.js:|\.ts:|:\d+:)(\d+)/)?.[1]);
 return {stdout,stderr,exitCode,timeMs,sandboxed:true,tests,errorLine:line?Math.max(1,line-(s.language==='java'?1:0)):undefined};
}
