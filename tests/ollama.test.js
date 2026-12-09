import test from 'node:test';
import assert from 'node:assert/strict';
import {aiJSON,configured} from '../server/ai.js';
test('local provider sends structured schema and needs no API key',async()=>{
 const saved={...process.env};const original=global.fetch;
 try{process.env.AI_PROVIDER='ollama';process.env.AI_MODEL='test-model';delete process.env.OPENAI_API_KEY;
 assert.equal(configured(),true);
 global.fetch=async(url,opts)=>{assert.equal(url,'http://127.0.0.1:11434/api/chat');const body=JSON.parse(opts.body);assert.equal(body.model,'test-model');assert.equal(body.stream,false);assert.deepEqual(body.format,{type:'object'});return {ok:true,json:async()=>({done:true,message:{content:'{"verdict":"correct"}'}})};};
 assert.deepEqual(await aiJSON('grade','source',{type:'object'}),{verdict:'correct'});
 }finally{global.fetch=original;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);}
});
test('local provider rejects unsupported images and incomplete responses',async()=>{
 const provider=process.env.AI_PROVIDER;const original=global.fetch;process.env.AI_PROVIDER='ollama';
 try{await assert.rejects(aiJSON('read',[],{}),/text PDFs only/);global.fetch=async()=>({ok:true,json:async()=>({done:true,done_reason:'length',message:{content:'{}'}})});await assert.rejects(aiJSON('grade','text',{}),/incomplete/);
 }finally{global.fetch=original;if(provider===undefined)delete process.env.AI_PROVIDER;else process.env.AI_PROVIDER=provider;}
});
