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
  assert.equal(new Guide().line(g.s,g.hands,1/60),'Deep End · Try a high dive');
});
test('Pip and Kevin get off before a train ride',()=>{
  for (const name of ['Pip','kevin']) {
    const g=play(), b=g.body(name);
    if(name==='kevin') g.travel('Gum Garden');
    g.take(b);
    const before=[...b.c];
    g.travel(name==='Pip'?'Home':'Escalator').wait(.6);
    assert(!g.s.held && !b.held && !homeCount(g.s));
    assert(len(sub(before,b.c))<3 && !b.homed);
    assert.match(new Guide().line(g.s,g.hands,1/60),/Pip|Kevin/);
  }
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
test('goats wait until the platform is clear',()=>{
  for(const name of ['Goat Field','Goat Rock']){
    const g=play().travel(name).wait(4);
    assert(!g.seen.butt && !g.seen.bleat,name);
  }
});
import { castWalls, forward } from '../sim.js';
test('the first view looks down the platform and up at the laundry',()=>{
  const g=play();
  for(const name of ['Goat Rock','Track 2','Car Wash']){
    g.travel(name);
    assert(!castWalls(g.at,forward(g.s),8),name);
    if(name==='Car Wash') assert(g.p.pitch>.5);
    if(name==='Track 2') assert(g.p.yaw<-2.6);
  }
});
import { clearPlatform } from '../transit.js';
test('arrival clears the old sign and speech bubbles',()=>{
  const classes=new Set(['go']), quiet={goat:3},talk={goat:4};
  let removed=0;
  const bubbles=[{el:{remove(){removed++}}}];
  clearPlatform({classList:{remove:k=>classes.delete(k)}},bubbles,quiet,talk);
  assert(!classes.has('go'));
  assert(!bubbles.length && removed===1 && !quiet.goat && !talk.goat);
});
end();
