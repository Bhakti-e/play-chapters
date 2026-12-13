import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBank,freshQuestion} from '../server/bank.js';
import {indexChapter} from '../server/retrieve.js';
import {SessionStore} from '../server/sessions.js';
import {SurvivalWorld} from '../src/world.js';
import {readChapter} from '../server/read.js';
const pages=[{page:1,text:'Xylem transports water from roots to leaves. Phloem moves sugars.'}];
const q={prompt:'Which tissue transports water from roots to leaves?',kind:'mcq',page:1,language:'en',difficulty:7,excerpt:pages[0].text,options:['Stomata','Xylem','Chlorophyll','Phloem'],correctIndex:1,expected:'Xylem'};
const run=(choice,question=q)=>makeBank(indexChapter(pages),pages,async(_,input,schema,name)=>{
 if(name==='question_bank')return {questions:[question]};
 const review=JSON.parse(input).questions[0];
 assert.ok(!('correctIndex' in review)&&!('expected' in review));
 return {checks:[{index:0,choice,supported:true,unambiguous:true,withinMinute:true,languageCorrect:true}]};
});
test('incorrect proposed key or reviewer disagreement removes the item',async()=>{
 assert.deepEqual(await run(3),[]);assert.deepEqual(await run(1,{...q,expected:'Stomata'}),[]);
});
test('shuffled choice is checked once and a correct reward reaches the world',async()=>{
 const [verified]=await run(1);const store=new SessionStore();
 const world={weapon:'Unarmed',gun:{visible:false},reserve:0,ammo:0,solved:0,paused:false,reload:SurvivalWorld.prototype.reload};
 for(const answer of ['Phloem','Xylem']){
  const item=freshQuestion(verified),id=store.create([item]),{attempt,question}=store.next(id);
  assert.equal(question.correctIndex,undefined);
  store.start(id,attempt);const {a}=store.claim(id,attempt);
  const result=store.finish(a,question.options.indexOf(answer)===a.q.correctIndex);
  if(result.reward)SurvivalWorld.prototype.reward.call(world,result.reward);
  assert.equal(world.gun.visible,answer==='Xylem');
  assert.equal(store.claim(id,attempt).status,'used');
 }
 assert.equal(world.solved,1);assert.equal(world.ammo,12);
});
test('malformed Word and non-document inputs stop before generation',async()=>{
 await assert.rejects(readChapter(Buffer.from('PKbad')),/Word/);
 await assert.rejects(readChapter(Buffer.from('not a file')),/Choose/);
});

test('focused retry uses real page evidence and still requires a blind match',async()=>{
 const {prepareBank}=await import('../server/bank.js');
 for(const choice of [1,3]){
  let attempts=0;
  const result=await prepareBank(indexChapter(pages),pages,()=>{},async(_,input,schema,name)=>{
   if(name==='question_bank')return {questions:++attempts===1?[]:[{...q,page:23,excerpt:'invalid citation'}]};
   const [item]=JSON.parse(input).questions;
   assert.equal(item.page,1);
   assert.equal(item.excerpt,pages[0].text);
   assert.ok(!('expected' in item)&&!('correctIndex' in item));
   return {checks:[{index:0,choice,supported:true,unambiguous:true,withinMinute:true,languageCorrect:true}]};
  });
  assert.equal(attempts,2);
  assert.equal(result.length,choice===1?1:0);
 }
});

test('document language survives noisy OCR and focused retries',async()=>{
 const {chapterLanguage,prepareBank}=await import('../server/bank.js');
 const noisy=[{page:2,text:'पानी कहाँ है'}];
 const lang=chapterLanguage([...pages,...noisy]);
 assert.equal(lang,'en');
 assert.equal(chapterLanguage(noisy),'hi');
 assert.equal(chapterLanguage([{text:'ನೀರು ಎಲ್ಲಿದೆ'}]),'kn');
 let n=0;
 const bank=await prepareBank(indexChapter(noisy),noisy,()=>{},async(_,input,schema,name)=>{
  assert.equal(name,'question_bank');
  assert.deepEqual(schema.properties.questions.items.properties.language.enum,['en']);
  n++;
  return {questions:[{...q,language:'hi',prompt:'पानी कहाँ है?',page:2,excerpt:noisy[0].text}]};
 },lang);
 assert.equal(n,2);
 assert.deepEqual(bank,[]);
});
test('English labels cannot hide Hindi answer options',async()=>{
 assert.deepEqual(await makeBank(indexChapter(pages),pages,async(_,input,schema,name)=>{
  assert.equal(name,'question_bank');
  return {questions:[{...q,options:['पानी',...q.options.slice(1)]}]};
 }),[]);
});
