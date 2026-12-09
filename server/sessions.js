import {randomUUID} from 'node:crypto';
import {publicQuestion,rewardFor,QUESTION_MS} from '../src/rules.js';
export class SessionStore{
 constructor({now=Date.now,ttl=7200000}={}){this.now=now;this.ttl=ttl;this.items=new Map();}
 create(questions){this.purge();if(this.items.size>=40)throw new Error('Server is busy. Please try later.');const id=randomUUID();this.items.set(id,{questions,position:0,active:null,expires:this.now()+this.ttl});return id;}
 get(id){const s=this.items.get(id);if(!s||s.expires<this.now()){this.items.delete(id);throw Object.assign(new Error('Study session expired. Upload the material again.'),{status:404});}return s;}
 next(id){const s=this.get(id);if(s.active&&!s.active.done)return {attempt:s.active.id,question:publicQuestion(s.active.q)};if(s.position>=s.questions.length)return null;const q=s.questions[s.position++];s.active={id:randomUUID(),q,deadline:null,done:false,busy:false};return {attempt:s.active.id,question:publicQuestion(q)};}
 active(id,attempt){const a=this.get(id).active;if(!a||a.id!==attempt)throw Object.assign(new Error('Unknown challenge.'),{status:404});return a;}
 start(id,attempt){const a=this.active(id,attempt);if(a.done)throw Object.assign(new Error('Challenge already finished.'),{status:409});if(a.deadline===null)a.deadline=this.now()+QUESTION_MS;return a.deadline;}
 claim(id,attempt){const a=this.active(id,attempt);if(a.done||a.busy)return {status:'used'};if(a.deadline===null)return {status:'not_started'};if(this.now()>a.deadline){a.done=true;return {status:'timeout',page:a.q.page};}a.busy=true;return {status:'ok',a};}
 finish(a,correct){a.done=true;a.busy=false;return {status:correct?'correct':'incorrect',page:a.q.page,reward:correct?rewardFor(a.q.difficulty):null};}
 retry(a){a.busy=false;a.deadline=null;return {status:'retry',page:a.q.page};}
 purge(){for(const [id,s]of this.items)if(s.expires<this.now())this.items.delete(id);}
}
