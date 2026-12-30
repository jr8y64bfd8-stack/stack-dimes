import assert from 'node:assert/strict';
import { suite } from './kit.mjs';
import { serviceDay, lineup, ticketFor, earned, punch, combinePasses } from '../expressPass.js';
import { merge, mendSave, openSaves, KEYS } from '../saves.js';
const {test,end} = suite(), day = 20500;
test('three new stops per local day, the whole line in thirteen days',()=>{
  const seen=new Set();
  for(let i=0;i<13;i++){
    const stops=lineup(day+i);
    assert.equal(new Set(stops).size,3);
    for(const n of stops) {assert(n>=0 && n<25);seen.add(n)}
    assert(stops.every(n=>!lineup(day+i+1).includes(n)));
  }
  assert.equal(seen.size,25);
  assert.equal(serviceDay(new Date(2026,2,8,23,59))+1,serviceDay(new Date(2026,2,9,0,0)));
});
test('one punch per stop, faster runs stick, missing a day costs nothing',()=>{
  const s={};
  for(let i=1;i<=7;i++){
    const d=day+i*2,[a,b,c]=ticketFor(s,d).stops;
    assert.equal(ticketFor(s,d).count,0);
    punch(s,d,b,10); punch(s,d,b,7); punch(s,d,b,12); punch(s,d,c,6);
    assert.equal(ticketFor(s,d).count,2);
    const last=punch(s,d,a,8);
    assert.equal(last.total,21);
    assert.equal(!!last.prize,[1,3,7].includes(i));
    assert(!punch(s,d,c,4).prize);
    assert.equal(earned(s),i);
  }
});
test('two save copies keep the best splits and finish the same ticket once',()=>{
  const a={best:{},few:{}},b={best:{},few:{}},[x,y,z]=ticketFor(a,day).stops;
  punch(a,day,x,12); punch(a,day,y,10); punch(b,day,y,18); punch(b,day,z,8);
  const s=mendSave(JSON.parse(JSON.stringify(merge(a,b))),['One']);
  assert.equal(earned(s),1);
  assert.equal(ticketFor(s,day).total,30);
  assert.equal(earned(merge(s,b)),1);
  assert.deepEqual(combinePasses({runs:{bad:[1,2,3]},dates:'123'}),{runs:{},dates:[]});
});
test('a torn save restores the paint, the gear choice and the campaign stop',()=>{
  const data=new Map();
  const open=()=>openSaves(()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}),{
    rooms:['One','Two'],fresh:{sens:1,vol:1,music:0},
    look:{guns:['plunger'],looks:['astro'],paints:12,skins:5,tracks:[]}
  });
  const a=open();
  for(const n of ticketFor(a.saved,day).stops) punch(a.saved,day,n,9);
  a.saved.last=1;
  a.set.gear.paint.plunger=9;
  assert(a.save());
  data.set(KEYS.save,'{');
  const b=open();
  assert.equal(earned(b.saved),1);
  assert.equal(b.set.gear.paint.plunger,9);
  assert.equal(b.saved.last,1);
  assert.equal(ticketFor(b.saved,day+1).count,0);
});
import { combineBooks, daily } from '../clubBook.js';
test('future tickets cannot evict the active punch or erase paint',()=>{
  const now=serviceDay(), runs={};
  for(let i=1;i<=9;i++) runs[now+i]=[1,2,3];
  const s={express:{runs,dates:[]}};
  const a=ticketFor(s,now).stops[0];
  punch(s,now,a,7);
  assert.equal(combinePasses(s.express,{runs}).runs[now]?.[0],7);
  assert.equal(earned(s),9);
  assert.equal(Object.keys(s.express.runs).length,7);
  const old=now-25;
  punch(s,old,ticketFor(s,old).stops[0],4);
  assert.equal(s.express.runs[old]?.[0],4);
});
test('a future stamp cannot hide today in either save order',()=>{
  const now=serviceDay(), id=daily(now);
  const first={stamps:{[id]:now}}, later={stamps:{[id]:now+6}};
  for(const pair of [[first,later],[later,first]]) assert.equal(combineBooks(...pair).stamps[id],now);
});
test('daily route uses the first five until three stops have been reached',()=>{
  const names=Array.from({length:25},(_,i)=>'R'+i), s={last:1,best:{R0:10}};
  for(let i=0;i<25;i++) {
    const stops=ticketFor(s,day+i,names).stops;
    assert(stops.every(n=>n<5) && new Set(stops).size===3);
  }
  const route=ticketFor(s,day,names).stops;
  punch(s,day,route[0],9,names);
  Object.assign(s,{last:12,best:{R0:10,R7:8}});
  const saved=combinePasses(s.express);
  assert.deepEqual(ticketFor({...s,express:saved},day,names).stops,route);
  for(let i=1;i<20;i++) assert.deepEqual(ticketFor(s,day+i,names).stops.sort((a,b)=>a-b),[0,7,12]);
});
end();
