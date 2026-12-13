import {rerank} from './semantic.js';
import {chapterLanguage,prepareBank,freshQuestion} from './bank.js';
import {gradeAnswer} from './verification.js';
import express from 'express';import multer from 'multer';import {randomUUID} from 'node:crypto';import {readChapter} from './read.js';import {indexChapter} from './retrieve.js';
import {scriptMatches} from '../src/rules.js';import {SessionStore} from './sessions.js';import {configured} from './ai.js';
const app=express(),store=new SessionStore(),upload=multer({storage:multer.memoryStorage(),limits:{fileSize:12*1024*1024,files:1}});let generating=0;
app.disable('x-powered-by');app.use(express.json({limit:'32kb'}));
const allowedOrigins=new Set((process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean));
app.use((req,res,next)=>{
 res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');
 const origin=req.headers.origin;
 if(origin){let same=false;try{same=new URL(origin).host===req.headers.host;}catch{return res.sendStatus(403);}
  if(!same&&!allowedOrigins.has(origin))return res.status(403).json({error:'Cross-origin request rejected.'});
  if(allowedOrigins.has(origin)){res.set('Access-Control-Allow-Origin',origin);res.vary('Origin');res.set('Access-Control-Allow-Headers','Content-Type');res.set('Access-Control-Allow-Methods','GET,POST,DELETE,OPTIONS');}
 }
 if(req.method==='OPTIONS')return res.sendStatus(204);next();
});
if(process.env.WEBSITE_DIR)app.use(express.static(process.env.WEBSITE_DIR));
app.get('/api/health',(req,res)=>res.json({ok:true,aiConfigured:configured(),retriever:process.env.RETRIEVER==='e5'?'bm25+e5':'bm25',ocr:['eng','hin','kan']}));
app.post('/api/study',upload.single('document'),async(req,res,next)=>{try{
 if(!configured())return res.status(503).json({error:'The study AI is not connected yet. No generic questions will be substituted.'});
 if(req.body.consent!=='yes')return res.status(400).json({error:'Confirm document processing before uploading.'});
 if(!req.file)return res.status(400).json({error:'Choose a PDF, image or Word document.'});if(generating>=2)return res.status(429).json({error:'Document processing is busy. Please try again shortly.'});
 const buffer=req.file.buffer;
 if(req.body.background!=='yes')return res.json(await prepare(buffer,()=>{}));
 const id=randomUUID(), job={stage:'Reading your document'};
 jobs.set(id,job);
 res.status(202).json({job:id,stage:job.stage});
 prepare(buffer,stage=>{job.stage=stage;})
  .then(result=>{job.result=result;})
  .catch(err=>{
   job.status=err.status||500;
   job.error=err.status?err.message:'Could not process this document. Try a shorter section or export it as a text PDF.';
   console.warn('Preparation failed:',job.stage,job.status);
  })
  .finally(()=>setTimeout(()=>jobs.delete(id),15*60*1000).unref());
 }catch(e){next(e);}});
const jobs=new Map();
app.post('/api/study/status',(req,res)=>{
 const job=jobs.get(req.body?.job);
 if(!job)return res.status(404).json({error:'Preparation expired. Please upload the chapter again.'});
 if(job.error)return res.status(job.status).json({error:job.error});
 if(job.result)return res.json(job.result);
 res.status(202).json({stage:job.stage});
});
async function prepare(buffer,report){
 generating++;
 try{
  const pages=await readChapter(buffer,report);
  report('Finding relevant passages');
  const index=indexChapter(pages);
  const passages=await index.select(process.env.RETRIEVER==='e5'?rerank:null);
  const safe=(await prepareBank(index,passages,report,undefined,chapterLanguage(pages),pages)).map(q=>({...freshQuestion(q),id:randomUUID()}));
  if(!safe.length)throw Object.assign(new Error('Text extracted, but no question passed the source and answer checks. Try a clearer page with complete sentences.'),{status:422});
  return {session:store.create(safe),word:Boolean(pages[0].word),count:safe.length,pages:pages.length,ocrPages:pages.filter(p=>p.ocr).length,languages:[...new Set(safe.map(q=>q.language))]};
 }finally{generating--;}
}
app.post('/api/challenge',(req,res,next)=>{try{res.json(store.next(req.body.session)||{complete:true});}catch(e){next(e);}});
app.post('/api/abandon',(req,res,next)=>{try{const a=store.active(req.body.session,req.body.attempt);if(a.busy)return res.status(409).json({error:'Answer is still being checked.'});a.done=true;res.json({status:'abandoned'});}catch(e){next(e);}});
app.post('/api/start',(req,res,next)=>{try{res.json({deadline:store.start(req.body.session,req.body.attempt),serverNow:Date.now()});}catch(e){next(e);}});
app.post('/api/answer',async(req,res,next)=>{let a;try{
 const c=store.claim(req.body.session,req.body.attempt);if(c.status!=='ok')return res.json(c);a=c.a;
 let correct=false;
 if(a.q.kind==='mcq'){if(!Number.isInteger(req.body.choice)||req.body.choice<0||req.body.choice>3){store.retry(a);return res.status(400).json({error:'Choose one answer.'});}correct=req.body.choice===a.q.correctIndex;}
 else{const answer=String(req.body.answer||'').trim();if(!answer||answer.length>5000)return res.json(store.retry(a));
 if(a.q.kind==='spoken'&&!scriptMatches(answer,a.q.language))return res.json({...store.retry(a),reason:'Please answer in the language shown on the note.'});
 const verdict=await gradeAnswer(a.q,answer);
 if(!['correct','incorrect'].includes(verdict))return res.json({...store.retry(a),reason:'The answer could not be assessed confidently. Please try again.'});correct=verdict==='correct';}
 res.json(store.finish(a,correct));
 }catch(e){if(a)store.retry(a);next(e);}});
app.delete('/api/study/:id',(req,res)=>{store.items.delete(req.params.id);res.json({deleted:true});});
app.use((err,req,res,next)=>{console.error(err.name,err.status||500);res.status(err.status|| (err.code==='LIMIT_FILE_SIZE'?413:500)).json({error:err.code==='LIMIT_FILE_SIZE'?'Please upload a file smaller than 12 MB.':err.message||'Something went wrong. Please retry.'});});
setInterval(()=>store.purge(),60000).unref();app.listen(Number(process.env.PORT||8787),process.env.HOST||'127.0.0.1',()=>console.log('Study backend: http://127.0.0.1:'+Number(process.env.PORT||8787)+'; AI configured:',configured()));
