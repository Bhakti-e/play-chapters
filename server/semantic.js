import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
export function rerank(payload){
 return new Promise((resolve,reject)=>{
  const fail=()=>reject(Object.assign(new Error('Local E5 retrieval failed. Check the model installation or switch to BM25.'),{status:503}));
  const child=spawn(process.env.E5_PYTHON||'python',[fileURLToPath(new URL('../scripts/semantic.py',import.meta.url))],{timeout:120000,windowsHide:true,stdio:['pipe','pipe','ignore']});
  let out='';
  child.stdout.on('data',x=>{out+=x;});
  child.on('error',fail);child.stdin.on('error',fail);
  child.on('close',code=>{
   if(code!==0)return fail();
   try{
    const ids=JSON.parse(out);
    if(!Array.isArray(ids)||ids.length!==payload.groups.length||!ids.every((id,i)=>payload.groups[i].includes(id)))return fail();
    resolve(ids);
   }catch{fail();}
  });
  child.stdin.end(JSON.stringify(payload));
 });
}
