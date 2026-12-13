// In-memory BM25 index. One upload, one index, no cross-student search.
const terms=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
const stop=new Set('the this that are and for with from which into about they their was were these have has what how when who why'.split(' '));
export function indexChapter(pages){
 const chunks=[],df=new Map();
 for(const {page,text} of pages){
  for(let start=0;start<text.length;start+=820){
   const passage=text.slice(start,start+1000),words=terms(passage),freq=new Map();
   for(const t of words)if(t.length>2&&!stop.has(t))freq.set(t,(freq.get(t)||0)+1);
   for(const t of freq.keys())df.set(t,(df.get(t)||0)+1);
   chunks.push({page,text:passage,freq,length:words.length});
   if(start+1000>=text.length)break;
  }
 }
 const n=chunks.length,avg=chunks.reduce((sum,c)=>sum+c.length,0)/n||1;
 const idf=t=>Math.log(1+(n-(df.get(t)||0)+.5)/((df.get(t)||0)+.5));
 function rank(query,pool=chunks){
  const keys=new Set(terms(query));
  return pool.map(c=>{let score=0;
   for(const t of keys){const f=c.freq.get(t)||0;score+=idf(t)*f*2.2/(f+1.2*(.25+.75*c.length/avg));}
   return {c,score};
  }).sort((a,b)=>b.score-a.score);
 }
 const plain=({page,text})=>({page,text});
 function select(rerank){
  const queries=[],groups=[],pool=[];
  // Build an automatic keyword query per section so the end of a book can surface too.
  const selected=[],k=Math.min(6,n);
  for(let i=0;i<k;i++){
   const group=chunks.slice(Math.floor(i*n/k),Math.floor((i+1)*n/k));
   const weights=new Map();
   for(const c of group)for(const [t,f] of c.freq)weights.set(t,(weights.get(t)||0)+Math.min(f,4)*idf(t));
   const query=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]).join(' ');
   const shortlist=rank(query,group).slice(0,4).map(x=>plain(x.c));
   selected.push(shortlist[0]);
   queries.push(query||group[0].text.slice(0,150));
   groups.push(shortlist.map(p=>pool.push(p)-1));
  }
  // A single candidate per section cannot be reranked. Avoid loading E5.
  if(!rerank||n<=k)return selected;
  return rerank({queries,groups,texts:pool.map(p=>p.text)}).then(ids=>ids.map(i=>pool[i]));
 }
 function evidence(questions){
  const result=new Set();
  for(const q of questions){
   const pool=chunks.filter(c=>c.page===q.page);
   const hit=rank(q.prompt+' '+q.expected,pool)[0]?.c;
   if(hit)result.add(hit);
   const exact=pool.find(c=>c.text.includes(q.excerpt));if(exact)result.add(exact);
  }
  return [...result].map(plain);
 }
 return {select,evidence,search:q=>rank(q).filter(x=>x.score>0).slice(0,6).map(x=>plain(x.c))};
}
