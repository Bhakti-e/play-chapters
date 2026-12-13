import {rerank} from '../server/semantic.js';
import assert from 'node:assert/strict';
const result=await rerank({queries:['How do roots absorb water?'],texts:['Frost and snow cover the mountains.','Plant roots take in water from the soil.'],groups:[[0,1]]});
assert.deepEqual(result,[1]);
console.log('E5 selected the relevant passage.');
