export const QUESTION_MS=60000;
export const COUNTDOWN_MS=3000;
export const normalise=s=>String(s).normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase();
export const rewardFor=d=>({ammo:d>=9?18:d>=7?12:6,weapon:d>=9?'Rifle':'Pistol'});
export const remaining=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
export function sourceValid(q,pages){
 if(!q||!['en','hi','kn'].includes(q.language)||!Number.isInteger(q.difficulty)||q.difficulty<5||q.difficulty>10)return false;
 if(!['mcq','written','spoken'].includes(q.kind)||typeof q.prompt!=='string'||!q.prompt.trim()||q.prompt.length>1500||!q.expected||typeof q.excerpt!=='string')return false;
 const quote=normalise(q.excerpt);if(!quote||!pages.some(p=>p.page===q.page&&(quote.length>=20?normalise(p.text).includes(quote):normalise(p.text)===quote)))return false;
 if(q.kind==='mcq'&&(!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=='string'||!x.trim())||new Set(q.options.map(normalise)).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3))return false;
 return true;
}
export const publicQuestion=q=>({id:q.id,kind:q.kind,prompt:q.prompt,options:q.kind==='mcq'?q.options:[],language:q.language,difficulty:q.difficulty,page:q.page});
export function scriptMatches(text,lang){
 const letters=String(text).match(/\p{L}/gu)||[];
 if(!letters.length)return false;
 const re=lang==='hi'?/[\u0900-\u097f]/u:lang==='kn'?/[\u0c80-\u0cff]/u:/[a-z]/i;
 return letters.filter(x=>re.test(x)).length/letters.length>=0.55;
}
export function moveVector(x,z,yaw,speed,dt){const n=Math.hypot(x,z);if(n>1){x/=n;z/=n;}return {x:(x*Math.cos(yaw)+z*Math.sin(yaw))*speed*dt,z:(z*Math.cos(yaw)-x*Math.sin(yaw))*speed*dt};}
export function collides(x,z,boxes,r=.35){return boxes.some(b=>x>b.x-b.w/2-r&&x<b.x+b.w/2+r&&z>b.z-b.d/2-r&&z<b.z+b.d/2+r);}
