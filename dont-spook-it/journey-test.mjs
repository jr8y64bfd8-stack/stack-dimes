/* The trail: days, nights, keepsakes, old saves, and what each day's trick does to a round */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const store=new Map(),read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const {Journey,CHARMS,KNACKS,TWISTS,TEMPERS}=new Function('localStorage',read('journey-model.js')+';return {Journey,CHARMS,KNACKS,TWISTS,TEMPERS}')({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)});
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
  assert.deepEqual([j.sunrise,new Journey().sunrise],[night===5,night===5],'The sunrise waits until somebody watches it, even after closing the game');
  assert.equal(j.arrive(),night<5?night:[5,0,1,2,3,4][(night-5)%6],'The next forest, and a new one after the last beast');
  assert.equal(j.arrive(),-1,'Only once a day');
  assert.equal(j.sunrise,false);
}

// A keepsake turns gold once all five friends have beaten its beast, and helps more
{ let golden=[];const g=fresh({everyone:b=>golden.includes(b)});g.nights=5;g.save();
  const plain=g.round(30,10);assert.deepEqual([g.tier('antler'),plain.warn,plain.soft,plain.spare,g.treat,g.hunt(6).calm],[1,.16,.8,1,1,.9]);
  golden=[1,2,3,4,5];const gold=g.round(30,10);
  assert.ok(gold.warn>plain.warn&&gold.soft<plain.soft&&gold.spare===2&&g.treat===2&&g.hunt(6).calm<.9);
  golden=[1];assert.deepEqual([g.tier('antler'),g.tier('mask')],[2,1]);
  const none=fresh({everyone:()=>true});assert.deepEqual([none.tier('antler'),none.treat,none.round(0).spare],[0,0,0],'Nothing before the beast is beaten once');
}
// Picking a guard: every friend has a knack for one beast, and it's worth more than a day of meals
assert.deepEqual(KNACKS.map(k=>k.beast),[1,2,3,4,5]);
const brings=(n,i,met)=>Journey.help(n,i,met).reduce((v,h)=>v+h.n,0);
for(let n=1;n<=20;n++)for(let i=0;i<5;i++){const best=Journey.beast(n)===i+1;assert.equal(brings(n,i)>0,best);if(best&&n>1)assert.ok(brings(n,i)>=5,`night ${n}`);
  assert.equal(brings(n,i,false)>brings(n,i),n>5,'Surprise only counts once the beast has been here before')}

// Everyone once a day, in an order that never changes
assert.deepEqual(Journey.order(1),[0,1,2,3,4]);
for(let d=1;d<400;d++){
  const o=Journey.order(d);
  assert.deepEqual([...o].sort(),[0,1,2,3,4]);
  assert.deepEqual(o,Journey.order(d));
  if(d<2)continue;
  const was=Journey.order(d-1),pairs=was.slice(1).map((a,i)=>was[i]+'>'+a);
  assert.notEqual(o[0],was[4],'Same animal twice in a row on day '+d);
  o.forEach((a,i)=>{
    assert.notEqual(a,was[i],`Animal ${a} came at the same time two days running, day ${d}`);
    if(i)assert.ok(!pairs.includes(o[i-1]+'>'+a),`The same two followed each other again on day ${d}`)});
}
assert.ok(new Set(Array.from({length:40},(_,d)=>Journey.order(d+2).join(''))).size>20,'The order has to change');
assert.deepEqual([1,2,3,4,5].map(d=>Journey.twists(d)[0].id),['','sharp','twice','dark','lies']);
// Nobody is in the same mood two days running, or in the same one as whoever came just before
for(let d=1;d<200;d++)for(let i=0;i<5;i++){
  const a=Journey.order(d)[i],t=Journey.temper(d,a);
  assert.ok(TEMPERS[t],t);
  if(d<2)assert.equal(t,'easygoing','Day 1 is for getting to know everyone');
  else{if(d>2)assert.notEqual(t,Journey.temper(d-1,a));if(i)assert.notEqual(t,Journey.temper(d,Journey.order(d)[i-1]),`Two ${t} ones in a row on day ${d}`)}
}
// Everybody's second job shows up on day 3, and from day 6 on it swaps every day
assert.deepEqual([1,2,3,4,5].map(d=>Journey.job(d,0)),[0,0,1,0,1]);
for(let d=6;d<40;d++)for(let a=0;a<5;a++){assert.notEqual(Journey.job(d,a),Journey.job(d+1,a));assert.ok(new Set([0,1,2,3,4].map(k=>Journey.job(d,k))).size===2)}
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
for(let l=1;l<80;l++)assert.ok(Journey.jumpy(l)>=Journey.jumpy(l-1)&&Journey.hard(l)>=Journey.hard(l-1)&&Journey.jumpy(l)<=9&&Journey.hard(l)<=2);
for(let s=1;s<200;s++)assert.ok(Journey.brave(s)<=Journey.brave(s-1)&&Journey.brave(s)>=.49);
for(let n=1;n<40;n++){assert.ok(Journey.need(n+1)>Journey.need(n));assert.ok(Journey.fierce(n)<=7&&Journey.beast(n)>=1&&Journey.beast(n)<=5)}
/* Losing in a row makes the next try kinder, up to a point, and never by itself wins the round */
assert.deepEqual([0,1,2,5,40].map(n=>+Journey.kinder(n).toFixed(2)),[1,.86,.72,.3,.3]);
console.log('Days, nights, keepsakes, order, old saves, tabs and difficulty passed.');

