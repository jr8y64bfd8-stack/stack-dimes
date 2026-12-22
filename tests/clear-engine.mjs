import test from 'node:test';
import assert from 'node:assert/strict';
import { contactFront } from '../will-it-clear-arcade/art.js';
import {
  advance, bonkApe, closeCall, currentRound, driveProgress, driveTime,
  fresh, freshDaily, freshQuick, freshTrip, grade, hasIncident, nearMiss,
  poolFromMask, quickTime, roundData, settle, settleQuick, starsFor, tripStars, valid
} from '../will-it-clear-arcade/engine.js';

const exact=s=>settle({...s,guess:currentRound(s).inches});
const reload=s=>{
  const copy=JSON.parse(JSON.stringify(s));
  assert.ok(valid(copy));
  assert.deepEqual(currentRound(copy),currentRound(s));
  return copy;
};

test('flush is safe, half-inch hits collide, slow motion reaches contact on both paces',()=>{
  for(let inches=-6;inches<=6;inches+=.5){
    for(const driveSeconds of [1,1.65]){
      const d={inches,driveSeconds};
      assert.equal(hasIncident(d),inches<0);
      assert.equal(nearMiss(d),inches>=0&&inches<=1);
      assert.equal(closeCall(d),Math.abs(inches)<=1);
      const end=driveTime(d);
      assert.ok(driveProgress(end-.001,d)<1);
      assert.ok(Math.abs(1-driveProgress(end,d))<1e-10);
    }
  }
});

test('Arcade, challenge and Garage use the same original gaps',()=>{
  const gaps=[3,-2,-5,-2,-4,.5,5.5,-5,6,0,1,-1.5,.5,2,3,3,0,-3,1.5,1];
  for(let mask=0;mask<16;mask++){
    const extras=poolFromMask(mask);
    assert.deepEqual(gaps.map((_,i)=>roundData(123,i+1,0,extras).inches),gaps);
  }
});

test('all 625 slider pairs honor grace, lives, scoring and stars',()=>{
  for(let a=-6;a<=6;a+=.5)for(let b=-6;b<=6;b+=.5){
    const g=grade(a,b),e=Math.abs(a-b),wrong=Math.sign(a)!==Math.sign(b)&&e>1;
    assert.equal(g.good,e<=1);
    assert.equal(g.lifeLost,wrong||e>=4);
    assert.equal(g.points,Math.max(0,100-12*e));
    assert.equal(starsFor(g),e===0?3:e<=1?2:e<=2.5&&!wrong?1:0);
  }
});

test('combos escalate, restoring limited peeks and hearts, with single settlement',()=>{
  let s={...fresh(123),peeks:0,lives:1};
  for(const points of [100,100,150,150,200,200,200,300]){
    let r=exact(s);
    while(r.last.voided)r=exact(advance(r));
    assert.equal(r.last.points,points);
    assert.equal(r.lives,Math.min(3,r.round+1));
    assert.equal(r.peeks,r.round>=5?1:0);
    assert.equal(settle(r),r);
    s=advance(reload(r));
  }
  assert.equal(s.total,1400);
});

test('sudden death succeeds at one inch and ends on a same-side 1½-inch miss',()=>{
  const start=settle({...fresh(123),lives:1,guess:-2});
  assert.ok(start.sudden&&!start.over);
  const next=advance(reload(start));
  const rescue=settle({...next,guess:-1});
  assert.ok(rescue.last.saved&&!rescue.sudden);
  assert.equal(rescue.lives,1);
  const fail=settle({...next,guess:-.5});
  assert.ok(fail.over&&fail.last.failedSave&&fail.last.lifeLost);
  assert.equal(advance(fail),fail);
  const final=settle({...advance(rescue),guess:6});
  assert.ok(final.over&&!final.sudden);
});

