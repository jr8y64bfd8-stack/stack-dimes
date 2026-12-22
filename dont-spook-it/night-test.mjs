import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map();
const Night=new Function('localStorage',readFileSync(new URL('night-model.js',import.meta.url),'utf8')+';return NightModel')({
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
});
for(let i=0;i<5;i++){
  store.clear();
  let day=0;
  const m=new Night({day:()=>String(day)});
  m.select(i);
  assert.equal(m.ready,false);
  assert.equal(m.feed(i,false),1);
  assert.ok(m.ready);
  for(let n=1;n<=5;n++){
    m.select(i);
    assert.equal(m.wave,n);
    m.choose(5);
    assert.equal(m.wave,n,'Locked nights stay locked');
    day++;
    for(let k=0;!m.ready&&k<2;k++)assert.equal(m.feed(i,true),2);
    if(!m.ready){day++;for(let k=0;!m.ready&&k<2;k++)m.feed(i,true)}
    assert.ok(m.ready);
    assert.equal(m.win(),true);
    m.choose(1);
    assert.equal(m.win(),false,'Replaying an old night is not new');
    const restored=new Night();
    restored.select(i);
    assert.equal(restored.pet.wins,n);
    assert.equal(restored.strength,m.strength);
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
console.log('Five friends, five nights, locks, replays, feeding, saves and legacy credit passed.');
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

// Two live games share the same storage. An earlier reader must not roll back a win or cap.
store.clear();
const first=new Night();
first.feed(0,true);
const second=new Night();
first.win();
second.feed(1,false);
assert.equal(new Night().team[0].wins,1);
assert.equal(first.feed(0,true),2);
assert.equal(second.feed(0,true),0);
assert.equal(new Night().team[1].food,1);
let active=true;
const stale=new Night({canSave:()=>active});
active=false;
store.clear();
stale.feed(1,true);
stale.win();
assert.equal(store.size,0);
let date='Mon';
const midnight=new Night({day:()=>date}),meal=midnight.meal(0);
meal.take(true);meal.take(false);
date='Tue';
assert.equal(meal.take(true),2);
assert.equal(meal.take(false),null);
assert.equal(midnight.remaining(0),2);

// Run the actual iOS bridge against a partial web save and mock Preferences.
class Storage {
  setItem(k,v){this[k]=String(v)}
  getItem(k){return this[k]??null}
}
const local=new Storage(),backup=new Map([['spook-volume','50'],['spook-won','5'],['other','ignore']]);
local.setItem('spook-volume',70);
const Preferences={
  async keys(){return {keys:[...backup.keys()]}},
  async get({key}){return {value:backup.get(key)}},
  async set({key,value}){backup.set(key,value)}
};
const app={Capacitor:{Plugins:{Preferences}}};
new Function('window','Storage','localStorage',readFileSync(new URL('../dont-spook-it-app/native.js',import.meta.url),'utf8'))(app,Storage,local);
await app.spookRestore;
assert.equal(local.getItem('spook-won'),'5');
assert.equal(backup.get('spook-volume'),'70');
assert.equal(local.getItem('other'),null);
local.setItem('spook-won',4);
assert.equal(backup.get('spook-won'),'4');
// A backup that never answers can't stop the game, and isn't written over that time.
const stuck=new Map([['spook-won','5']]),fresh=new Storage();
class Storage2 extends Storage {}
const app2={Capacitor:{Plugins:{Preferences:{keys:()=>new Promise(()=>{}),set:async({key,value})=>{stuck.set(key,value)}}}}};
const began=Date.now();
new Function('window','Storage','localStorage',readFileSync(new URL('../dont-spook-it-app/native.js',import.meta.url),'utf8'))(app2,Storage2,fresh);
await app2.spookRestore;
assert.ok(Date.now()-began<4000);
fresh.setItem('spook-won',1);
assert.equal(stuck.get('spook-won'),'5');
console.log('Concurrent saves, stale writers, midnight meal, partial native restore and a stuck backup passed.');
