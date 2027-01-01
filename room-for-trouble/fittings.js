// Lightweight scenery has its own collision set. It cannot weigh down a scale,
// brace a door, trip a character or give the player an extra step.
import { sub, add, mul, dot, inRect, openPair } from './sim.js';
import { makeBody, wake } from './bodies.js';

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
    for (const p of s.portals) {
      if (!p || dot(p.n,b.mount) < .99 || (b.mount[1] && !openPair(s)) ||
          Math.abs(dot(sub(b.c,p.c),p.n)-.31) > .04 || !inRect(p,b.c,b.mount[1]?0:.18)) continue;
      if (!b.mount[1]) {
        b.v = mul(b.mount,1.5);
        b.w = mul(b.mount,4);
        s.events.push({k:'unhook',b});
      }
      b.mount = null;
      wake(b);
      break;
    }
  }
}
