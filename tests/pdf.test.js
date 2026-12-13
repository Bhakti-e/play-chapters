import test from 'node:test';import assert from 'node:assert/strict';import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {readChapter} from '../server/read.js';
import {sourceValid} from '../src/rules.js';
function pdfBuffer(text){
 const stream=`BT /F1 12 Tf 30 150 Td (${text}) Tj ET`;
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
 const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 6\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
 return Buffer.from(pdf);
}
test('tiny files retain a complete short fact but fragments are not proof',async()=>{
 const text='Mars is red.';
 const file=pdfBuffer(text);
 assert.ok(file.length<1024);
 const pages=await readChapter(file);
 assert.deepEqual(pages,[{page:1,text,ocr:false}]);
 const q={language:'en',page:1,difficulty:5,kind:'written',prompt:'What colour is Mars?',expected:'red',excerpt:text};
 assert.ok(sourceValid(q,pages));
 assert.ok(!sourceValid({...q,excerpt:'red'},pages));
 assert.ok(!sourceValid({...q,excerpt:''},pages));
 await assert.rejects(readChapter(Buffer.alloc(0)),/empty/);
});
test('patched PDF parser extracts a text chapter',async()=>{
 const text='Roots absorb water. Leaves use sunlight for photosynthesis.';
 const task=getDocument({data:new Uint8Array(pdfBuffer(text)),isEvalSupported:false,useSystemFonts:true});const doc=await task.promise;
 try{assert.equal(doc.numPages,1);const page=await doc.getPage(1);const content=await page.getTextContent();assert.equal(content.items.map(i=>i.str).join(' '),text);}finally{await task.destroy();}
});

import {linearQuestions,studyGuide} from '../server/subjects.js';
import {prepareBank,freshQuestion} from '../server/bank.js';
import {indexChapter} from '../server/retrieve.js';
import {SessionStore} from '../server/sessions.js';
test('math PDF gives a verified root and the shuffled key controls rewards',async()=>{
 const pages=await readChapter(pdfBuffer('Solve: 3x + 7 = 22'));
 const [question]=await prepareBank(indexChapter(pages),pages,()=>{},()=>assert.fail('should use substitution'));
 assert.equal(question.expected,'5');
 for(const choice of ['6','5']){
  const q=freshQuestion(question),store=new SessionStore(),s=store.create([q]),{attempt}=store.next(s);
  store.start(s,attempt);
  const {a}=store.claim(s,attempt);
  assert.equal(!!store.finish(a,q.options.indexOf(choice)===a.q.correctIndex).reward,choice==='5');
 }
});
test('avoid solving fragments, uncertain scans, fractional and invalid equations',()=>{
 for(const text of ['0x + 1 = 1','2x + 1 = 8','if 2x + 1 = 7 then','2x + 1 = 7.5','x² + 2x + 1 = 9']){
  assert.deepEqual(linearQuestions([{text}],'en'),[]);
 }
 assert.deepEqual(linearQuestions([{text:'2x + 1 = 7',ocr:true}],'en'),[]);
 assert.equal(linearQuestions([{text:'−2x − 1 = 7'}],'en')[0].expected,'-4');
});
test('instructions adapt across subjects without excluding unfamiliar books',()=>{
 for(const [text,guide] of [['A cell divides','Science:'],['Monsoon rainfall','Geography:'],['A treaty in 1919','History:'],['A Python loop','Computing:'],['A poem','self-contained']]){
  assert.ok(studyGuide([{text}]).includes(guide));
 }
});
