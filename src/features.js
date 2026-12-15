export const words=s=>[...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)];
const num=t=>+(/\d/.test(t)), cap=t=>+(/^[A-Z]/.test(t));
export function sentenceFeatures(tokens,i){
 const n=tokens.length,ts=tokens.map(t=>t[0]);
 return [1,+(i===0),Math.min(n/30,2),+(n>35),ts.filter(num).length/n,ts.filter(cap).length/n,ts.filter(t=>t.length>=7).length/n,+/^(it|he|they|she|this|these|his|its|their)$/i.test(ts[0])];
}
export function termFeatures(tokens,i){
 const t=tokens[i][0],prev=tokens[i-1]?.[0]||'',next=tokens[i+1]?.[0]||'';
 return [1,num(t),cap(t),Math.min(t.length/10,2),+(i===0),+(i===tokens.length-1),+(/^(in|by|as|called|named|is|was|the|of|at|to)$/i.test(prev)),+(/^(is|was|are|were|has|had)$/i.test(next)),cap(prev),cap(next),+(/^[A-Z]{2,}$/.test(t))];
}
export const score=(x,w)=>x.reduce((a,v,i)=>a+v*w[i],0);
