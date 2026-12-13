import {getDocument,OPS} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {createCanvas} from '@napi-rs/canvas';
import {createWorker} from 'tesseract.js';
import {createRequire} from 'node:module';
import {copyFile,mkdtemp,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const require=createRequire(import.meta.url);
const fail=message=>Object.assign(new Error(message),{status:422});
const readable=text=>/[\p{L}\p{N}]/u.test(text);
export async function readChapter(buf,report=()=>{}){
 if(buf[0]===80&&buf[1]===75||buf.subarray(0,8).toString('hex')==='d0cf11e0a1b11ae1')return (await import('./word.js')).wordPages(buf);
 if(!buf.length)throw fail('The selected file is empty. Choose a saved copy with study content.');
 const pages=[];let worker,folder,task,scans=0;
 async function scan(image,page){
  if(++scans>12)throw fail('Split the chapter into files with at most 12 scanned pages each.');
  if(!worker){
   folder=await mkdtemp(join(tmpdir(),'chapter-ocr-'));
   const languages=['eng','hin','kan'];
   for(const lang of languages){
    const base=dirname(require.resolve('@tesseract.js-data/'+lang));
    const name=lang+'.traineddata.gz';
    await copyFile(join(base,'4.0.0_best_int',name),join(folder,name));
   }
   worker=await createWorker(languages,1,{langPath:folder,cacheMethod:'none',errorHandler:()=>{}});
  }
  const {data}=await worker.recognize(image);
  if(!readable(data.text)||!(data.confidence>=55)){
   if(task)return; // Ignore blank or low-confidence pages, never quiz on their OCR.
   throw fail('Page '+page+' is unclear. Please upload a sharper scan or a text PDF.');
  }
  pages.push({page,text:data.text.trim(),ocr:true});
 }
 try{
  if(buf.subarray(0,5).toString()==='%PDF-'){
   task=getDocument({data:new Uint8Array(buf),isEvalSupported:false,useSystemFonts:true,maxImageSize:16000000});
   const doc=await task.promise;
   if(doc.numPages>80)throw fail('Please split the document into chapters of up to 80 pages.');
   for(let page=1;page<=doc.numPages;page++){
    report('Reading page '+page+' of '+doc.numPages);
    const p=await doc.getPage(page);
    const text=(await p.getTextContent()).items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('').trim();
    // A scanned page can have just a selectable page number or header.
    const hasScan=text.length<40&&(await p.getOperatorList()).fnArray.some(
     op=>op===OPS.paintImageXObject||op===OPS.paintInlineImageXObject);
    if(hasScan||!readable(text)){
     if(!hasScan&&!(await p.getOperatorList()).fnArray.length){p.cleanup();continue;}
     const before=pages.length;
     const v=p.getViewport({scale:1});
     const viewport=p.getViewport({scale:Math.min(3,2400/Math.max(v.width,v.height))});
     const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
     await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
     report('Recognising text on page '+page+' of '+doc.numPages);
     await scan(canvas.toBuffer('image/png'),page);
     if(before===pages.length&&/\p{L}/u.test(text))pages.push({page,text,ocr:false});
    }else pages.push({page,text,ocr:false});
    p.cleanup();
   }
  }else if(buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||buf.subarray(0,3).equals(Buffer.from([255,216,255])))await scan(buf,1);
  else throw fail('Choose a PDF, PNG, JPEG, DOC or DOCX.');
  if(!pages.length)throw fail('No readable text found. Try a clearer scan or a text PDF.');
  if(pages.reduce((n,p)=>n+p.text.length,0)>350000)throw fail('Use a shorter chapter with readable text.');
  return pages;
 }finally{
  await Promise.allSettled([worker?.terminate(),task?.destroy()]);
  if(folder)await rm(folder,{recursive:true,force:true});
 }
}
