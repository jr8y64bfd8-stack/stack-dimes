import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map();
const Night=new Function('localStorage',readFileSync(new URL('night-model.js',import.meta.url),'utf8')+';return NightModel')({
  getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)
});
// Snacks in Your woods: a few a day for each friend, on the calendar.
let day='Monday';
const load=(love=0)=>new Night({day:()=>day,love:()=>love});
assert.equal(load().feed(0,true),2);
assert.equal(load().feed(0,false),1);
assert.equal(load().feed(0,true),1,'The daily cap can cut a favorite short');
assert.equal(load().feed(0,true),0);
assert.equal(load().remaining(0),0);
assert.equal(load().feed(1,true),2,'Every friend has its own cap');
day='Tuesday';
assert.equal(load().remaining(0),4);
assert.equal(load().team[0].strength,4);

// The meal after a round. No daily cap. The favorite fills it up whenever it comes.
// `extra` is the Copycat's mask: 1 on every finished meal, favorite or not, first time or replay. 2 once it's gold.
for(const [snacks,top,extra,total] of [[[1],4,0,4],[[0,1],4,0,4],[[0,0,1],4,0,4],[[0,0,0],4,0,3],[[1],2,0,2],[[0,1],2,0,2],[[0,0,0],2,0,1],
  [[1],4,1,5],[[0,1],4,1,5],[[0,0,1],4,1,5],[[0,0,0],4,1,4],[[1],2,1,3],[[0,1],2,1,3],[[0,0,0],2,1,2],[[1],4,2,6],[[0,0,0],4,2,5]]){
  const before=load().team[2].strength,meal=load().meal(2,{top,extra});
  for(const favorite of snacks){assert.ok(!meal.full);meal.take(!!favorite)}
  assert.ok(meal.full);
  assert.equal(meal.take(true),null);
  assert.equal(meal.total,total);
  assert.equal(load().team[2].strength,before+total);
}
assert.equal(load().remaining(2),4,'Winning never uses up the daily snacks');

// Growing up takes strength. The last step also takes every heart.
for(let i=0;i<5;i++){
  store.clear();
  const at=(strength,love=0)=>{const m=load(love);m.team[i].strength=strength;m.save();return load(love).growth(i)};
  for(const [stage,strength] of [[1,8],[2,18],[3,30]]){
    assert.equal(at(strength-1).stage,stage-1);
    assert.equal(at(strength).stage,stage);
  }
  assert.equal(at(44,50).stage,3);
  assert.equal(at(60,49).stage,3);
  assert.match(at(60,49).goal,/Legendary at 45 and 5 hearts/);
  assert.equal(at(45,50).label,'Legendary');
  assert.equal(at(65,50).label,'Legendary +1');
  assert.equal(at(86,50).goal,'Legendary +3 at 105');
}
// Walking away from a half-eaten meal keeps what was eaten, but the mask only pays for a full one.
{const before=load().team[3].strength,meal=load().meal(3,{top:4,extra:1});meal.take(false);assert.deepEqual([meal.full,meal.total,load().team[3].strength-before],[false,1,1])}
console.log('Daily snacks, meals and growing up passed.');

// Older saves: the same care is worth twice as much now, and nobody shrinks or loses anything.
store.clear();
store.set('spook-night-v1',JSON.stringify({team:[{strength:2}],points:1}));
store.set('spook-favs2','[0]');
store.set('spook-trail-v2','broken');
const older=[store.get('spook-night-v1'),store.get('spook-trail-v2')];
assert.equal(load().team[0].strength,10);
assert.equal(load().growth(0).stage,2);
load().feed(0,false);
assert.equal(load().team[0].strength,11);
assert.deepEqual([store.get('spook-night-v1'),store.get('spook-trail-v2')],older,'Older saves stay as they were');
store.clear();
store.set('spook-trail-v2',JSON.stringify([{food:10,wins:4},{food:3,wins:1},{food:20,legacy:0,wins:5,day:'Tuesday',earned:4},{food:1,legacy:3},{food:-4,wins:99}]));
store.set('spook-pals',JSON.stringify([{love:0},{love:0},{love:50},{love:0},{love:0}]));
let old=new Night({day:()=>day});
assert.deepEqual(old.team.map(t=>t.strength),[20,6,40,2,0]);
assert.deepEqual(old.team.map((t,i)=>old.growth(i).stage),[4,2,4,3,0]);
assert.deepEqual(old.team.map(t=>t.guards),[4,1,5,0,5]);
assert.equal(old.remaining(2),0,'Already fed today stays fed today');
old.feed(1,true);
old=new Night({day:()=>day});
assert.deepEqual([old.team[1].strength,old.growth(1).stage,old.growth(0).stage],[8,2,4]);
for(const broken of ['null','{}','[1,2]','[{"strength":-5,"legacy":9}]','[{"strength":1e99}]']){
  store.clear();store.set('spook-trail-v3',broken);
  for(const t of load().team)assert.ok(Number.isSafeInteger(t.strength)&&t.strength>=0&&t.legacy<=4,broken);
}
// The guard is the strongest friend you've won.
store.clear();
const crew=load();
crew.team.forEach((t,i)=>{t.strength=[3,9,9,30,1][i]});
assert.equal(crew.strongest(),3);
assert.equal(crew.strongest(3),1);
assert.equal(crew.guarded(1,5),5);
assert.deepEqual([load().team[1].strength,load().team[1].guards],[14,1]);

// Who beat which beast. Each pair counts once.
assert.equal(load().mark(2,4),true);
assert.equal(load().mark(2,4),false);
assert.deepEqual([load().met(2,4),load().met(2,3),load().count(4),load().pairs],[true,false,1,1]);
assert.equal(load().strongest(5,i=>i===4?40:0),4,'What a friend brings tonight counts too');
// Saves from before the board only know how many nights each friend won. Nobody loses one.
const board=m=>m.team.map(t=>t.beat);
const before=(guards,extra={})=>{store.clear();store.set('spook-trail-v3',JSON.stringify(guards.map(guards=>({strength:9,guards,...extra}))));return load()};
let kept=before([0,3,0,0,1]);kept.credit(4);
assert.deepEqual(board(load()),[0,0b111,0,0,0b1000]);
kept=before([9,2,0,0,0]);kept.credit(6);assert.deepEqual(board(kept),[31,0,0,0,0],'Only five beasts, however many nights');
kept=before([1,1,1,0,0]);kept.credit(0);assert.deepEqual(board(kept),[0,0,0,0,0]);
kept=before([1,1,1,0,0],{beat:0});kept.credit(3);assert.deepEqual(board(kept),[0,0,0,0,0],'A save that has the board is left alone');

// Two live games share the same storage. An earlier reader must not roll anything back.
store.clear();
const first=load(),second=load();
first.add(0,5);
second.feed(1,false);
assert.deepEqual([load().team[0].strength,load().team[1].strength],[5,1]);
assert.equal(first.feed(1,true),2);
assert.equal(load().team[1].strength,3);
let active=true;
const stale=new Night({canSave:()=>active});
active=false;
store.clear();
stale.feed(1,true);
stale.guarded(1,5);
assert.equal(store.size,0);
console.log('Old saves, broken saves, the strongest guard and two tabs passed.');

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
console.log('Partial native restore and a stuck backup passed.');