// The day's trick and the keepsakes, in a real round
const rules=read('index.html').match(/<script>\s*(\/\* -+ The rules[\s\S]*?)<\/script>/)[1];
const {Round}=new Function(rules+'\nreturn {Round}')();
const play=(extra={},move=()=>1,jumpy=2,seed=7,flow=1)=>{let s=seed;const r=new Round(jumpy,()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),1,{pace:TEMPERS.easygoing,...extra}),log=[];let stare=0,peak=0;
  for(let i=0;i<20000&&!['won','gone'].includes(r.mood);i++){r.step(1/60,move(r),false,flow,typeof extra.loud==='function'?extra.loud(r):0);if(r.mood==='alert')stare+=1/60;while(r.events.length)log.push(r.events.shift())}
  const n=k=>log.filter(e=>e===k).length;return{r,log,stare,n,sec:r.t}};
const many=(extra,f,flow)=>{let t=0;for(let k=1;k<=60;k++)t+=f(play(extra,undefined,2,k*97,flow));return t/60};
const base={},none=many(base,p=>p.stare/p.n('alert'));
assert.equal(many(base,p=>p.n('alert')-p.r.stops),0);
/* Double takes: some look again, and the second one is only a glance */
assert.equal(many({twist:['twice']},p=>p.n('alert')-p.r.stops),2,'Two of five look twice, every time');
assert.ok(many({twist:['twice']},p=>p.stare/p.n('alert'))<none,'and the extra looks are short');
assert.equal(many(base,p=>p.n('warn')-p.n('alert')),0,'Ears tell the truth on other days');
assert.equal(many({twist:['lies']},p=>p.n('false')),3,'Three false alarms, every time');
assert.equal(many({twist:['lies']},p=>p.n('warn')-p.n('alert')-p.n('false')),0,'Every twitch is a look or a false alarm');
/* Everything the animal does with its ears up or twitching says so. Nothing may tell you to carry on right before a look */
for(const twist of [[],['sharp'],['twice'],['dark'],['lies'],['sharp','twice'],['twice','dark'],['dark','lies'],['lies','sharp']])for(const temper in TEMPERS)
  for(let k=1;k<=12;k++){let calm=0,least=9;const p=play({twist,pace:TEMPERS[temper],warn:0},r=>{if(r.mood==='graze')calm=r.tense?calm+1/60:0;if(r.mood==='alert'){if(calm)least=Math.min(least,calm);calm=0}return .55},9,k*31);
    assert.equal(p.r.mood,'won',`${twist} ${temper} steady`);assert.ok(p.sec<45,`${twist} ${temper} takes ${p.sec}`);assert.ok(p.stare<p.sec*.4,'More playing than waiting');
    assert.ok(least>.3,`${twist} ${temper}: only ${least} seconds of warning`)}
/* Skill moves the clock: do the job well and it comes over sooner */
assert.ok(many(base,p=>p.sec,1.25)<many(base,p=>p.sec,.65)-4);
/* Hold still and a look ends sooner. Fidget and it drags */
assert.ok(many(base,p=>p.stare)<many(base,()=>play({},r=>r.mood==='alert'&&r.held<.2?4:1,2,5).stare));
/* Someone who freezes when the ears twitch, and stays frozen, is never left waiting for a look that can't come */
{const r=new Round(5,()=>.5,1,{twist:['twice'],pace:TEMPERS.moody});for(let i=0;i<6000&&r.mood!=='won';i++)r.step(1/60,1,r.tense);assert.equal(r.mood,'won','Obeying the ears never stops the round')}
/* Sharp ears: only a hurried thumb counts, and only on those days */
const noisy={loud:r=>r.mood==='graze'&&r.at>=1?1.4:.6};
assert.equal(play({...noisy,twist:['sharp']}).r.mood,'gone');assert.ok(play({...noisy,twist:['sharp']}).n('loud')>0);assert.equal(play(noisy).r.mood,'won');
assert.equal(play({loud:()=>.9,twist:['sharp']}).r.peak,0,'Moving softly is free');
/* One look can frighten it, but never finish it off from calm */
{const r=new Round(9,()=>.5,1,{pace:TEMPERS.easygoing});while(r.mood!=='alert')r.step(1/60,1);while(r.mood==='alert')r.step(1/60,9);assert.notEqual(r.mood,'gone');assert.ok(r.nerve>.5&&r.nerve<.8);const s=new Round(9,()=>.5,1,{pace:TEMPERS.easygoing,brave:.6});while(s.mood!=='alert')s.step(1/60,1);while(s.mood==='alert')s.step(1/60,9);assert.ok(s.nerve<r.nerve*.7,'and a strong friend takes it better')}
const jerk=r=>r.at>=1?12:1;
assert.equal(play({},jerk).r.mood,'gone');
const spared=play({spare:1},jerk);
assert.equal(spared.n('saved'),1);
assert.equal(spared.r.mood,'gone','One second chance, not two');
const cost=extra=>{const r=new Round(0,()=>.4,1,extra);r.jolt(.4,'');return r.nerve};
assert.ok(cost({brave:.7})<cost({})&&cost({soft:.8})<cost({}));
assert.ok(new Round(2,()=>.4,1,{warn:.16}).warning>new Round(2,()=>.4).warning+.15);
console.log('Daily tricks and keepsakes passed in real rounds.');
