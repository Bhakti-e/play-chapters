import {build} from 'vite';
import {copyFileSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';
process.env.VITE_CHAPTER_MODE='browser';
await build({build:{outDir:'dist',emptyOutDir:true}});
mkdirSync('dist/ocr',{recursive:true});
const copy=(src,name)=>copyFileSync('node_modules/'+src,'dist/ocr/'+name);
copy('tesseract.js/dist/worker.min.js','worker.min.js');
for(const name of readdirSync('node_modules/tesseract.js-core')){
 if(name.endsWith('lstm.wasm.js'))copy('tesseract.js-core/'+name,name);
}
for(const lang of ['eng','hin','kan']){
 const file=lang+'.traineddata.gz';
 copy('@tesseract.js-data/'+lang+'/4.0.0_best_int/'+file,file);
}
writeFileSync('dist/.nojekyll','');
writeFileSync('dist/credits.txt','Play Chapters — AVIGHNA. Sentence and word selection models trained on SQuAD v1.1 by Rajpurkar et al., https://rajpurkar.github.io/SQuAD-explorer/ (CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/). Derived ranker weights available under CC BY-SA 4.0. OCR: Tesseract.js and tessdata; PDF.js (Apache-2.0); Three.js and fflate (MIT).');
