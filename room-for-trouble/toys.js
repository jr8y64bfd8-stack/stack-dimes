// Only toys in motion need a clock. Everything uses the simulation's time,
// so opening a menu stops an alarm mid-countdown.
import {wake} from './bodies.js';
import {len,sub} from './sim.js';

export function windUp(s,b) {
  const kind=b.it?.cargo;
  if(!kind || kind==='cone') return;
  const active=s.toys ??= new Map();
  if(kind==='clock') active.set(b,{alarm:s.time+2.6});
  if(kind==='radio') active.set(b,{until:s.time+8,next:0,trips:b.trips||0});
  if(kind==='case' || kind==='parcel') active.set(b,{packed:true,until:s.time+6});
}

function alarm(s,clock) {
  const at=[...clock.c];
  s.events.push({k:'alarm',at});
  // In the puzzle stops this is just sound and sparks. No puzzle body moves.
  if(!s.out) return;
  for(const b of s.bodies) {
    if(b.off || b.held || b.pin || b.waiting || len(sub(b.c,at))>10) continue;
    wake(b);
    b.v[1]=Math.max(b.v[1],b===clock ? 9 : b.it?.cargo ? 5 : 6);
    if(b.it?.who || b.it?.lost || b.name==='goat') s.events.push({k:'startled',b,who:b.name});
  }
}

export function toyTick(s,from) {
  for(let i=from;i<s.events.length;i++) {
    const e=s.events[i],b=e.b;
    if(e.k==='bodywarp' && b?.it?.cargo==='pot') b.bloomSafe=s.time+1;
    if(e.k!=='thud' || !b?.it?.cargo || b.off || b.held || b.waiting) continue;
    const kind=b.it.cargo;
    if(kind==='pot' && e.v>8 && !(b.bloomSafe>s.time) && !s.out?.blitz && !s.out?.club.throws.get(b)?.bounces) {
      b.off=true;
      (s.toys ??= new Map()).set(b,{restore:s.time+3});
      s.events.push({k:'petals',at:[...b.c],color:b.it.color});
    }
    const toy=s.toys?.get(b);
    if(toy?.packed && e.v>3) {
      toy.packed=false;
      wake(b);
      b.v[1]=kind==='case'?6:10;
      b.w=[0,7,0];
      if(kind==='case') b.duckUntil=s.time+2;
      s.events.push({k:kind==='case'?'unpacked':'spring',at:[...b.c]});
    }
  }
  if(!s.toys?.size) return;
  for(const [b,t] of s.toys) {
    if(t.restore){
      if(s.time<t.restore) continue;
      b.c=[...b.home];b.v=[0,0,0];b.w=[0,0,0];b.off=false;
      if(b.it.mount) b.pin=true;
      if(b.hook) b.mount=b.hook;
      b.sleep=true;
      s.toys.delete(b);
    } else if(b.off || s.time>=t.until) s.toys.delete(b);
    else if(t.alarm && s.time>=t.alarm) {
      s.toys.delete(b);
      alarm(s,b);
    } else if(t.next!==undefined){
      const warp=(b.trips||0)!==t.trips;
      if(warp || s.time>=t.next){
        t.next=s.time+.55; t.trips=b.trips||0;
        s.events.push({k:'static',at:[...b.c],warp});
      }
    }
  }
}