test('void preserves streak and peek eligibility, ape rescue pays once, redo counts',()=>{
  const s={...fresh(10),round:3,lives:0,sudden:true,chanceUsed:true,peeks:2,peeked:true,streak:4};
  const r=reload(exact(s));
  assert.equal(r.total,0);
  assert.equal(r.streak,4);
  assert.equal(r.peeks,3);
  assert.ok(!r.usedPeek);
  const bonus=bonkApe(r);
  assert.ok(!bonus.sudden);
  assert.equal(bonus.lives,.5);
  assert.equal(bonkApe(bonus),bonus);
  const redo=advance(bonus);
  assert.equal(redo.round,3);
  assert.equal(currentRound(redo).surprise,null);
  assert.ok(exact({...redo,peeked:true,peeks:2}).usedPeek);
});

test('Daily and all Road Trips end after exactly ten scored bridges',()=>{
  for(const state of [freshDaily(12),...Array.from({length:8},(_,i)=>freshTrip(i+1))]){
    let s=state;
    for(let i=1;i<=20;i++){
      const r=reload(exact(s));
      assert.equal(r.lives,3);
      if(r.over){s=r;break;}
      s=advance(r);
    }
    assert.ok(s.over);
    assert.equal(s.history,'PPPPPPPPPP');
    assert.equal(s.total,2000);
    if(state.mode==='trip')assert.equal(tripStars(s),30);
  }
});

test('Quick Call avoids ambiguous silhouettes, ramps, and ignores invalid or duplicate input',()=>{
  let s=freshQuick(42);
  assert.equal(quickTime(1),4);
  assert.equal(quickTime(30),1.5);
  assert.equal(settleQuick(s,undefined),s);
  assert.equal(settle(s),s);
  for(let round=1;round<=50;round++){
    const d=currentRound(s);
    assert.ok(Math.abs(d.inches)>=(round<=4?3:round<=12?2:1.5));
    assert.ok(!d.surprise);
    const r=settleQuick(s,d.inches>0?'clear':'hit');
    assert.equal(r.total,round);
    assert.equal(settleQuick(r,null),r);
    s=advance(reload(r));
  }
  const expired=settleQuick(s,null);
  assert.ok(expired.over&&expired.last.timedOut);
  assert.equal(expired.total,50);
  const legacy={...freshQuick(123),quickVersion:undefined,round:10};
  assert.equal(currentRound(reload(legacy)).inches,-.5);
});

test('malformed saves cannot resume as valid playable results',()=>{
  const s=fresh(123);
  for(const bad of [{guess:null},{guess:'1'},{lives:false},{history:'?'},{over:true},{phase:'result',last:{}}]){
    assert.equal(valid({...s,...bad}),false);
  }
});

test('contact follows the camper roof steps and ladder, with monotone overlap on all vehicles',()=>{
  const front=(vehicle,inches)=>contactFront({vehicle,bodyHeight:58,paint:0,inches});
  assert.deepEqual([-.5,-1,-2,-2.5].map(gap=>front(1,gap)),[69,92,92,108]);
  for(let vehicle=0;vehicle<11;vehicle++){
    let prev=0;
    for(let gap=-.5;gap>=-6;gap-=.5){
      const x=front(vehicle,gap);
      if(vehicle===6)assert.equal(x,114);
      assert.ok(x>0&&x>=prev&&x<145);
      prev=x;
    }
  }
});

import {BRIDGES,beamHeight,rushScore} from '../will-it-clear-arcade/rush.js';
import {loadProfile,onRush} from '../will-it-clear-arcade/meta.js';

test('Beam Rush sweeps exactly ±6 inches in half-inch steps at every speed',()=>{
  for(let round=1;round<=BRIDGES;round++){
    const duration=2.4-.2*(round-1);
    const sweep=Array.from({length:49},(_,i)=>beamHeight(round,duration*i/24));
    assert.deepEqual(sweep,sweep.map((_,i)=>Math.abs(i-24)/2-6));
  }
});
test('Beam Rush rewards precision, drops chains on wide clears and gives no crash points',()=>{
  assert.deepEqual(rushScore([0,.5,1]),{total:380,chain:3,tight:3,clears:3,points:120});
  assert.deepEqual(rushScore([0,2,2.5,1,-.5]),{total:320,chain:0,tight:2,clears:4,points:0});
  assert.equal(rushScore(Array(8).fill(0)).total,1480);
});
test('Beam Rush records best, pays clears and awards each achievement only once',()=>{
  const p=loadProfile();
  const result=rushScore([0,1,1,1,1,3,5,2]);
  onRush(p,result);
  assert.equal(p.rushBest,result.total);
  assert.equal(p.bolts,8+25+50+10);
  assert.equal(p.xp,Math.floor(result.total/4));
  onRush(p,result);
  assert.equal(p.bolts,16+25+50+10);
  onRush(p,rushScore(Array(8).fill(-1)));
  assert.equal(p.rushBest,result.total);
});

