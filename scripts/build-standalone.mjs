import {build} from 'esbuild';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
const temp=await mkdtemp(join(tmpdir(),'play-chapters-'));
try{
 await build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,target:'es2022',outfile:join(temp,'game.js'),define:{'import.meta.env.VITE_STUDY_API_URL':JSON.stringify(process.env.VITE_STUDY_API_URL||'')}});
 const js=(await readFile(join(temp,'game.js'),'utf8')).replace(/<\/script/gi,'<\\/script');const css=await readFile(join(temp,'game.css'),'utf8');
 await mkdir('standalone',{recursive:true});await writeFile('standalone/index.html',`<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Missi Game — Play Chapters</title><style>${css}</style></head><body><canvas id="world"></canvas><div id="app"></div><script>${js}</script></body></html>`);
 console.log('Built standalone/index.html. AI still requires an HTTP backend.');
}finally{await rm(temp,{recursive:true,force:true});}
