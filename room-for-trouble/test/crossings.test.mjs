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
end();
