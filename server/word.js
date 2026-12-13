import yauzl from 'yauzl';
import {SaxesParser} from 'saxes';
import WordExtractor from 'word-extractor';
function xmlBody(buf){
 return new Promise((resolve,reject)=>{
  yauzl.fromBuffer(buf,{lazyEntries:true},(error,zip)=>{
   if(error)return reject(error);
   let count=0;
   const fail=e=>{zip.close();reject(e);};
   zip.on('error',fail);
   zip.on('end',()=>reject(new Error('Missing Word document')));
   zip.on('entry',entry=>{
    if(++count>3000)return fail(new Error('Too many entries'));
    if(entry.fileName!=='word/document.xml')return zip.readEntry();
    if(entry.uncompressedSize>8*1024*1024||entry.isEncrypted())return fail(new Error('Invalid document'));
    zip.openReadStream(entry,(err,stream)=>{
     if(err)return fail(err);
     const parts=[];let size=0;
     stream.on('error',fail);
     stream.on('data',chunk=>{size+=chunk.length;if(size>8388608)return stream.destroy(new Error('Document too large'));parts.push(chunk);});
     stream.on('end',()=>{zip.close();resolve(Buffer.concat(parts).toString('utf8'));});
    });
   });
   zip.readEntry();
  });
 });
}
export async function wordPages(buf){
 try{
  let text='';
  if(buf[0]===0xd0)text=(await new WordExtractor().extract(buf)).getBody();
  else{
   const parser=new SaxesParser({xmlns:true});let inside=false;
   parser.on('doctype',()=>{throw new Error('Unsupported XML');});
   parser.on('opentag',t=>{if(t.local==='t')inside=true;if(['tab','br'].includes(t.local))text+=' ';});
   parser.on('text',s=>{if(inside)text+=s;});
   parser.on('closetag',t=>{if(t.local==='t')inside=false;if(t.local==='p')text+='\n';});
   parser.write(await xmlBody(buf)).close();
  }
  text=text.replace(/\s+/gu,' ').trim();
  if(!/[\p{L}\p{N}]/u.test(text)||text.length>350000)throw new Error('Length');
  return [{page:1,text,ocr:false,word:true}];
 }catch{throw Object.assign(new Error('Cannot read this Word file. Use an unlocked DOC or DOCX with body text, or export it as a PDF.'),{status:422});}
}
