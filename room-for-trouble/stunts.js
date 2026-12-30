import { wake } from './bodies.js';
import { serviceDay } from './expressPass.js';
import { cards, combineBooks, daily, LIMIT, PERIOD, weekly } from './clubBook.js';

export const hiddenStop = [0,1.6,40.2];
const line = [9,1.6,34], turn = [22,1.6,36.5];
export const gates = [line,turn,[24,1.6,49],[34.8,1.6,49],[34.8,1.6,36.5],turn,line];
export const near = (a,b,r) => (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2 < r*r;

export function club(stored) {
  return {book:combineBooks(stored), pin:null, race:null, twist:null, throws:new Map(), waves:[], sent:0};
}
export function pin(s,id) {
  const c=s.out.club;
  c.pin=id;
  c.race=id==='lap' ? {next:0, time:0, path:[]} : null;
}
export function toggleWeek(s,day=serviceDay()) {
  const c=s.out.club;
  c.twist=c.twist===null ? weekly(day) : null;
  if (c.twist===null) for (const f of c.throws.values()) f.bounces=0;
}

function stamp(s,id) {
  const c=s.out.club, stamps=c.book.stamps;
  const pinned=c.pin===id;
  if (pinned) c.pin=null;
  const day=serviceDay();
  if (stamps[id] && (daily(day)!==id || stamps[id]===day)) {
    if (pinned && id!=='lap') s.events.push({k:'repeatStunt',name:cards[id][0]});
    return;
  }
  stamps[id]=day;
  s.events.push({k:'souvenir',id,name:cards[id][0],today:daily(day)===id});
}

export function arrived(s,b) {
  if (!s.out) return;
  if (b.it?.cargo==='pot') stamp(s,'flower');
  if (b.it?.who) stamp(s,'passenger');
}

// A cone is the baton. Each prop hands the beat to its neighbours once.
export function toss(s,b) {
  if (!s.out) return;
  if (!b.it?.cargo) return;
  const c=s.out.club, cone=b.it.cargo==='cone';
  if (!cone && c.twist===null) return;
  if (!cone && c.twist===1) b.v[1]+=9;
  if (cone) b.struck=null;
  c.throws.set(b,{cone,after:s.time+.05,expires:s.time+8,bounces:c.twist===0?3:c.twist===2?1:0});
}

function landings(s,c) {
  for (const [b,f] of c.throws) {
    if (b.held || b.off || b.pin || s.time>f.expires) { c.throws.delete(b); continue; }
    if (s.time<f.after || !b.touch) continue;
    if (f.cone) {
      f.cone=false;
      c.waves.push({queued:new Set([b]), pending:[b], origin:[...b.c], direct:b.struck, count:0, next:s.time});
      c.throws.delete(b);
      continue;
    }
    if (f.bounces>0) {
      wake(b);
      if (c.twist===2) {
        b.v[0]=(s.p.e[0]-b.c[0])*1.15;
        b.v[2]=(s.p.e[2]-b.c[2])*1.15;
      }
      b.v[1]=6+f.bounces;
      f.bounces--; f.after=s.time+.15;
      s.events.push({k:'kickup', at:[...b.c], n:1});
    }
    if (!f.bounces) c.throws.delete(b);
  }
}
function beat(s,c,w) {
  const b=w.pending.shift();
  if (!b.held && !b.off && !b.pin && !b.waiting) {
    const n=++w.count;
    // A direct hit gives the wave a second centre. Only cones relay far.
    const reach=n===1 ? (w.direct ? 5 : 3.65) : b===w.direct ? 4.5 : b.it.cargo==='cone' ? 3.25 : 1.6;
    for (const other of s.out.cargo) {
      if (other.held || other.off || other.pin || w.queued.has(other) || other.waiting || (!(n===1 && other===w.direct) && !near(b.c,other.c,reach))) continue;
      w.queued.add(other);
      w.pending.push(other);
    }
    wake(b);
    const dx=b.c[0]-w.origin[0], dz=b.c[2]-w.origin[2];
    const kick=b===w.direct ? 14 : n===3 ? 11 : Math.max(4,9-Math.hypot(dx,dz));
    b.v=[dx*.8,kick,dz*.8];
    b.w=[3,5,n%3===0 ? 13 : -4];
    s.events.push({k:'kickup',at:[...b.c],n});
    if (n===3) stamp(s,'chain');
  }
  w.next=s.time+.17;
  if (w.pending.length) return false;
  if (w.count>1) {
    c.book.chain=Math.max(c.book.chain,w.count);
    s.events.push({k:'chainEnd',n:w.count,best:c.book.chain});
  }
  return true;
}

function race(s,c,r,dt) {
  const e=s.p.e;
  if (r.next) {
    r.time+=dt;
    if (r.time>LIMIT) {
      pin(s,'lap');
      s.events.push({k:'lateLap'});
      return;
    }
  }
  const hit=near(e,gates[r.next],1.85);
  if (!hit && !r.next) return;
  if (r.path.length/4<=Math.floor(r.time/PERIOD)) {
    r.path.push(Math.round(e[0]*10),Math.round(e[1]*10),Math.round(e[2]*10),s.trips);
  }
  if (!hit) return;
  s.events.push({k:'gate',at:gates[r.next],n:++r.next});
  if (r.next!==gates.length) return;
  const previous=c.book.best?.time;
  const record=!previous || r.time<previous;
  if (record) c.book.best={time:r.time,path:r.path};
  c.race=null;
  stamp(s,'lap');
  s.events.push({k:'finishLap',time:r.time,best:c.book.best.time,record,previous});
}

export function ghostAt(best,time,out) {
  if (!best || time>best.time) return false;
  const path=best.path, f=time/PERIOD, i=Math.floor(f)*4;
  const t=path[i+7]===path[i+3] ? f-Math.floor(f) : 0;
  for (let j=0;j<3;j++) out[j]=(path[i+j]+(t ? (path[i+j+4]-path[i+j])*t : 0))*.1;
  return true;
}

export function stuntTick(s,dt) {
  const c=s.out.club;
  if (c.race) race(s,c,c.race,dt);
  if (c.throws.size) landings(s,c);
  for (let i=c.waves.length-1;i>=0;i--) {
    const w=c.waves[i];
    if (s.time>=w.next && beat(s,c,w)) c.waves.splice(i,1);
  }
  if (!c.book.stamps.secret && near(s.p.e,hiddenStop,1.3)) stamp(s,'secret');
  // Two returns can land on the same physics step.
  const batches=Math.floor(s.out.returns/3);
  if (batches>c.sent) { c.sent=batches; stamp(s,'luggage'); }
  const r=s.rope;
  if (r?.reel && !r.yank) {
    const d=Math.hypot(r.at[0]-s.p.e[0],r.at[1]-s.p.e[1],r.at[2]-s.p.e[2]);
    r.from ??= d;
    if (r.from-d>=5 && !r.scored) { r.scored=true; stamp(s,'tow'); }
  } else if (r) r.from=null;
}
