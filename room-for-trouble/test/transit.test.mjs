import assert from 'node:assert/strict';
import { suite, dice, SEED } from './kit.mjs';
import { Player } from './player.mjs';
import { lines, ride } from '../transit.js';
import { pin, gates } from '../stunts.js';
import { homeCount } from '../world.js';
import { Guide } from '../guide.js';
import { len, sub } from '../sim.js';
const {test,end}=suite();
const play=()=>{dice(SEED);return new Player('out').wait(.5)};
const stops=lines.flatMap(([, , stations])=>stations);
test('a stable platform at every station with a case in hand',()=>{
  const g=play(), b=g.s.out.cargo.find(b=>b.it.cargo==='case');
  assert.equal(new Set(stops.map(stop=>stop[0])).size,20);
  g.take(b);
  for(const [name,,x,y,z] of stops){
    g.travel(name).wait(.4);
    assert(g.p.ground && Math.abs(g.feet-y)<.05 && Math.hypot(g.at[0]-x,g.at[2]-z)<4,name+' '+g.at);
    assert.equal(g.s.held,b,name);
    assert(len(sub(b.c,g.at))<2.4,name);
    assert(g.p.safe && len(sub(g.p.safe,g.at))<.3,name);
  }
  assert.equal(g.s.trips,0);
  assert(!g.s.out.score && !g.seen.swish && !g.seen.hoop && !g.seen.wrap);
});
test('early travel replaces the introduction with the stop activity',()=>{
  const g=play().travel('Deep End').wait(.4);
  assert.equal(new Guide().line(g.s,g.hands,1/60),'Try a high dive');
});
test('Pip rides home but only counts once put down',()=>{
  const g=play(), pip=g.body('Pip');
  g.take(pip).travel('Goat Rock').wait(.6);
  const guide=new Guide();
  for(let i=0;i<90;i++) guide.line(g.s,g.hands,1/60);
  assert.match(guide.line(g.s,g.hands,1/60),/Fast travel.*Home.*Pip/);
  g.travel('Home').wait(.6);
  assert(g.s.held===pip && !homeCount(g.s));
  g.grabButton();
  assert(g.until(()=>pip.homed,5));
  assert.equal(homeCount(g.s),1);
});
test('travel preserves two doors and steps around a floor door',()=>{
  const g=play();
  g.portal(0,[0,0,26]);
  g.go(0,28).portal(1,[0,0,32]);
  const doors=g.s.portals.map(k=>k.c.slice());
  g.travel('Court').wait(.35).travel('Train').wait(.8);
  assert.deepEqual(g.s.portals.map(k=>k.c),doors);
  assert(g.p.ground && !g.s.trips && len(sub(g.at,doors[1]))>2);
});
test('a train ride ends a timed run and preserves ordinary dares',()=>{
  const g=play(), c=g.s.out.club;
  pin(g.s,'lap');
  g.go(gates[0][0],gates[0][2],{near:.5});
  assert.equal(c.race.next,1);
  g.jump().wait(.25).travel('Well').wait(.3);
  assert(!c.pin && !c.race && !c.book.best && g.p.ground);
  pin(g.s,'flower');
  g.travel('Bloom Depot').wait(.4);
  assert.equal(c.pin,'flower');
});
test('no train ride inside a puzzle or to an unknown station',()=>{
  const g=play();
  assert(!ride(g.s,'missing'));
  const stop=new Player(0);
  assert(!ride(stop.s,'Home'));
});
end();
