import test from 'node:test';import assert from 'node:assert/strict';import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
test('patched PDF parser extracts a text chapter',async()=>{
 const text='Roots absorb water. Leaves use sunlight for photosynthesis.';
 const stream=`BT /F1 12 Tf 30 150 Td (${text}) Tj ET`;
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
 const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 6\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
 const task=getDocument({data:new Uint8Array(Buffer.from(pdf)),isEvalSupported:false,useSystemFonts:true});const doc=await task.promise;
 try{assert.equal(doc.numPages,1);const page=await doc.getPage(1);const content=await page.getTextContent();assert.equal(content.items.map(i=>i.str).join(' '),text);}finally{await task.destroy();}
});