import {earnShift,shiftStatus,buy,dailyTarget,onRunEnd,receiptKey} from '../will-it-clear-arcade/meta.js';
import {splashStyle} from '../will-it-clear-arcade/goo.js';
import {setBloodEnabled,splat,puddle} from '../will-it-clear-arcade/surprises.js';

test('Night Shift accepts skipped days, awards once, then rotates permanent rewards',()=>{
  const p=loadProfile(),events=[];
  p.bolts=500;
  assert.equal(buy(p,'aurora').ok,false);
  for(const day of [1,3,7]){
    earnShift(p,1,events,day);
    earnShift(p,2,events,day);
    earnShift(p,4,events,day);
  }
  assert.equal(p.bolts,580);
  assert.equal(events.length,3);
  assert.equal(shiftStatus(p,7).stamps,3);
  assert.equal(shiftStatus(p,8).stamps,0);
  assert.ok(buy(p,'aurora').ok);
  assert.equal(p.bolts,580);
  for(const day of [8,9,10])earnShift(p,3,events,day);
  assert.equal(p.equip.trail,'aurora');
  assert.ok(p.owned.inferno);
  assert.equal(shiftStatus(p,10).prize.id,'ultraviolet');
});

test('Daily target pays once and a perfect previous score remains achievable',()=>{
  for(const previous of [0,900,2000]){
    const p=loadProfile();
    assert.equal(dailyTarget(p,3),null);
    p.daily.results[2]={score:previous};
    const goal=dailyTarget(p,3);
    assert.equal(goal,Math.min(previous+1,2000));
    const s={...freshDaily(3),round:10,total:goal,over:true};
    onRunEnd(p,s);
    assert.equal(p.receipts[receiptKey(s)],Math.floor(goal/40)+20);
    const bolts=p.bolts;
    onRunEnd(p,s);
    assert.equal(p.bolts,bolts);
  }
});

test('Light scrapes stay clean and the blood switch preserves colored cargo',()=>{
  assert.equal(splashStyle({inches:-1.5,vehicle:0},true),null);
  assert.ok(splashStyle({inches:-2,vehicle:0},true));
  assert.equal(splashStyle({inches:-5,vehicle:0},false),null);
  assert.ok(splashStyle({inches:-4,vehicle:5},false));
  const calls=[],d={r:(...args)=>calls.push(args)};
  try{
    for(const enabled of [false,true]){
      setBloodEnabled(enabled);
      splat(d,120,50,.2,10,40,15,1,140);
      puddle(d,120,140,22);
      assert.equal(calls.length>0,enabled);
    }
  }finally{setBloodEnabled(true);}
  assert.ok(calls.every(a=>a.slice(0,4).every(Number.isFinite)));
});

test('Weekly trail, in-progress stamps and blood preference survive profile reload',()=>{
  const old=globalThis.localStorage;
  try{
    let raw=null;
    globalThis.localStorage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
    const p=loadProfile();
    p.blood=false;
    for(const day of [1,3,5])earnShift(p,3,[],day);
    buy(p,'aurora');
    const saved=loadProfile();
    assert.equal(saved.blood,false);
    assert.equal(saved.equip.trail,'aurora');
    assert.equal(shiftStatus(saved,5).stamps,3);
  }finally{
    if(old===undefined)delete globalThis.localStorage;
    else globalThis.localStorage=old;
  }
});
