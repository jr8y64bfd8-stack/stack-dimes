import assert from 'node:assert/strict';
import * as S from '../sim.js';
import { WORLD, begin } from '../world.js';
import { Coach } from '../coach.js';
import { latch } from '../plunger.js';
import { suite } from './kit.mjs';

const {test,end} = suite();
function advance(s, frames) {
  for (let i=0;i<frames;i++) S.step(s,{},1/120);
}
function yard(y=1.6) {
  const s = begin(S.newState(WORLD));
  s.plunger = true;
  Object.assign(s.p,{e:[24,y,49],yaw:Math.PI,pitch:.3,v:[0,0,0]});
  return s;
}
test('plunger reels to the wall, then releases on a gear change',()=>{
  const s=yard();
  assert(latch(s));
  const r=s.rope;
  assert.equal(r.at[2],58);
  r.reel=true;
  advance(s,75);
  assert(s.out.club.book.stamps.tow);
  assert(s.p.e[2]>53 && s.p.e[1]>2);
  assert(s.rope);
  s.plunger=false;
  advance(s,1);
  assert(!s.rope);
});
test('plunger keeps sideways speed on a taut swing',()=>{
  const s=yard(3);
  s.p.v=[5,0,0];
  assert(latch(s));
  const r=s.rope;
  advance(s,35);
  assert(s.rope && s.p.e[0]>25 && s.p.e[2]>49);
  assert(S.len(S.sub(r.at,s.p.e))<r.length+.05);
});
test('plunger skips empty sky, occupied hands, hoops and puzzle stops',()=>{
  const s=yard();
  assert(!latch(s,[0,1,0]));
  s.held=s.bodies[0];
  assert(!latch(s));
  s.held=null;
  s.out.run={};
  assert(!latch(s));
  const room=S.newState(0);
  room.plunger=true;
  const d=S.norm(S.sub(room.decor[0].c,room.p.e));
  assert(S.look(room,room.p.e,d));
  assert(!latch(room,d));
});
test('a live door breaks the seal without taking over either paint button',()=>{
  const s=yard();
  assert(latch(s));
  assert(S.shoot(s,0,s.p.e,S.forward(s)));
  advance(s,1);
  assert(s.rope);
  assert(S.shoot(s,1,s.p.e,S.norm([0,-1,2])));
  advance(s,1);
  assert(!s.rope && !latch(s));
});
test('plunger follows a moving prop and releases when it disappears',()=>{
  const s=yard(), b=s.bodies.find(b=>b.it?.cargo);
  b.c=[24,1.6,52];
  b.pin=true;
  assert(latch(s,[0,0,1]));
  assert.equal(s.rope.body,b);
  b.c[0]++;
  advance(s,1);
  assert.equal(s.rope.at[0],25);
  b.off=true;
  advance(s,1);
  assert(!s.rope);
});
test('all 25 stops have reachable hooks and paired doors drop the floor props',()=>{
  let walls=0, pots=0;
  for(let i=0;i<25;i++){
    const s=S.newState(i), [x,y,z]=S.LV.start, eye=[x,y+1.6,z];
    const paint=(b,k)=>S.shoot(s,k,eye,S.norm(S.sub(b.c,eye)));
    assert(s.decor.length>=1);
    const hooks=s.decor.filter(b=>!b.it.small); // (the rest is in trinkets.test)
    const floor=hooks.find(b=>b.mount[1]);
    for(const b of hooks){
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
  assert.equal(walls,29);
  assert.equal(pots,9);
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
test('a thrown case cannot lift its owner',()=>{
  const s=yard(), b=s.out.cargo.find(b=>b.it.cargo==='case');
  b.c=[24,3,49];
  s.held=b; b.held=true;
  S.letGo(s,[0,1,0],10);
  advance(s,18);
  latch(s,S.norm(S.sub(b.c,s.p.e)));
  if(s.rope) s.rope.reel=true;
  advance(s,36);
  assert(s.p.ground && s.p.e[1]<1.61);
});
test('loose decorations respect the speed ceiling',()=>{
  const s=S.newState(0),b=s.decor[0];
  b.mount=null;b.sleep=false;b.c=[0,1.6,1];b.v=[0,0,160];
  advance(s,1);
  assert(S.len(b.v)<=S.T.maxSpeed+.001);
});
test('a wall brush keeps the clock in hand',()=>{
  const s=S.newState(0), b=s.decor[0];
  Object.assign(s.p,{e:S.add(b.c,S.mul(b.mount,1.3)),yaw:-Math.PI/2,pitch:0});
  assert(S.grab(s));
  b.c=S.sub(b.c,S.mul([ -1,0,0 ],.45));
  assert(S.inSolid(b.c));
  advance(s,3);
  assert(!b.off && s.held===b && !S.inSolid(b.c));
});
for(const who of ['case','nub','clock']) test('yank '+who+' to the player',()=>{
  const s=yard();
  const b=s.bodies.find(b=>b.it?.cargo===who || b.name===who);
  if(who!=='clock'){ b.c=[24,1,55]; b.v=[0,0,0]; }
  const eye=[...s.p.e];
  assert(latch(s,S.norm(S.sub(b.c,eye))) && s.rope.body===b);
  advance(s,92);
  assert(!b.pin && S.len(S.sub(b.c,eye))<2.8,who+' at '+b.c);
  assert(!s.rope && S.len(S.sub(s.p.e,eye))<.2);
  if(who==='nub') assert(s.events.some(e=>e.k==='yank' && e.b===b));
});
test('a heavy upright passenger can tow you',()=>{
  const s=yard(), b=s.bodies.find(b=>b.name==='tiny');
  b.c=[24,.85,55];b.v=[0,0,0];
  assert(latch(s,S.norm(S.sub(b.c,s.p.e))));
  s.rope.reel=true; advance(s,26);
  assert(s.p.e[2]>49.5);
});
test('the opening view keeps props clear of Jump in both layouts',()=>{
  for(let i=0;i<25;i++){
    const s=S.newState(i),[x,y,z]=S.LV.start;
    for(const b of s.decor){
      if(b.it.small) continue;
      const [dx,dy,dz]=S.qRot(S.qConj(S.eyeQuat(s)),S.sub(b.c,[x,y+1.6,z]));
      if(dz>=0) continue;
      for(const [w,h,edge,base,fov] of [[932,430,59,16,64],[932,430,16,16,64],[430,932,14,30,86]]){
        const scale=h/(-2*dz*Math.tan(fov*Math.PI/360));
        const px=w/2+dx*scale,py=h/2-dy*scale;
        for(const button of [edge+121,w-edge-121]){
          assert(Math.hypot(px-button,py-(h-base-36))>36+.42*scale,
            'stop '+(i+1)+' '+w+' '+b.it.cargo+' '+px+' '+py);
        }
      }
    }
  }
});
end();
