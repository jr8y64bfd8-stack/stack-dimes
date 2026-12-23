/* The trail: days, nights, keepsakes, old saves, and what each day's trick does to a round */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map(),read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const {Journey,CHARMS,TWISTS}=new Function('localStorage',read('journey-model.js')+';return {Journey,CHARMS,TWISTS}')({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)});
const fresh=(o)=>{store.clear();return new Journey(o)},at=j=>[j.nights,j.step];
/* A round or a night that starts and ends with nobody else around */
const round=j=>j.advance(j.mark()),win=j=>j.win(j.mark()),lose=j=>j.lose(j.mark());

// A new player: five rounds, then night, then the next day
let j=fresh();
assert.equal(store.size,0,'Just looking saves nothing');
assert.deepEqual([j.day,j.level,j.due,j.saved,j.told],[1,0,false,false,false]);
for(let night=1;night<=8;night++){
  for(let k=1;k<=5;k++){assert.ok(!j.due);assert.equal(win(j),false,'No night before five rounds');assert.equal(round(j),true);assert.equal(j.step,k)}
  assert.ok(j.due);
  assert.equal(round(j),false);assert.equal(j.step,5,'Rounds wait for the night');
  assert.equal(new Journey().due,true,'Closing the game keeps the night waiting');
  assert.deepEqual([lose(j),lose(j),lose(j),lose(j)],[true,true,true,false],'Three lessons a night');
  assert.ok(j.hunt(night).mercy>.5&&j.hunt(night-1).mercy===0,'Tries make tonight easier, not old nights');
  assert.equal(win(j),true);
  assert.deepEqual([j.day,j.step,j.tries,j.level],[night+1,0,0,night*5]);
  assert.equal(j.saved,night>=5);
  CHARMS.forEach((c,k)=>assert.equal(j.has(c.id),night>k,c.id));
  assert.equal(j.arrive(),night%5,'The next forest');
  assert.equal(j.arrive(),-1,'Only once a day');
}

// Everyone once a day, in an order that never changes
assert.deepEqual(Journey.order(1),[0,1,2,3,4]);
for(let d=1;d<400;d++){
  const o=Journey.order(d);
  assert.deepEqual([...o].sort(),[0,1,2,3,4]);
  assert.deepEqual(o,Journey.order(d));
  if(d>1)assert.notEqual(o[0],Journey.order(d-1)[4],'Same animal twice in a row on day '+d);
}
assert.ok(new Set(Array.from({length:40},(_,d)=>Journey.order(d+2).join(''))).size>20,'The order has to change');
assert.deepEqual([1,2,3,4,5].map(d=>Journey.twists(d)[0].id),['','long','twice','dark','lies']);
for(let d=6;d<40;d++){const t=Journey.twists(d);assert.equal(t.length,2);assert.ok(t[0]!==t[1]&&t.every(x=>x.id))}

// Saves from before the trail
for(const [level,wins,want] of [[0,0,[0,0]],[3,0,[0,3]],[5,0,[0,5]],[12,0,[0,5]],[12,1,[1,5]],[12,3,[2,2]],[2,5,[0,2]],[30,5,[4,5]],[25,4,[4,5]]])
  assert.deepEqual(at(fresh({level,wins})),want,`level ${level}, ${wins} nights`);
fresh({level:12,wins:3});
assert.deepEqual(at(new Journey({level:99,wins:5})),[2,2],'Old numbers only count once');
// Rounds that didn't fit in a day wait for the next one. Every day keeps at least one visit
j=fresh({level:12});
assert.deepEqual([...at(j),j.bank,j.total],[0,5,7,12]);
win(j);assert.deepEqual([...at(j),j.bank,j.total,j.credit],[1,4,3,12,4]);
assert.equal(new Journey({level:12}).bank,3,'What is left is saved');
round(j);win(j);assert.deepEqual([...at(j),j.bank,j.total],[2,3,0,13],'All twelve counted, plus the one just played');
round(j);round(j);win(j);assert.deepEqual([...at(j),j.credit],[3,0,0]);
for(let level=0;level<=40;level++)for(let wins=0;wins<=5;wins++){
  const k=fresh({level,wins});let played=0;
  assert.equal(k.total,level,'Nothing is lost on the way in');
  while(k.nights<12){if(k.due)win(k);else{round(k);played++}assert.equal(k.total,level+played)}
}
// The first trail already threw some away. The old round count brings them back, once
store.clear();store.set('spook-journey','{"nights":0,"step":5,"told":true,"tries":0,"arrived":1}');
assert.equal(new Journey({level:12}).bank,7);
assert.equal(new Journey({level:12}).bank,7,'and only once');
store.set('spook-journey','{"nights":2,"step":3,"told":true,"tries":0,"arrived":3}');
assert.equal(new Journey({level:13}).bank,0,'Nobody gets rounds they never played');
for(const broken of ['no','null','7','{"nights":-3,"step":77}','{"nights":"5"}']){store.clear();store.set('spook-journey',broken);const b=new Journey();assert.ok(b.nights===0&&b.step>=0&&b.step<=5,broken)}

/* Two tabs. Each test starts the same thing twice and finishes it in both orders. These are the audit's cases:
   an erased victory, a beast nobody fought, and one round that counted twice */
