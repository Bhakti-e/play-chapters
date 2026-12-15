// Source: https://rajpurkar.github.io/SQuAD-explorer/dataset/train-v1.1.json
// SQuAD v1.1, Rajpurkar et al., CC BY-SA 4.0. No student uploads.
import fs from 'node:fs';
import {words,termFeatures,sentenceFeatures,score} from '../src/features.js';
const articles=JSON.parse(fs.readFileSync('training/data/train-v1.1.json')).data;
const train=[[],[]],test=[[],[]];
articles.forEach(({paragraphs},a)=>{
 const sets=a%10===0?test:train;
 for(const {context,qas} of paragraphs){
  const spans=qas.flatMap(q=>q.answers.map(ans=>[ans.answer_start,ans.answer_start+ans.text.length]));
  let i=0;
  for(const m of context.matchAll(/[^.!?]+[.!?]?/g)){
   const ts=words(m[0]);if(ts.length<4)continue;
   const labels=ts.map(t=>+spans.some(([start,end])=>m.index+t.index>=start&&m.index+t.index<end));
   sets[0].push([sentenceFeatures(ts,i++),+labels.some(Boolean)]);
   ts.forEach((t,j)=>{if(labels[j]||j%6===0)sets[1].push([termFeatures(ts,j),labels[j]])});
  }
 }
});
function fit(rows,hold){
 const w=Array(rows[0][0].length).fill(0);
 for(let e=1;e<=7;e++)for(const [x,y] of rows){
  const delta=(y-1/(1+Math.exp(-score(x,w))))*.05/e;
  for(let j=0;j<w.length;j++)w[j]+=delta*x[j];
 }
 const sorted=hold.map(([x,y])=>[score(x,w),y]).sort((a,b)=>a[0]-b[0]);
 let pos=0,neg=0,wins=0;
 for(let i=0;i<sorted.length;){
  let p=0,n=0,v=sorted[i][0];
  while(i<sorted.length&&sorted[i][0]===v){if(sorted[i++][1])p++;else n++}
  wins+=p*(neg+n/2);neg+=n;pos+=p;
 }
 console.log(rows.length,hold.length,'AUC',wins/(pos*neg));
 return w.map(v=>+v.toFixed(6));
}
const weights=train.map((rows,i)=>fit(rows,test[i]));
fs.writeFileSync('src/rankers.json',JSON.stringify(weights)+'\n');console.log(JSON.stringify(weights));
