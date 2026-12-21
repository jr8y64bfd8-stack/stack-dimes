import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let saved;
const key = 'spook-night-v1';
const store = {
  getItem(k) { assert.equal(k,key); return saved; },
  setItem(k,v) { assert.equal(k,key); saved=v; }
};
const model = new Function('localStorage',readFileSync(new URL('./night-model.js',import.meta.url),'utf8')+'\nreturn NightModel;');
const Night = model(store);

function play(n,hz,active) {
  n.start();
  for (let i=0; i<90*hz && ['fight','between'].includes(n.phase); i++) {
    if (active) {
      if (n.warning && n.dodge()) assert.equal(n.dodge(),false);
      if (n.special()) assert.equal(n.special(),false);
    }
    n.step(1/hz);
  }
}

for (let i=0; i<5; i++) {
  for (const hz of [20,60,120]) {
    saved = null;
    const n = new Night();
    n.select(i,0);
    play(n,hz,true);
    assert.equal(n.phase,'won');
    assert.equal(n.hp,n.maxHp);
    assert.equal(n.points,3);
    assert.equal(n.best,3);
    assert.equal(n.events.filter(v=>v==='burst').length,3);
    assert.equal(n.events.at(-1),'won');
    assert.ok(n.events.includes('evade'));
    n.step(2);
    assert.equal(n.special(),false);
    assert.equal(n.dodge(),false);
    assert.equal(n.points,3);
  }
}

saved = null;
const n = new Night();
play(n,60,false);
assert.equal(n.phase,'lost');
assert.equal(n.points,1);
assert.equal(n.hp,0);
assert.equal(n.events.at(-1),'lost');
n.start();
assert.equal(n.hp,100);
assert.equal(n.upgrade('strength'),false);
n.step(1000);
assert.equal(n.hp,100);
n.select(1,5);
assert.equal(n.hp,125);
assert.equal(n.damage,11);
assert.equal(n.upgrade('__proto__'),false);
assert.ok(n.upgrade('strength'));
assert.equal(n.damage,12);
assert.equal(n.upgrade('strength'),false);
const restored = new Night();
assert.equal(restored.best,1);
assert.equal(restored.stats.strength,0);
restored.select(1,5);
assert.equal(restored.stats.strength,1);
for (let i=0;i<2;i++) play(restored,60,true);
for (let i=0;i<5;i++) assert.ok(restored.upgrade('instinct'));
assert.equal(restored.upgrade('instinct'),false);
assert.ok(restored.upgrade('vitality'));
restored.start();
assert.equal(restored.hp,137);
restored.special();
assert.equal(restored.cooldown,3.75);
assert.equal(new Night().points,0);

for (saved of ['{','null','{"team":[{"strength":-1}],"points":"5"}']) {
  const fresh = new Night();
  assert.equal(fresh.damage,8);
  assert.equal(fresh.points,0);
}
const Private = model(null);
const guest = new Private();
play(guest,60,true);
assert.equal(guest.phase,'won');
console.log('Night passed: five friends at 20/60/120 Hz, timing, loss/retry, rewards, upgrades and storage.');
