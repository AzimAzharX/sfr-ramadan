import test from 'node:test';
import assert from 'node:assert/strict';
import {mainForeground} from '../src/photoMask.ts';

test('extracts the main person rather than a separate background person',()=>{
 const w=20,h=20,prob=new Float32Array(w*h);
 for(let y=3;y<18;y++)for(let x=7;x<14;x++)prob[y*w+x]=.99;
 for(let y=2;y<5;y++)for(let x=1;x<4;x++)prob[y*w+x]=.98;
 prob[8*w+6]=.38;const result=mainForeground(prob,w,h);
 assert.equal(result.alpha[2*w+1],0);assert.equal(result.alpha[9*w+9],255);assert.ok(result.alpha[8*w+6]>0&&result.alpha[8*w+6]<255);
 assert.equal(result.top,3);assert.equal(result.bottom,17);assert.equal(result.right,13);assert.equal(result.left,6);
});
test('refuses absent or overwhelmingly full masks rather than saving a broken picture',()=>{
 assert.throws(()=>mainForeground(new Float32Array(100),10,10),/Individu utama/);
 assert.throws(()=>mainForeground(new Float32Array(100).fill(1),10,10),/Individu utama/);
 assert.throws(()=>mainForeground(new Float32Array(101),10,10),/Topeng/);
});
