// Lightweight scenery has its own collision set. It cannot weigh down a scale,
// brace a door, trip a character or give the player an extra step.
// Some of it hangs on a wall (sites, below), the rest just stands around (trinkets.js).
import { sub, add, mul, dot, cross, len, inRect, openPair, T } from './sim.js';
import { makeBody, wake, around } from './bodies.js';
import { placed } from './trinkets.js';

// Contact point and inward normal. Keep the route to the train clear.
const east = [1,0,0], west = [-1,0,0], up = [0,1,0], south = [0,0,1], north = [0,0,-1];
// No parcels in a stop with a real block in it. They look too much alike.
const sites = [
  [[4, 1.99, 2.31, west, 'clock']], // Mind the gap
  [[-12.72, 3.34, -2.5, south, 'radio']], // Look up
  [[-6.67, 2, -4, south, 'pot']], // Fall fast
  [[-12.64, 3.12, -4.7, south, 'case'], [-2.72, 0, 4.2, up, 'radio']], // Heavy lifting
  [[16, 2.4, 1.59, west, 'parcel'], [-16, 2.4, 1.59, east, 'parcel']], // Boing
  [[-11.65, 2.92, -6, south, 'pot'], [-0.78, 0, 1.2, up, 'pot']], // Gertie
  [[8.15, 2.92, -6, south, 'radio']], // Duchess
  [[-2.03, 1, -3.5, south, 'case']], // Flop
  [[-8.24, 2.63, -6, south, 'clock']], // Tiny
  [[-9.24, 1, -3.5, south, 'radio'], [-1.9, 1, 11.7, west, 'clock']], // Everyone at once
  [[-9.4, 5.88, -9.52, east, 'pot']], // Hot floor
  [[8.6, 5.6, -7.2, west, 'clock'], [-1.1, 4, 1.6, up, 'clock']], // Fall forever
  [[-1.34, 3.76, 3, north, 'parcel']], // Keep going
  [[-1.51, 2, 3, north, 'case'], [-2.07, 1, -2.33, up, 'case']], // Flop Airlines
  [[-4.81, 4.48, -2, south, 'case']], // Frequent flyer
  [[-2.6, 1, -2, south, 'pot']], // Step stool
  [[-4.6, 14.06, 2, south, 'clock'], [-2.1, 12, 2.91, up, 'pot']], // Special delivery
  [[0.12, 1.92, 6, north, 'clock'], [-3.93, 1.77, 6, north, 'clock']], // Knock knock
  [[5, 1, 1.52, west, 'case'], [-2.95, 0, 0.78, up, 'pot']], // Catapult
  [[-6, 2.28, -0.7, east, 'radio']], // Good kitty
  [[-3.39, 2.27, -2.2, south, 'case']], // Definitely a Block
  [[-2.54, 2.38, -5, south, 'clock']], // Keep an eye on him
  [[-1.83, 1.86, 6, north, 'pot'], [-3.65, 0, 0.68, up, 'pot']], // Batter up
  [[-5, 1, 1.82, east, 'case'], [2.95, 0, 1.08, up, 'pot']], // Return to sender
  [[-4.91, 2.55, -5, south, 'case'], [12, 2.82, 5.4, west, 'radio'], [3, 0, -3, up, 'case']], // Moving day
];

export function fixtures(index) {
  return [...hooks(index), ...trinkets(index)];
}
function trinkets(index) {
  return placed(index).map(({ it, at, yaw, half, m }) => {
    const side = it.over ? -1 : 1, b = makeBody('cargo', add(at, [0, side * half[1], 0]), half, m, yaw);
    if (it.over) b.q = [Math.sin(yaw / 2), 0, Math.cos(yaw / 2), 0]; // on its head, and then turned
    b.it = it;
    b.mount = [0, side, 0]; // it stands on something, or hangs off it
    b.out = half[1];
    b.sleep = true;
    return b;
  });
}
function hooks(index) {
  return sites[index].map(([x,y,z,n,cargo],i)=>{
    const at = add([x,y,z],mul(n,.31));
    const b = makeBody('cargo',at,[.3,.3,.3],.45,Math.atan2(n[0],n[2]));
    b.it = { cargo,
      color:[0x22be99,0xffb236,0xf95a83,0x47cafa][(index+i)%4] };
    b.hook=b.mount=n;
    b.sleep = true;
    return b;
  });
}

