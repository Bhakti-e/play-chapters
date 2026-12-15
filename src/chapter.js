import {words,termFeatures,sentenceFeatures,score} from './features.js';
import weights from './rankers.json' with {type:'json'};
import {linearQuestions} from '../server/subjects.js';
const stop=new Set('about above after again along also another around because before being below between both called could does during each every first from have having into just more most much must other should some such than that their them then there these they this those through under very were what when where which while will with would your chapter page using from according contains'.split(' '));
const foreign={en:/[\u0900-\u0963\u0966-\u097f\u0c80-\u0cff]/u,hi:/[a-z\u0c80-\u0cff]/i,kn:/[a-z\u0900-\u0963\u0966-\u097f]/i};
export function language(s){
 const counts={en:0,hi:0,kn:0};
 for(const c of s){
  if(!/\p{L}/u.test(c))continue;
  if(/[a-z]/i.test(c))counts.en++;
  else if(/\p{Script=Devanagari}/u.test(c))counts.hi++;
  else if(/\p{Script=Kannada}/u.test(c))counts.kn++;
 }
 return Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];
}
export function bank(pages){
 const native=pages.filter(p=>!p.ocr).map(p=>p.text).join(' ');
 const lang=language(native.match(/\p{L}/gu)?.length>=80?native:pages.map(p=>p.text).join(' '));
 const result=linearQuestions(pages,lang),pool=new Map(),items=[],seen=new Set();
 for(const p of pages){
  let i=0;
  for(const line of p.text.split(/(?<=[.!?।])\s+|\n{2,}/u)){
   const s=line.trim().replace(/\s+/g,' ');
   if(s.length<14||s.length>340||foreign[lang].test(s)||language(s)!==lang||/[?]$/.test(s)||/\b(?:figure|diagram|illustration|copyright|www)\b/i.test(s))continue;
   const ts=words(s);if(ts.length<4)continue;
   const terms=[];
   ts.forEach((t,j)=>{
    const k=t[0].toLowerCase();
    if((k.length<4&&!/^\d{2,}$/.test(k))||stop.has(k)||ts.some((o,h)=>h!==j&&o[0].toLowerCase()===k))return;
    pool.set(k,t[0]);terms.push({t,k,rank:score(termFeatures(ts,j),weights[1])});
   });
   if(terms.length)items.push({s,page:p.page,terms:terms.sort((a,b)=>b.rank-a.rank),rank:score(sentenceFeatures(ts,i++),weights[0])});
  }
 }
 for(const {s,page,terms} of items.sort((a,b)=>b.rank-a.rank)){
  if(result.length>=16)break;
  for(const {t,k} of terms){
   if(seen.has(k))continue;
   const expected=t[0],numeric=/^\d+$/.test(k);
   const alternatives=[...pool.entries()].filter(([w])=>w!==k&&numeric===/^\d+$/.test(w)&&!s.toLowerCase().includes(w)).map(([,v])=>v);
   const prompt=s.slice(0,t.index)+'____'+s.slice(t.index+expected.length);
   if(alternatives.length<3&&terms.some(o=>o!==terms[0]&&!seen.has(o.k))&&t!==terms.at(-1).t&&numeric)continue;
   const options=alternatives.length>=3?[expected,...alternatives.sort((a,b)=>Math.abs(a.length-k.length)-Math.abs(b.length-k.length)).slice(0,3)]:[];
   result.push({page,language:lang,prompt,kind:options.length?'mcq':result.length%2?'spoken':'written',options,expected,correctIndex:options.length?0:-1,difficulty:s.length>130?7:5});
   seen.add(k);break;
  }
 }
 return result.map((q,id)=>{
  for(let i=q.options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q.options[i],q.options[j]]=[q.options[j],q.options[i]]}
  return {...q,correctIndex:q.options.indexOf(q.expected),id};
 });
}
