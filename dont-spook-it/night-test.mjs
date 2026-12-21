import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map();
const Night=new Function('localStorage',readFileSync(new URL('night-model.js',import.meta.url),'utf8')+';return NightModel')({
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
});
for(const hz of [20,60,120]){
  store.clear();
  for(let i=0;i<5;i++){
    let day=0;
    const m=new Night({day:()=>String(day)});
    const advance=seconds=>{for(let j=0;j<hz*seconds;j++)m.step(1/hz)};
    m.select(i);
    assert.equal(m.start(),false);
    assert.equal(m.feed(i,false),1);
    assert.ok(m.start());
    m.hold();m.release();
    assert.equal(m.reason,'early');
    m.select(i);m.start();m.hold();advance(6);
    assert.equal(m.reason,'late');
    assert.equal(m.strength,1);
    for(let stage=1;stage<=5;stage++){
      m.select(i);
      assert.equal(m.wave,stage);
      day++;
      for(let n=0;!m.ready&&n<2;n++)assert.equal(m.feed(i,true),2);
      assert.ok(m.ready);
      assert.ok(m.start());
      m.hold();m.cancel();advance(4);
      assert.equal(m.phase,'wait');
      m.hold();advance(m.delay+.25);
      assert.equal(m.phase,'signal');
      m.release();m.release();advance(2);
      assert.equal(m.phase,'won');
      const restored=new Night();
      restored.select(i);
      assert.equal(restored.pet.wins,stage);
      assert.equal(restored.strength,m.strength);
    }
  }
}
store.clear();
store.set('spook-night-v1',JSON.stringify({team:[{strength:2}],points:1}));
store.set('spook-favs2','[0]');
store.set('spook-trail-v2','broken');
const before=store.get('spook-night-v1'),m=new Night();
assert.equal(m.strength,5);
m.feed(0,false);
assert.equal(new Night().strength,6);
assert.equal(store.get('spook-night-v1'),before);
console.log('Five friends, five nights, timing, cancellation, feeding, saves and legacy credit passed.');
for(const snacks of [[true,false,false],[false,true,false],[false,false,true],[false,false,false]]){
  store.clear();
  let day='Monday';
  const load=()=>new Night({day:()=>day}),pet=load(),meal=pet.meal(0);
  for(const favorite of snacks){
    assert.ok(!meal.full);
    assert.equal(meal.take(favorite),favorite?2:1);
  }
  assert.ok(meal.full);
  assert.equal(meal.take(true),null);
  assert.equal(load().strength,snacks.includes(true)?4:3);
  assert.equal(load().feed(0,true),snacks.includes(true)?0:1);
  assert.equal(load().meal(0).take(false),0);
  assert.equal(load().feed(1,true),2);
  day='Tuesday';
  assert.equal(load().remaining(0),4);
  assert.equal(load().meal(0).take(true),2);
  assert.equal(load().strength,6);
}
// Neither care nor food alone advances any of the five species.
for(let i=0;i<5;i++){
  store.clear();
  let day=0,love=0;
  const load=()=>new Night({day:()=>String(day),love:()=>love});
  for(const [stage,strength,hearts] of [[1,1,1],[2,5,2],[3,12,3],[4,20,5]]){
    while(load().growth(i).strength<strength-1){
      if(!load().remaining(i))day++;
      assert.equal(load().feed(i,false),1);
    }
    love=hearts*10;
    assert.equal(load().growth(i).stage,stage-1);
    love--;
    if(!load().remaining(i))day++;
    load().feed(i,false);
    assert.equal(load().growth(i).stage,stage-1);
    assert.equal(load().growth(i).needs,'Needs 1 more heart');
    love++;
    assert.equal(load().growth(i).stage,stage);
  }
  assert.equal(day,4);
  assert.equal(load().feed(i,true),0);
}
store.clear();
store.set('spook-trail-v2',JSON.stringify([{food:10,wins:4},{food:3,wins:1}]));
const migrated=new Night();
assert.equal(migrated.growth(0).stage,4);
assert.equal(migrated.wave,5);
assert.equal(migrated.growth(1).stage,2);
migrated.feed(1,true);
assert.equal(new Night().growth(0).stage,4);
assert.equal(new Night().growth(1).stage,2);
assert.equal(new Night().remaining(1),2);
console.log('Meal order, cap, rollover, hearts, growth thresholds and old stages passed.');
