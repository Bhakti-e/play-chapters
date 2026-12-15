import {bank,language} from './chapter.js';
import {publicQuestion,rewardFor,normalise} from './rules.js';
let game;
async function read(file,report){
 const pages=[];
 let worker,doc,task,locked=false;
 async function scan(image,page){
  report('Reading printed text on page '+page);
  if(!worker){
   const {createWorker}=await import('tesseract.js');
   const base=new URL('./ocr/',location.href).href;
   worker=await createWorker(['eng','hin','kan'],1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false});
  }
  let {data}=await worker.recognize(image);
  // Use multilingual recognition for detection, then read in just that script.
  if(!locked&&data.confidence>=55&&(data.text.match(/\p{L}/gu)||[]).length>=40){
   const code=language(data.text);
   await worker.reinitialize({en:'eng',hi:'hin',kn:'kan'}[code]);
   locked=true;
   if(code==='en'&&/[\u0900-\u097f\u0c80-\u0cff]/u.test(data.text)){
    const retry=await worker.recognize(image);
    if(retry.data.confidence>=55)data=retry.data;
   }
  }
  if(data.confidence>=55&&data.text.trim())pages.push({text:data.text,page,ocr:true});
 }
 try{
  if(/\.pdf$/i.test(file.name)){
   const pdf=await import('pdfjs-dist/build/pdf.mjs');
   pdf.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
   task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,maxImageSize:16000000});doc=await task.promise;
   if(doc.numPages>80)throw Error('Choose a chapter of up to 80 pages.');
   let scans=0;
   for(let page=1;page<=doc.numPages;page++){
    report('Reading page '+page+' of '+doc.numPages);
    const p=await doc.getPage(page),text=(await p.getTextContent()).items.map(i=>(i.str||'')+(i.hasEOL?'\n':'')).join('').trim();
    if(/[\p{L}]/u.test(text))pages.push({page,text});
    else{
     if(++scans>12)throw Error('Choose up to 12 scanned pages.');
     const v=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(3,1800/Math.max(v.width,v.height))});
     const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
     await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;await scan(canvas,page);
    }
    p.cleanup();
   }
  }else if(/\.docx$/i.test(file.name)){
   const {unzipSync,strFromU8}=await import('fflate');
   const xml=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:e=>e.name==='word/document.xml'&&e.originalSize<8000000})['word/document.xml'];
   if(!xml)throw Error('Save this Word document as a text PDF.');
   const d=new DOMParser().parseFromString(strFromU8(xml),'application/xml');
   const text=[...d.getElementsByTagNameNS('*','p')].map(p=>p.textContent).join('\n');
   pages.push({page:1,text,word:true});
  }else if(/\.(jpeg|jpg|png)$/i.test(file.name))await scan(file,1);
  else throw Error('Choose PDF, DOCX, PNG or JPG. Convert legacy DOC to DOCX.');
 }finally{await worker?.terminate();await task?.destroy()}
 return pages;
}
export async function prepareLocal(file,report){
 const pages=await read(file,report);
 if(pages.reduce((n,p)=>n+p.text.length,0)>350000)throw Error('Split the book into shorter chapters.');
 const questions=bank(pages);
 if(!questions.length)throw Error('No usable sentences found. Try a sharper scan or a text PDF with complete sentences.');
 game={questions,index:0,attempt:0,session:crypto.randomUUID()};
 return {session:game.session,pages:pages.length,word:pages[0].word,count:questions.length,ocrPages:pages.filter(p=>p.ocr).length,languages:[...new Set(questions.map(q=>q.language))]};
}
export function localApi(path,body,method){
 if(method==='DELETE'){game=null;return}
 if(!game||body.session!==game.session)throw Error('Reload your chapter.');
 const q=game.questions[game.index];
 if(path==='challenge'){
  if(!q)return {complete:true};
  if(!game.active){game.attempt++;game.active=true;game.deadline=0}
  return {attempt:game.attempt,question:publicQuestion(q)};
 }
 if(!game.active||game.attempt!==body.attempt)return {status:'used'};
 if(path==='start')return {deadline:game.deadline||=Date.now()+60000,serverNow:Date.now()};
 if(path==='abandon'){game.active=false;game.index++;return {status:'abandoned'}}
 if(path!=='answer'||!game.deadline)throw Error('Open a note first.');
 game.active=false;game.index++;
 if(Date.now()>game.deadline)return {status:'timeout'};
 const correct=q.kind==='mcq'?body.choice===q.correctIndex:normalise(body.answer||'').replace(/[.!?।]+$/,'')===normalise(q.expected);
 return {status:correct?'correct':'incorrect',reward:correct?rewardFor(q.difficulty):null,page:q.page};
}