export function loosen(s) {
  if (!s.decor) return;
  for (const b of s.decor) {
    if (b.held) continue;
    if (!b.mount) { wake(b); continue; }
    // A floor only lets go once both doors are up. A wall or a ceiling lets go right away.
    const floor = b.mount[1] > .5, edge = b.it.small ? Math.min(b.half[0],b.half[2],.3) : floor ? 0 : .18;
    for (const p of s.portals) {
      if (!p || dot(p.n,b.mount) < .99 || (floor && !openPair(s)) ||
          Math.abs(dot(sub(b.c,p.c),p.n)-(b.out??.31)) > .04 || !inRect(p,b.c,edge)) continue;
      if (!floor) {
        b.v = mul(b.mount,1.5);
        b.w = b.mount[1] ? [1.1,.6,-.8] : mul(b.mount,4);
        s.events.push({k:'unhook',b});
      }
      free(s,b);
      break;
    }
  }
}

// Nothing holds it anymore, and nothing holds up what stood on top of it.
export function free(s,b) {
  const was = b.sleep || b.mount;
  b.mount = null;
  wake(b);
  if (!was) return;
  const q = around(b);
  for (const o of s.decor) {
    if (o===b || o.held || o.off || !(o.sleep || o.mount) || (o.mount && o.mount[1] < .5)) continue;
    const k = around(o);
    if (Math.abs(k.min[1]-q.max[1]) < .08 && k.min[0]<q.max[0] && k.max[0]>q.min[0] && k.min[2]<q.max[2] && k.max[2]>q.min[2]) free(s,o);
  }
}

// Walk into something loose and it gets out of your way. So does whatever a thrown block runs into.
// It only ever goes one way: none of this slows down you or the block.
function nudge(s,b,c,v,wide,tall) {
  const dx=b.c[0]-c[0], dz=b.c[2]-c[2], r=wide+Math.max(b.half[0],b.half[2]), d=Math.sqrt(dx*dx+dz*dz);
  if (d>r || Math.abs(b.c[1]-c[1])>tall+b.half[1]) return;
  const n = d>.02 ? [dx/d,0,dz/d] : [1,0,0], along=v[0]*n[0]+v[2]*n[2];
  if (along<.5) return;
  const need=along*1.2-(b.v[0]*n[0]+b.v[2]*n[2]);
  if (need<=.05) return;
  if (b.sleep || b.mount) s.events.push({k:'scuff',b,v:along});
  free(s,b);
  b.v[0]+=n[0]*need; b.v[2]+=n[2]*need;
  b.v[1]=Math.max(b.v[1],Math.min(2.4,.7+along*.25));
  const turn=mul(cross([0,1,0],n),along*1.1);
  b.w=len(b.w)>8 ? b.w : add(b.w,turn);
}
export function brush(s) {
  const p=s.p, tall=p.h/2, me=[p.e[0],p.e[1]-tall,p.e[2]], go=p.v[0]*p.v[0]+p.v[2]*p.v[2]>.25;
  for (const b of s.decor) {
    if (b.held || b.off || (b.mount && b.mount[1]<.5)) continue;
    if (go) nudge(s,b,me,p.v,T.radius,tall);
    for (const o of s.bodies) if (!o.sleep && !o.off) nudge(s,b,o.c,o.v,o.half[0],o.half[1]);
    if (!b.sleep && !b.mount && len(b.v)>1.5) for (const o of s.decor) if (o!==b && !o.held && !o.off && (o.sleep || o.mount) && !(o.mount && o.mount[1]<.5)) nudge(s,o,b.c,b.v,Math.max(b.half[0],b.half[2])*.8,b.half[1]);
  }
}
