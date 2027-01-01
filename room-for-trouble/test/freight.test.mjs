import assert from 'node:assert/strict';
import * as S from '../sim.js';
import { WORLD, begin, lostOnes } from '../world.js';
import { Hands } from '../hands.js';
const s = begin(S.newState(WORLD)), h = new Hands(s), events = [];
function advance(n) {
  for (let i = 0; i < n; i++) {
    S.step(s, {}, 1/120);
    events.push(...s.events);
    s.events.length = 0;
  }
}
function stand(x,z) {
  Object.assign(s.p, {e:[x,1.6,z], v:[0,0,0], pitch:0, yaw:-Math.PI/2});
}
advance(90);
assert.equal(lostOnes(s).length,16);
assert.equal(s.out.cargo.filter(b=>!b.it.small).length,22);
assert.equal(s.out.cargo.filter(b=>b.it.small).length,18); // trash cans, hydrants, newspaper boxes
for (const b of s.out.cargo) {
  assert(S.len(S.sub(b.c,b.home)) < .15, b.it.cargo+' shifted at '+b.home+' to '+b.c);
  assert(!S.inSolid(b.c));
}
console.log('Stable spawns');
const bags=s.out.cargo.filter(b=>b.home[0]>=29 && b.home[0]<=32);
for (let i=0;i<3;i++){
  const b=bags[i], [x,y,z]=b.c;
  stand(x-1.5,z);
  s.p.pitch=Math.atan2(y-1.6,1.5);
  assert.equal(S.canGrab(s),b);
  assert(S.grab(s));
  stand(33,36.5); advance(80);
  assert.equal(s.held,b);
  h.toss();
  advance(130);
  assert.equal(s.out.returns,i+1,JSON.stringify([b.c,b.v]));
  assert(b.v[0]<0);
  if(i===2)assert(b.c[1]>2.5);
  advance(160);
}
assert.equal(events.filter(e=>e.k==='returned').length,3);
assert(s.out.club.book.stamps.luggage);
console.log('Three real throws, two returns and air mail passed');
// two at once come out next to each other, one that stands beside the frame stays where it is
const [one, two, three] = bags; for (const b of bags) b.home = b.home;
stand(20, 36.5); for (const [b, z] of [[one, 36.2], [two, 36.8]]) { b.c = [38.7, 1, z]; b.v = [0, 0, 0]; b.sleep = false; b.waiting = 0; }
three.c = [38.7, .4, 40.5]; three.v = [0, 0, 0]; three.sleep = false; const before = s.out.returns; advance(300);
assert.equal(s.out.returns, before + 2, 'returned ' + (s.out.returns - before)); assert(S.len(S.sub(one.c, two.c)) > .4, 'two bags in one place'); assert(Math.abs(three.c[2] - 40.5) < 1, 'took one that was not in the frame');
console.log('Two at once, and one beside the frame, passed');

import { routes, destination } from '../routes.js';
assert.deepEqual(destination('Bloom Depot', [0,1.6,32]), [8.45,1,33]);
assert.deepEqual(destination('Bloom Depot', [15,1.6,36]), [22,1,37]);
assert.deepEqual(destination('Bloom Depot', [22,1.6,37]), routes['Bloom Depot']);
for (const [name, at] of Object.entries(routes)) assert(!S.inSolid(at), name+' marker inside scenery');
const pot = s.out.cargo.find(b=>b.home[0]===23 && b.it.cargo==='pot');
const clock = s.out.cargo.find(b=>b.home[0]===24 && b.it.mount);
const paint = (i,point)=>assert(S.shoot(s,i,s.p.e,S.norm(S.sub(point,s.p.e))));
stand(23,48);
advance(50);
assert.equal(s.out.zone,'Bloom Depot');
assert(clock.pin);
paint(0,[24,2.3,58]);
advance(120);
assert(!clock.pin && clock.c[1]<.6);
assert.equal(events.filter(e=>e.k==='unhook').length,1);
assert(!pot.trips);
paint(1,[23,0,51]);
advance(120);
assert.equal(pot.trips,1);
assert(s.out.club.book.stamps.flower);
assert(pot.c[2]>55);
console.log('Mounted clock dropped and floor pot traveled through the pair');
for (let i=1;i<=3;i++) {
  pot.c=[36,1.8,54];pot.v=[0,-1,0];pot.sleep=false;
  advance(40);
  assert.equal(s.out.blooms,i);
  assert(pot.v[1]>(i===3?12:4));
}
console.log('Third landing gets the high launch');
advance(240);
for (const item of [clock, pot]) {
  stand(36,49);
  s.p.yaw = Math.PI;
  s.p.pitch = -.7;
  item.c = [36,.31,50.5];
  item.v = [0,0,0];
  assert.equal(S.canGrab(s), item);
  assert(S.grab(s));
  s.p.pitch = 0;
  advance(80);
  assert.equal(s.held,item);
  h.toss();
  advance(125);
  assert.equal(s.out.blitz.score, item === clock ? 0 : 1);
}
advance(3600);
assert(!s.out.blitz);
assert.equal(s.out.bestBloom,1);
assert.equal(events.filter(e=>e.k==='raceEnd').length,1);
console.log('Clock starts one timed round and keeps the best score for the visit');
