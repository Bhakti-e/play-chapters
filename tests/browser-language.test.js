import test from 'node:test';
import assert from 'node:assert/strict';
import {bank} from '../src/chapter.js';
test('English OCR noise cannot leak into prompts, answers or distractors',()=>{
 const pages=[{page:1,ocr:true,text:'Plants produce sugars using sunlight. Roots absorb water from the soil. Leaves contain chlorophyll. Water flows through the नदी ಕನ್ನಡ river valley. This lesson teaches water conservation.'}];
 const questions=bank(pages);
 assert.ok(questions.some(q=>q.options.length===4));
 for(const q of questions){
  assert.equal(q.language,'en');
  assert.doesNotMatch([q.prompt,q.expected,...q.options].join(' '),/[\u0900-\u097f\u0c80-\u0cff]/u);
 }
});
test('Hindi and Kannada chapters use their own scripts',()=>{
 for(const [lang,text] of [['hi','पौधे सूर्य की रोशनी से भोजन बनाते हैं।'],['kn','ಸಸ್ಯಗಳು ಸೂರ್ಯನ ಬೆಳಕಿನಿಂದ ಆಹಾರ ತಯಾರಿಸುತ್ತವೆ.']]){
  assert.equal(bank([{text,page:1}])[0].language,lang);
 }
});
