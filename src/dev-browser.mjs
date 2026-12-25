import {source,result} from './dev-harness.mjs';
// The iframe has a unique opaque origin. Its disposable worker inherits the network-denying CSP.
const frameScript=`onmessage=({data,ports})=>{
 const port=ports[0];
 const url=URL.createObjectURL(new Blob([data],{type:'text/javascript'}));
 const worker=new Worker(url);
 function end(error){worker.terminate();URL.revokeObjectURL(url);port.postMessage({error})}
 worker.onmessage=e=>{if(e.data===null)end('');else if(typeof e.data==='string')port.postMessage(e.data.slice(0,20000))};
 worker.onerror=e=>end('main.js:'+e.lineno+' '+e.message);
 setTimeout(()=>end('Time limit exceeded'),2500);
}`;
export async function browserRun(s,code){
 let program=source(s,code);
 if(s.language==='typescript'){
  const ts=(await import('https://cdn.jsdelivr.net/npm/typescript@5.8.3/+esm')).default;
  const out=ts.transpileModule(program,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022}});
  const d=out.diagnostics?.[0];
  if(d)throw Error('main.ts:'+(d.file.getLineAndCharacterOfPosition(d.start).line+1)+' '+d.messageText);
  program=out.outputText;
 }
 const frame=document.createElement('iframe'),start=performance.now(),channel=new MessageChannel();
 frame.hidden=true;frame.sandbox='allow-scripts';
 return new Promise((resolve,reject)=>{
  let stdout='',done=false;
  const timer=setTimeout(()=>finish('Time limit exceeded'),3500);
  function finish(error){
   if(done)return;done=true;clearTimeout(timer);channel.port1.close();frame.remove();
   resolve(result(s,stdout,error,error?1:0,Math.round(performance.now()-start)));
  }
  channel.port1.onmessage=({data})=>{
   if(typeof data!=='string')return finish(data.error);
   stdout+=data+'\n';if(stdout.length>20000){stdout=stdout.slice(0,20000);finish('Output limit exceeded')}
  };
  frame.onload=()=>frame.contentWindow.postMessage('console.log=(...args)=>postMessage(args.join(" ").slice(0,20000));'+program+'\npostMessage(null);','*',[channel.port2]);
  frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; connect-src 'none'"><script>${frameScript}</script>`;
  document.body.append(frame);
 });
}
