import assert from 'node:assert/strict';
import { suite, dice, SEED } from './kit.mjs';
import { Player, f1 } from './player.mjs';
import { docks } from '../crossings.js';
import { Guide } from '../guide.js';
const {test,end}=suite();
const play=()=>{dice(SEED);return new Player('out').wait(.5)};

// Existing Express stops only get us to the island. Walk the rest with the stick.
const paths=[
  ['Train',[9,33],[15,36]], ['Lower Deck'],
  ['Lower Deck'], ['Track 2',[2,100],[3,95]],
  ['Lower Deck'], ['Deep End'],
  ['Deep End',[41,61],[60,61]], ['Twins'],
  ['Twins',[108,41]], ['Goat Rock',[75,-5]],
  ['Goat Rock'], ['Goat Field'],
  ['Goat Rock'], ["Tiny's Place"],
  ["Tiny's Place",[53,-75]], ['Greenhouse',[12,-105],[15,-96]],
  ['Greenhouse',[12,-105],[15,-96]], ['Train',[-10.5,16],[-10.5,-12.4],[0,-12],[0,-23],[10,-26],[11,-33]],
  ['Greenhouse',[-29,-111]], ['Car Wash',[-85,-102],[-67,-102]],
  ['Car Wash',[-85,-102],[-72,-102]], ['Well',[-73,-31],[-70,-42]],
  ['Well'], ['Gum Garden',[-35,9],[-35,-12],[-32,-16]],
  ['Escalator',[-86,-17]], ['Court'],
  ['Greenhouse',[-29,-111],[-29,-128],[-19,-128]], ['Big Block view']
];
function board(i) {
  const d=docks[i], [station,...walk]=paths[i], g=play().travel(station);
  return approach(g,d,walk);
}
function approach(g,d,walk,stick=1) {
  for(const [x,z] of walk) g.go(x,z);
  const [x,,z]=d.a;
  g.go(x-d.dx*2,z-d.dz*2,{slow:true,near:.14}).wait(.1);
  assert.match(new Guide().line(g.s,g.hands,.016),/arrows/,f1(g.at));
  g.look([x,g.at[1],z]);
  assert(g.until(()=>g.s.crossing,1.5,()=>g.toward(x,z,stick)),'missed '+f1(g.at));
  assert.equal(g.s.crossing.d,d);
  return g;
}
docks.forEach((d,i)=>test(i+' '+d.kind+' from '+d.from+' to '+d.to,()=>{
  const g=board(i), [x,y,z]=d.b;
  let last=g.at.slice(), min=g.feet, max=min;
  g.watch=()=>{
    const pos=g.at;
    assert(Math.hypot(...pos.map((v,j)=>v-last[j]))<1,'skipped part of the gap');
    last=pos.slice(); min=Math.min(min,g.feet); max=Math.max(max,g.feet);
  };
  assert(g.until(()=>!g.s.crossing && g.p.ground,7),'still airborne '+f1(g.at));
  const goats=d.to==='Goat Rock' || d.from==='Goat Rock' && d.to==='Home';
  const hits=g.s.butts;
  g.wait(goats?2.5:.75);
  if(goats) assert.equal(g.s.butts,hits,'hit by a goat on arrival');
  assert(!g.s.falls && g.p.ground && Math.abs(g.feet-y)<.1 && Math.hypot(g.at[0]-x,g.at[2]-z)<4,'landed '+f1(g.at));
  if(d.kind==='Rope swing') assert(min<Math.min(d.a[1],y),'no dip');
  if(d.kind==='Catapult'||d.kind==='Double spring') assert(max>Math.max(d.a[1],y)+6);
}));
test('boarding at a slow walk still catches the zip line',()=>{
  const g=approach(play(),docks[0],[[9,33],[15,36]],.25);
  g.wait(4);
  assert(g.p.ground && Math.hypot(g.at[0]+2,g.at[2]-58)<1);
});
test('boarding ignores a sideways step off the landing pad',()=>{
  const g=board(0).wait(4);
  assert(g.p.ground && !g.s.crossing);
  g.wait(.15,{x:.92,y:-.35});
  assert(g.p.ground && !g.s.crossing,'sent back to Home while sidestepping');
});
test('walk across the suspension bridge in both directions',()=>{
  const g=play().travel('Gum Garden');
  g.go(-41,14).go(-76,14).go(-41,14).wait(.4);
  assert(!g.s.falls && g.p.ground && Math.abs(g.feet)<.1);
});
test('leave a swing early and keep the speed',()=>{
  const g=board(4).wait(1.27);
  assert(g.s.crossing);
  g.jump().frame();
  assert(!g.s.crossing && g.p.v[0]>10 && g.p.v[1]>0);
});
for(const i of [4,5,20,21]) test('jump at the bottom of the swing to '+docks[i].to,()=>{
  const g=board(i), d=docks[i];
  assert(g.until(()=>g.p.v[1]<-4,3) && g.until(()=>g.p.v[1]>=0,2));
  const speed=Math.hypot(...g.p.v);
  g.jump().frame();
  assert(!g.s.crossing && !g.p.ground && Math.abs(Math.hypot(...g.p.v)-speed)<1);
  assert(g.until(()=>g.p.ground,3),'missed the bank from '+d.from);
  g.wait(.8);
  const beyond=(g.at[0]-d.b[0])*d.dx+(g.at[2]-d.b[2])*d.dz;
  assert(!g.s.falls && g.p.ground && Math.abs(g.feet-d.b[1])<.1 && beyond>-2,'landed '+f1(g.at));
  if(d.to==='Deep End') assert(beyond>21 && !g.seen.boing,'did not clear the pool');
});
test('Express cancels the old cable and its directions',()=>{
  const g=board(0).wait(.7);
  g.travel('Train').wait(.7);
  assert(!g.s.crossing && !g.s.out.dock && g.p.ground && Math.abs(g.at[0])<1);
});
test('leave the parked train and ride a loop back to Home without the Express',()=>{
  const g=play();
  for(const [i,...way] of [
    [0,[9,33],[15,36]],
    [4,[2,63]],
    [6,[39.5,69],[39.5,61],[58,61]],
    [8,[90,61],[90,44]],
    [10,[69,-5],[66,-11]]
  ]) {
    const d=docks[i];
    approach(g,d,way);
    assert(g.until(()=>!g.s.crossing && g.p.ground,7));
    g.wait(.8);
    assert(!g.s.falls && Math.hypot(g.at[0]-d.b[0],g.at[2]-d.b[2])<4,d.to+' '+f1(g.at));
  }
  assert(!g.s.trips && !g.seen.wrap && !g.s.butts);
});
test('carry a suitcase down the zip line and stay put at the other end',()=>{
  const g=play(), luggage=g.s.out.cargo.find(b=>b.it.cargo==='case');
  g.take(luggage);
  approach(g,docks[0],[[9,33],[15,36]]);
  g.wait(5);
  assert(g.s.held===luggage && luggage.held);
  assert(!g.s.crossing && g.p.ground && Math.hypot(g.at[0]+2,g.at[2]-58)<1);
});
function withCase(i) {
  const g=play(), luggage=g.s.out.cargo.find(b=>b.it.cargo==='case');
  const [station,...walk]=paths[i];
  g.take(luggage).travel(station);
  approach(g,docks[i],walk);
  assert(g.s.held===luggage && luggage.held);
  return {g,luggage};
}
for(const i of [2,20]) test('keep a suitcase on the '+docks[i].kind+' to '+docks[i].to,()=>{
  const {g,luggage}=withCase(i);
  const [x,,z]=docks[i].b;
  g.watch=()=>assert(g.s.held===luggage && luggage.held,'dropped mid-ride at '+f1(g.at));
  assert(g.until(()=>!g.s.crossing && g.p.ground,6));
  g.wait(.5);
  assert(Math.hypot(g.at[0]-x,g.at[2]-z)<1);
});
test('throw the suitcase off the air lift and keep riding',()=>{
  const {g,luggage}=withCase(2);
  g.wait(1).press(0);
  assert(g.s.crossing && !g.s.held && !luggage.held && g.seen.throw);
  assert(g.until(()=>!g.s.crossing && g.p.ground,5));
  assert(!g.s.held && g.feet>18);
});
// Set down a few steps in front of a ramp, facing it. Everything after that is thumbs.
function facing(d,back=3.2) {
  const g=play(), p=g.p, e=[d.a[0]-d.dx*back,d.a[1]+1.6,d.a[2]-d.dz*back];
  Object.assign(p,{e,v:[0,0,0],h:1.6,ground:true,yaw:Math.atan2(-d.dx,-d.dz),pitch:0,safe:[...e]});
  g.s.out.was=[...e]; g.sign();
  return g;
}
const ahead=(g,d)=>g.toward(d.a[0]+d.dx*40,d.a[2]+d.dz*40);
const landed=(g,d,near=4)=>!g.s.falls && Math.hypot(g.at[0]-d.b[0],g.at[2]-d.b[2])<near;
test('run and jump for any ride and it still takes you',()=>{
  for(const d of docks) for(const from of [2.6,1.5]) {
    const g=facing(d);
    let jumped=false;
    assert(g.until(()=>g.s.crossing,2.5,()=>{
      if(!jumped && (d.a[0]-g.at[0])*d.dx+(d.a[2]-g.at[2])*d.dz<from) { jumped=true; g.jump(); }
      return ahead(g,d);
    }),`jumped past the ${d.kind} from ${d.from}`);
    assert.equal(g.s.crossing.d,d);
    assert(g.until(()=>!g.s.crossing && g.p.ground,8) && landed(g,d),`${d.kind} to ${d.to} dropped you at ${f1(g.at)}`);
  }
});
test('Jump in the first moment of a ride is ignored',()=>{
  for(const i of [0,2,4,6,12]) for(const t of [.1,.3,.6]) {
    const d=docks[i], g=facing(d,2);
    assert(g.until(()=>g.s.crossing,2,()=>ahead(g,d)));
    g.wait(t).jump().frame();
    assert(g.until(()=>!g.s.crossing && g.p.ground,8) && landed(g,d),d.kind+' let go at '+t);
  }
});
test('letting go of a swing a little late still lands on the bank',()=>{
  for(const i of [4,5,20,21]) for(const u of [.5,.68,.74,.78,.82]) {
    const d=docks[i], g=facing(d,2);
    assert(g.until(()=>g.s.crossing,2,()=>ahead(g,d)) && g.until(()=>g.s.crossing?.u>=u,6));
    g.jump().frame();
    assert(!g.s.crossing && g.until(()=>g.p.ground,4),`${d.to} at ${u}`);
    g.wait(.5);
    assert(landed(g,d,32),`${d.to} at ${u} ended at ${f1(g.at)}`);
  }
});
test('somebody standing on the pad goes over first',()=>{
  for(const i of [6,10,12,14,25]) {
    const d=docks[i], g=facing(d,2.6), b=g.body('pete');
    b.c=[d.a[0],d.a[1]+b.half[1]+.02,d.a[2]]; b.v=[0,0,0]; b.pin=b.off=b.idle=b.sleep=false; b.good=[...b.c]; g.sign();
    assert(g.until(()=>g.s.crossing,2.5,()=>ahead(g,d)),d.kind+' never started');
    assert(g.seen.flung && b.v[1]>4,'he stayed where he was');
    assert(g.until(()=>!g.s.crossing && g.p.ground,8) && landed(g,d),`${d.kind} to ${d.to}: he was in the way`);
  }
});
test('hold on to a suitcase all the way down and back out of the sky',()=>{
  const g=play(), b=g.s.out.cargo.find(b=>b.it.cargo==='case');
  g.take(b).wait(.3);
  const safe=g.p.safe, e=[30,-3,55];
  Object.assign(g.p,{e,ground:false,safe}); b.c=[30,-3.5,53.5]; g.sign();
  assert(g.until(()=>g.s.falls,8) && g.s.held===b,'let go on the way down');
  assert(g.until(()=>g.p.ground,8)); g.wait(.4);
  assert(g.s.held===b && b.held,'let go on landing');
});
test('the bridge has railings',()=>{
  const g=play().travel('Gum Garden').go(-41,14).go(-60,14);
  g.wait(1.2,g.toward(-60,40)).wait(1.2,g.toward(-60,-12)).wait(.5);
  assert(!g.s.falls && g.p.ground,'walked off the side');
});
test('a door in the middle of a ride ends it',()=>{
  const g=board(0).wait(1);
  assert(g.s.crossing);
  g.s.trips++; g.sign(); g.frame();
  assert(!g.s.crossing,'still on the cable after going through a door');
});
test('goats wait for a zip rider to touch down',()=>{
  const g=board(8);
  let near=false;
  assert(g.until(()=>!g.s.crossing,6,()=>{
    for(const a of g.s.actors) if(a.kind==='goat' && Math.hypot(a.b.c[0]-g.at[0],a.b.c[2]-g.at[2])<14) {
      near=true;
      assert.equal(a.mode,'idle');
    }
    return {y:1};
  }));
  assert(near && !g.s.butts);
});
end();
