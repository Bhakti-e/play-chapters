import test from 'node:test';
import assert from 'node:assert/strict';
import {indexChapter} from '../server/retrieve.js';
import {readChapter} from '../server/read.js';
import {createCanvas} from '@napi-rs/canvas';
import {sourceValid} from '../src/rules.js';
test('retrieval spans a book, isolates uploads and checks later chunks on the same page',()=>{
 const pages=Array.from({length:30},(_,i)=>({page:i+1,text:'A long lesson on geology. '.repeat(50)}));
 pages[29].text+='Chlorophyll absorbs light during photosynthesis.';
 const idx=indexChapter(pages);
 assert.equal(idx.search('chlorophyll')[0].page,30);
 assert.equal(idx.select().length,6);
 assert.equal(indexChapter(pages.slice(0,3)).search('chlorophyll').length,0);
 const q={page:30,excerpt:'Chlorophyll absorbs light during photosynthesis.',prompt:'Which pigment absorbs light?',language:'en',difficulty:6,expected:'Chlorophyll',kind:'spoken'};
 assert.ok(sourceValid(q,pages.concat(idx.evidence([q]))));
 assert.ok(sourceValid(q,[{page:30,text:'other'},...idx.evidence([q])]));
 assert.ok(!sourceValid({...q,page:1},pages));
});
test('OCR reads a real image and rejects a blank page',async()=>{
 const canvas=createCanvas(1300,300),ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,1300,300);
 await assert.rejects(readChapter(canvas.toBuffer('image/png')),/unclear/);
 ctx.fillStyle='black';ctx.font='42px sans-serif';
 ctx.fillText('Roots absorb water from the soil.',40,100);
 ctx.fillText('Leaves use sunlight for photosynthesis.',40,175);
 const [p]=await readChapter(canvas.toBuffer('image/png'));
 assert.equal(p.ocr,true);assert.match(p.text,/roots absorb water/i);
});
test('image-only PDF is rendered and OCR keeps its original page',async()=>{
 const canvas=createCanvas(1200,300),ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,1200,300);
 ctx.fillStyle='black';ctx.font='42px sans-serif';
 ctx.fillText('Roots absorb water from the soil.',40,120);
 ctx.fillText('Leaves use sunlight for photosynthesis.',40,185);
 const jpeg=canvas.toBuffer('image/jpeg').toString('latin1');
 const stream='q 600 0 0 150 0 0 cm /Im0 Do Q';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 150] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',`<< /Type /XObject /Subtype /Image /Width 1200 /Height 300 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n${jpeg}\nendstream`,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let pdf='%PDF-1.4\n';const offsets=[];
 for(const obj of objects){offsets.push(pdf.length);pdf+=offsets.length+' 0 obj\n'+obj+'\nendobj\n';}
 const start=pdf.length;
 pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF';
 const [p]=await readChapter(Buffer.from(pdf,'latin1'));
 assert.equal(p.page,1);assert.equal(p.ocr,true);assert.match(p.text,/roots absorb water/i);
});
test('semantic reranker receives section-specific choices and returns original source pages',async()=>{
 const idx=indexChapter(Array.from({length:12},(_,i)=>({page:i+1,text:'The chlorophyll in green leaves absorbs sunlight.'})));
 const selected=await idx.select(async({groups})=>groups.map(g=>g.at(-1)));
 assert.deepEqual(selected.map(x=>x.page),[2,4,6,8,10,12]);
});
test('short chapters retain every passage without starting a model process',async()=>{
 const pages=Array.from({length:6},(_,i)=>({page:i+1,text:'Chapter section '+i}));
 assert.deepEqual(await indexChapter(pages).select(()=>assert.fail('nothing to rerank')),pages);
});
