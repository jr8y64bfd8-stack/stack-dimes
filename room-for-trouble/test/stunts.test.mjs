import assert from 'node:assert/strict';
import { suite, dice, SEED } from './kit.mjs';
import { Player } from './player.mjs';
import { keep } from '../world.js';
import { gates, ghostAt, pin, toggleWeek } from '../stunts.js';
import { combineBooks, daily, weekly } from '../clubBook.js';

const {test,end}=suite();
function play(saved){
  dice(SEED);
  return new Player('out',{saved}).wait(.6);
}
function lap(g) {
  pin(g.s,'lap');
  const c=g.s.out.club;
  for (let i=0;i<gates.length;i++) {
    const [x,,z]=gates[i];
    g.go(x,z,{near:.55,max:10});
    assert.equal(c.race?.next ?? gates.length,i+1);
  }
  return c.book.best;
}
test('a complete footrace, then follow the saved ghost',()=>{
  const g=play(), best=lap(g);
  assert(best.time>9 && best.time<36);
  assert(g.seen.finishLap && g.s.out.club.book.stamps.lap);
  const fresh=play(keep(g.s)), record=fresh.s.out.club.book.best;
  assert.deepEqual(record,best);
  const at=[];
  assert(ghostAt(record,0,at));
  assert(Math.abs(at[0]-9)<2);
  assert(ghostAt(record,record.time,at) && at.every(Number.isFinite));
  assert(!ghostAt(record,record.time+.1,at));
  assert(lap(fresh).time<=best.time);
  return best.time.toFixed(2)+' seconds';
});
test('a ghost jumps across a door and a broken replay gets discarded',()=>{
  const best={time:.1,path:[5,10,20,0,905,10,20,1]}, p=[];
  ghostAt(best,.05,p);
  assert.equal(p[0],.5);
  assert(!combineBooks({best:{...best,time:8}}).best);
  assert.equal(combineBooks({best},{best:{time:.12,path:best.path}}).best.time,.1);
});
test('walk around the parked train to get the secret paint',()=>{
  const g=play();
  g.go(9,34).go(9,40).go(0,40);
  assert(g.s.out.club.book.stamps.secret && g.seen.souvenir);
  assert(play(keep(g.s)).s.out.club.book.stamps.secret);
});
test('throw a cone into the luggage and start a chain',()=>{
  const g=play(), c=g.s.out.club;
  const cone=g.s.out.cargo.find(b=>b.home[0]===.7);
  g.take(cone).look([-1.3,0,29.9]).wait(.3);
  assert.equal(g.press(0),'throw');
  g.wait(2.8);
  assert(g.seen.kickup>=3 && g.seen.chainEnd===1,JSON.stringify(g.seen));
  assert.equal(c.book.chain,g.seen.kickup);
  assert(c.book.stamps.chain);
  assert(!c.waves.length && !c.throws.size);
  return c.book.chain+' props';
});
test('the weekly switch changes throws only when enabled',()=>{
  for(let week=0;week<3;week++){
    const g=play(), c=g.s.out.club;
    toggleWeek(g.s,week*7);
    assert.equal(c.twist,week);
    g.take(g.s.out.cargo.find(b=>b.home[0]===-1.3)).look([15,1.6,30]).wait(.25);
    assert.equal(g.press(0),'throw');
    g.wait(4.5);
    assert.equal(g.seen.kickup||0,[3,0,1][week]);
    toggleWeek(g.s);
    assert.equal(c.twist,null);
  }
  assert.equal(new Set(Array.from({length:6},(_,i)=>daily(i))).size,6);
  assert.equal(weekly(4),weekly(10));
});
test('a direct case hit carries farther than empty platform',()=>{
  const counts=[];
  for(const [x,z] of [[4,28],[2,25],[-1.3,29.9],[-7,24]]){
    const g=play(), b=g.s.out.cargo.find(b=>b.home[0]===.7);
    g.take(b).look([x,0,z]).wait(.3);
    assert.equal(g.press(0),'throw');
    g.wait(2.8);
    if(x===-1.3) assert.equal(b.struck?.it?.cargo,'case');
    counts.push(g.seen.kickup);
  }
  assert(counts[0]===1 && counts[2]>=3 && new Set(counts).size>=3,counts.join());
  return counts.join(', ');
});
end();
