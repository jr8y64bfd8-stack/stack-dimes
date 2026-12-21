import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map();
const Night=new Function('localStorage',readFileSync(new URL('night-model.js',import.meta.url),'utf8')+';return NightModel')({
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
});
for(const hz of [20,60,120]){
  store.clear();
  for(let i=0;i<5;i++){
    const m=new Night();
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
      while(!m.ready)assert.equal(m.feed(i,true),2);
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
store.clear();
for(let i=0;i<5;i++){
  const pet=new Night();
  for(let strength=0;strength<=12;strength++){
    const expected=[1,3,6,10].filter(n=>strength>=n).length;
    assert.equal(new Night().growth(i).stage,expected);
    pet.feed(i,false);
  }
}
console.log('Growth thresholds and persistence passed.');
