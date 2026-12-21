import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rhythm, daily, record } from '../trials.js';
const pass = {total:95, part:1, dips:0};
function run(n) {
  const rhythm = new Rhythm();
  for (let i=0; i<=n; i++) rhythm.mark(.5 + i*.085);
  rhythm.sample({on:true,v:.07,gap:.102});
  return rhythm;
}
test('actual pitch builds a chain, stationary/backwards contacts and restarts break it',()=>{
  const r = run(6);
  assert.equal(r.chain,6);
  r.mark(r.last); assert.equal(r.chain,0);
  r.mark(r.last-.085); assert.equal(r.chain,0);
  r.mark(r.last+.085); assert.equal(r.chain,1);
  r.breakRun(); r.mark(1); assert.equal(r.chain,0);
  assert.equal(r.longest,6);
});
test('medals require a complete bead with spacing and quality',()=>{
  for (const [n,rank] of [[2,0],[3,1],[6,2],[10,3]]) assert.equal(run(n).medal(pass),rank);
  for (const bad of [{part:.8},{hole:true},{total:64}]) assert.equal(run(15).medal({...pass,...bad}),0);
  assert.equal(run(10).medal({...pass,dips:1}),2);
});
test('a six-day rotation uses local dates and awards at most one streak day per date',()=>{
  const book={}, joints=['tee','vee','butt','lap','corner','edge'];
  const days = Array.from({length:6},(_,i)=>daily(new Date(2026,2,7+i,23),joints));
  assert.equal(new Set(days.map(x=>x.key)).size,6);
  const [a,b,c,,e]=days;
  record(book,b.key,pass,run(3),a); assert.equal(book.day,undefined);
  for (const day of [a,a,b,c]) record(book,day.key,pass,run(10),day);
  assert.equal(book.streak,3);
  record(book,c.key,{...pass,total:70},run(3),c);
  assert.deepEqual(book[c.key],{rank:3,score:95,chain:10});
  record(book,e.key,pass,run(5),e); assert.equal(book.streak,1);
});
test('gold requires 85% in band while moving under power',()=>{
  const r=run(12);
  const sample=(gap,v=.07,on=true)=>r.sample({on,v,gap});
  sample(.15,0); sample(.145,.07,false); assert.equal(r.hold,100);
  sample(.06); assert.equal(r.medal(pass),2);
  sample(.08); sample(.12); assert.equal(r.hold,75); assert.equal(r.medal(pass),2);
  for (let i=0;i<3;i++) sample(.1);
  assert.equal(r.hold,85); assert.equal(r.medal(pass),3);
});
