import assert from 'node:assert/strict';
import * as S from '../sim.js';
import { Coach } from '../coach.js';
import { suite } from './kit.mjs';

const {test,end} = suite();
function advance(s, frames) {
  for (let i=0;i<frames;i++) S.step(s,{},1/120);
}
test('all 25 stops have reachable hooks and linked doors drop the floor pots',()=>{
  let walls=0, pots=0;
  for(let i=0;i<25;i++){
    const s=S.newState(i), [x,y,z]=S.LV.start, eye=[x,y+1.6,z];
    const paint=(b,k)=>S.shoot(s,k,eye,S.norm(S.sub(b.c,eye)));
    assert(s.decor.length>=2);
    const floor=s.decor.find(b=>b.mount[1]);
    for(const b of s.decor){
      assert(!s.bodies.includes(b));
      if(b===floor) continue;
      assert(paint(b,0));
      assert(!b.mount && !b.sleep);
      walls++;
    }
    if(floor){
      // Walk out of the stack of moving boxes for a clear view of the last pot.
      if(i===24) eye.splice(0,3,3,1.6,-1.5);
      assert(floor.mount && paint(floor,1));
      advance(s,120);
      assert(floor.trips>0,'pot stuck in stop '+(i+1));
      pots++;
    }
  }
  assert.equal(walls,49);
  assert.equal(pots,25);
});
test('take a clock off a hook, carry and throw it',()=>{
  const s=S.newState(0), b=s.decor[0];
  Object.assign(s.p,{e:S.add(b.c,S.mul(b.mount,1.3)),yaw:-Math.PI/2,pitch:0});
  assert(S.grab(s));
  assert(s.held===b && !b.mount);
  const coach=new Coach();
  coach.start(s);
  coach.frame(1/60);
  assert.equal(coach.now.do,'drop');
  s.p.yaw=0;
  advance(s,35);
  assert(b.held && b.c[2]<b.home[2]-.5);
  S.letGo(s,[0,0,-1],9);
  assert(!s.held && b.v[2]<-8);
});
end();