const saved=()=>{const k=JSON.parse(store.get('spook-journey'));return[k.nights,k.step,k.tries]};
const two=(nights,step)=>{const a=fresh();Object.assign(a,{nights,step,arrived:nights+1});a.save();return[a,new Journey()]};
{ // one tab wins the night, then the other loses it
  const[a,b]=two(0,5),A=a.mark(),B=b.mark();
  assert.equal(a.win(A),true);assert.equal(b.lose(B),false,'A late loss pays nothing');
  assert.deepEqual(saved(),[1,0,0],'and never takes the win back');assert.deepEqual(at(b),[1,0],'The slow tab catches up');
}
{ // the loss lands first
  const[a,b]=two(0,5),A=a.mark(),B=b.mark();
  assert.equal(b.lose(B),true);assert.equal(a.win(A),true);assert.deepEqual(saved(),[1,0,0]);
}
{ // both win the same night
  const[a,b]=two(0,5),A=a.mark(),B=b.mark();
  assert.deepEqual([a.win(A),b.win(B)],[true,false]);assert.deepEqual(saved(),[1,0,0],'One beast, one night');
}
{ // both win the same round, and a third starts after it
  const[a,b]=two(0,0),A=a.mark(),B=b.mark();
  assert.deepEqual([a.advance(A),b.advance(B)],[true,false]);assert.deepEqual(saved(),[0,1,0],'One round, one step');
  assert.equal(b.advance(b.mark()),true,'A new round in the same tab counts again');assert.deepEqual(saved(),[0,2,0]);
}
{ // a round left open while the other tab finishes the whole day
  const[a,b]=two(2,3),B=b.mark();
  round(a);round(a);win(a);assert.equal(b.advance(B),false);assert.deepEqual(saved(),[3,0,0]);
}
{ // two losses are two losses
  const[a,b]=two(0,5),A=a.mark(),B=b.mark();a.lose(A);b.lose(B);assert.deepEqual(saved(),[0,5,2]);
}
{ // the little saves (goal screen seen, new forest) can't roll anything back either
  const[a,b]=two(0,5);win(a);b.nights=0;b.step=5;b.tell();b.arrive();b.save();
  assert.deepEqual(saved(),[1,0,0]);assert.equal(JSON.parse(store.get('spook-journey')).told,true);
  const old=new Journey();old.nights=0;old.step=2;old.save();assert.deepEqual(saved(),[1,0,0],'An old copy never writes over a newer one');
}
{ // a tab still running the first trail saves without the reserve
  const c=fresh({level:12});store.set('spook-journey',JSON.stringify({nights:0,step:5,told:true,tries:1,arrived:1}));
  c.refresh();assert.deepEqual([c.bank,c.tries],[7,1]);
}
// A game that was erased stays erased
let live=true;const stale=new Journey({canSave:()=>live});live=false;store.clear();
round(stale);win(stale);stale.tell();lose(stale);stale.arrive();
assert.equal(store.size,0);

// Harder by the day, and strength pushes back
for(let l=1;l<80;l++)assert.ok(Journey.jumpy(l)>=Journey.jumpy(l-1)&&Journey.hard(l)>=Journey.hard(l-1)&&Journey.jumpy(l)<=6&&Journey.hard(l)<=1.75);
for(let s=1;s<200;s++)assert.ok(Journey.brave(s)<=Journey.brave(s-1)&&Journey.brave(s)>=.49);
for(let n=1;n<40;n++){assert.ok(Journey.need(n+1)>Journey.need(n));assert.ok(Journey.fierce(n)<=7&&Journey.beast(n)>=1&&Journey.beast(n)<=5)}
console.log('Days, nights, keepsakes, order, old saves, tabs and difficulty passed.');

// The day's trick and the keepsakes, in a real round
const rules=read('index.html').match(/<script>\s*(\/\* -+ The rules[\s\S]*?)<\/script>/)[1];
const {Round}=new Function(rules+'\nreturn {Round}')();
const play=(extra={},move=()=>1,jumpy=2,seed=7)=>{let s=seed;const r=new Round(jumpy,()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),1,extra),log=[];let stare=0,at=0;
  for(let i=0;i<20000&&!['won','gone'].includes(r.mood);i++){r.step(1/60,move(r));if(r.mood==='alert')stare+=1/60;while(r.events.length)log.push(r.events.shift())}
  const n=k=>log.filter(e=>e===k).length;return{r,log,stare,n,sec:r.t}};
const many=(extra,f)=>{let t=0;for(let k=1;k<=60;k++)t+=f(play(extra,undefined,2,k*97));return t/60};
const base={},none=many(base,p=>p.stare/p.n('alert'));
assert.ok(many({twist:['long']},p=>p.stare/p.n('alert'))>none+.9,'Long looks stare longer');
assert.equal(many(base,p=>p.n('alert')-p.r.stops),0);
assert.ok(many({twist:['twice']},p=>p.n('alert')-p.r.stops)>1.5,'Double takes look again');
assert.equal(many(base,p=>p.n('warn')-p.n('alert')),0,'Ears tell the truth on other days');
assert.ok(many({twist:['lies']},p=>p.n('warn')-p.n('alert'))>1.5,'False alarms twitch for nothing');
for(const twist of [[],['long'],['twice'],['dark'],['lies'],['long','twice'],['twice','dark'],['dark','lies'],['lies','long']])
  for(let k=1;k<=40;k++){const p=play({twist},undefined,6,k*31);assert.equal(p.r.mood,'won',twist+' steady');assert.ok(p.sec<75,twist+' takes '+p.sec)}
const jerk=r=>r.at>=1?12:1;
assert.equal(play({},jerk).r.mood,'gone');
const spared=play({spare:1},jerk);
assert.equal(spared.n('saved'),1);
assert.equal(spared.r.mood,'gone','One second chance, not two');
const cost=extra=>{const r=new Round(0,()=>.4,1,extra);r.jolt(.4,'');return r.nerve};
assert.ok(cost({brave:.7})<cost({})&&cost({soft:.8})<cost({}));
assert.ok(new Round(2,()=>.4,1,{warn:.16}).warning>new Round(2,()=>.4).warning+.15);
console.log('Daily tricks and keepsakes passed in real rounds.');
