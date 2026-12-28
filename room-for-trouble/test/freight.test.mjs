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
assert.equal(s.out.cargo.length,14);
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
console.log('Three real throws, two returns and air mail passed');
// two at once come out next to each other, one that stands beside the frame stays where it is
const [one, two, three] = bags; for (const b of bags) b.home = b.home;
stand(20, 36.5); for (const [b, z] of [[one, 36.2], [two, 36.8]]) { b.c = [38.7, 1, z]; b.v = [0, 0, 0]; b.sleep = false; b.waiting = 0; }
three.c = [38.7, .4, 40.5]; three.v = [0, 0, 0]; three.sleep = false; const before = s.out.returns; advance(300);
assert.equal(s.out.returns, before + 2, 'returned ' + (s.out.returns - before)); assert(S.len(S.sub(one.c, two.c)) > .4, 'two bags in one place'); assert(Math.abs(three.c[2] - 40.5) < 1, 'took one that was not in the frame');
console.log('Two at once, and one beside the frame, passed');
