import assert from 'node:assert/strict';
import * as S from '../sim.js';
import {begin,WORLD} from '../world.js';
import {suite,dice,SEED} from './kit.mjs';
import {Player} from './player.mjs';
import {due,pose} from '../express.js';
import {ride} from '../transit.js';
import {windUp} from '../toys.js';
import {fixtures,loosen} from '../fittings.js';
import {LEVELS} from '../levels.js';
const {test,end}=suite();
function throwDown(kind) {
  dice(SEED);
  const s=begin(S.newState(WORLD));
  const b=s.out.cargo.find(b=>b.it.cargo===kind);
  b.c=[1,1.5,31]; b.pin=false; b.held=true; s.held=b;
  S.letGo(s,[0,-1,0],10);
  const step=n=>{while(n--) S.step(s,{},1/120)};
  return {s,b,step,has:k=>s.events.some(e=>e.k===k)};
}
test('pot bursts on impact and returns to the nursery',()=>{
  const {step,b,has}=throwDown('pot');step(45);
  assert(has('petals') && b.off);
  step(385);
  assert(!b.off && S.len(S.sub(b.c,b.home))<.1);
});
test('one alarm sends nearby passengers jumping after the delay',()=>{
  const {step,s,has}=throwDown('clock');
  step(290);assert(!has('alarm'));
  step(28);assert(has('startled') && has('alarm'));
  assert.equal(s.events.filter(e=>e.k==='alarm').length,1);
  assert(s.bodies.find(b=>b.name==='detour').v[1]>3);
});
test('case hatches a duck for two seconds',()=>{
  const {step,b,has,s}=throwDown('case');step(24);
  assert(has('unpacked') && b.duckUntil>s.time && b.v[1]>3);
  step(270);assert(b.duckUntil<s.time);
});
test('parcel goes straight back up',()=>{
  const {step,b,has}=throwDown('parcel');step(23);
  assert(has('spring') && b.v[1]>7);
});
test('radio bends as it crosses linked doors, then falls silent',()=>{
  const {step,b,s}=throwDown('radio');
  ride(s,'Bloom Depot');
  assert(S.shoot(s,0,[23,2,51],[0,-1,0]));
  assert(S.shoot(s,1,[24,2.3,51],[0,0,1]));
  b.c=[23,1.5,51];step(55);
  assert(b.trips && s.events.some(e=>e.k==='static' && e.warp));
  step(940);assert(!s.toys.size);
});
test('setting a clock down gently does not arm it',()=>{
  dice(SEED);
  const s=begin(S.newState(WORLD)), b=s.out.cargo.find(b=>b.it.cargo==='clock');
  b.c=[1,1,31]; b.pin=false; b.held=true; s.held=b;
  S.letGo(s,[0,0,-1],1.4);
  for(let i=0;i<120*4;i++) S.step(s,{},1/120);
  assert(!s.events.some(e=>e.k==='alarm') && !s.toys?.has(b));
});
test('an alarm reaches ten meters, and nobody comes off the clothesline',()=>{
  const {step,s,b}=throwDown('clock');
  const near=s.bodies.find(q=>q.name==='detour'), far=s.bodies.find(q=>q.name==='pete');
  const pinned=s.bodies.filter(q=>q.pin && q!==b);
  assert(pinned.length);
  const line=pinned[0]; line.idle=false;
  step(285); near.c=[b.c[0]+4,near.c[1],b.c[2]]; far.c=[b.c[0]+12.5,near.c[1],b.c[2]]; far.v=[0,0,0]; far.idle=far.pin=false; line.c=[b.c[0],b.c[1]+4,b.c[2]];
  while(!s.events.some(e=>e.k==='alarm')) step(1);
  assert(near.v[1]>3,'the one next to it slept through');
  assert(far.v[1]<2,'heard from too far away');
  assert(line.pin && !line.v[1],'fell off the line');
});
test('pots do not burst in the middle of a Bloom Blitz',()=>{
  const {step,b,has,s}=throwDown('pot');
  s.out.blitz={end:1e9,score:0}; step(60);
  assert(!b.off && !has('petals'));
});
test('a clock in a puzzle stop rings and moves nothing',()=>{
  dice(SEED);
  const s=S.newState(16), b=s.decor.find(b=>b.it.cargo==='clock'), block=s.bodies.find(b=>b.name==='block');
  for(let i=0;i<120;i++) S.step(s,{},1/120);
  b.mount=null; b.sleep=false; b.c=S.add(block.c,[1.2,.4,0]); const at=[...block.c]; windUp(s,b); s.events.length=0;
  for(let i=0;i<120*3.2;i++) S.step(s,{},1/120);
  assert(s.events.some(e=>e.k==='alarm'),'never rang');
  assert(S.len(S.sub(block.c,at))<.12,'the alarm moved the block');
});
test('paint somewhere else on the wall leaves the shelf alone',()=>{
  const s=S.newState(14), b=s.decor.find(b=>b.hook && !b.hook[1]), n=b.hook, side=[n[2],0,-n[0]];
  const wall=S.sub(b.c,S.mul(n,.31)), door=c=>({c,n,u:[0,1,0],r:side,t:1});
  s.portals[0]=door(S.add(wall,S.mul(side,2.6))); loosen(s); assert(b.mount,'fell for a door 2.6 m away');
  s.portals[0]=door(wall); loosen(s); assert(!b.mount,'hangs in an open door');
});
test('no parcels in a stop with a real block',()=>{
  LEVELS.forEach((l,i)=>{ if(l.things?.some(t=>t.kind==='block')) for(const b of fixtures(i)) assert(b.it.cargo!=='parcel',`stop ${i+1} has one that looks like the block`); });
});
test('throw a suitcase onto the express at Track 2 and find the duck at the Twins',()=>{
  dice(SEED);
  const g=new Player('out').wait(.5), s=g.s, b=s.out.cargo.find(b=>b.it.cargo==='case');
  const point=[14.5,20,112];
  g.take(b).travel('Track 2').wait(.5).go(14.5,105).go(14.5,109).look(point).wait(.35);
  assert(g.until(()=>due(point,s.time)<.12,9));
  assert.equal(g.press(0),'throw');
  g.wait(.55);
  assert(s.out.bags?.has(b) && b.pin);
  g.wait(9);
  assert(!s.out.bags.has(b) && !b.pin && g.seen.unpacked===1);
  assert(b.c[0]>88 && b.c[0]<132 && b.c[2]>38 && b.c[2]<66 && b.c[1]<-6);
});
test('northbound luggage lands at the Car Wash',()=>{
  dice(SEED);
  const s=begin(S.newState(WORLD)), b=s.out.cargo.find(b=>b.it.cargo==='case');
  s.time=due([0,51,-174],0);
  const q=pose(0,s.time);
  s.p.e=S.add(q.c,[0,5,4]); b.c=S.add(q.c,S.mul(q.x,2)); b.sleep=false;
  for(let i=0;i<120*12;i++) S.step(s,{},1/120);
  assert(s.events.some(e=>e.k==='unpacked'));
  assert(!b.pin && b.c[0]>-104 && b.c[0]<-64 && b.c[2]>-131 && b.c[2]<-101);
});
end();
