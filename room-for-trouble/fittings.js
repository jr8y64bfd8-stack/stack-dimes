// Lightweight scenery has its own collision set. It cannot weigh down a scale,
// brace a door, trip a character or give the player an extra step.
import { sub, add, mul, dot, inRect, openPair } from './sim.js';
import { makeBody, wake } from './bodies.js';

// Contact point and inward normal. Keep the route to the train clear.
const east = [1,0,0], west = [-1,0,0], up = [0,1,0], south = [0,0,1], north = [0,0,-1];
const sites = [
  [[4, 1.99, 2.31, west], [-4, 1.99, 1.84, east], [2.2, 0, 1.01, up]], // Mind the gap
  [[12.72, 3.34, -2.5, south], [-12.72, 3.34, -2.5, south], [2.2, 0, 9.49, up]], // Look up
  [[6.67, 2, -4, south], [-6.67, 2, -4, south], [3.11, 0, 2.6, up]], // Fall fast
  [[-12.64, 3.12, -4.7, south], [14.15, 2.2, 1.92, west], [0.7, 0, 5.49, up]], // Heavy lifting
  [[16, 2.4, 1.59, west], [-16, 2.4, 1.59, east], [4.55, 0, -1.77, up]], // Boing
  [[7.65, 2.92, -6, south], [-11.65, 2.92, -6, south], [0.2, 0, 2.49, up]], // Gertie
  [[8.15, 2.92, -6, south], [-11.15, 2.92, -6, south], [0.7, 0, 2.49, up]], // Duchess
  [[-2.03, 1, -3.5, south], [-6.01, 1, -3.5, south], [-0.17, 0, 4.76, up]], // Flop
  [[-8.24, 2.63, -6, south], [-16.71, 3.11, -6, south], [-0.76, 0, 2.66, up]], // Tiny
  [[-9.24, 1, -3.5, south], [-1.9, 1, 11.7, west], [-6.25, 0, 2.96, up]], // Everyone at once
  [[9.4, 5.88, -9.52, west], [-9.4, 5.88, -9.52, east], [6.32, 0, -6, up]], // Hot floor
  [[8.6, 5.6, -7.2, west], [11.3, 5, -16.8, south], [-4.9, 4, -0.89, up]], // Fall forever
  [[1.34, 3.76, 3, north], [-1.34, 3.76, 3, north], [4.95, 0, -3.84, up]], // Keep going
  [[-1.51, 2, 3, north], [0.23, 1, 0.85, up]], // Flop Airlines
  [[-4.81, 4.48, -2, south], [0.01, 4.34, 3, north], [3.63, 0, -5.22, up]], // Frequent flyer
  [[4, 1, 3.53, west], [-2.6, 1, -2, south], [0.7, 0, 3.97, up]], // Step stool
  [[-4.6, 14.06, 2, south], [-9, 14.37, 2.61, east], [1.04, 12, 3.93, up]], // Special delivery
  [[0.12, 1.92, 6, north], [-3.93, 1.77, 6, north], [0.13, 0, 3.15, up]], // Knock knock
  [[5, 1, 1.52, west], [-5, 1, 3.16, east], [-0.57, 0, 3.55, up]], // Catapult
  [[6, 2.56, -2.98, west], [-6, 2.28, -0.7, east], [1.2, 0, 2.49, up]], // Good kitty
  [[-3.39, 2.27, -2.2, south], [5, 2.34, -0.08, west], [1.67, 0, 3.7, up]], // Definitely a Block
  [[-2.54, 2.38, -5, south], [0.55, 1.82, 5, north], [1.73, 0, 2.77, up]], // Keep an eye on him
  [[6, 2.54, 5.4, west], [-1.83, 1.86, 6, north], [-5.13, 0, 1.35, up]], // Batter up
  [[-5, 1, 1.82, east], [3.15, 2.4, -6, south], [4.43, 0, 1.75, up]], // Return to sender
  [[-4.91, 2.55, -5, south], [12, 2.82, 5.4, west], [3, 0, -3, up]], // Moving day
];

export function fixtures(index) {
  return sites[index].map(([x,y,z,n],i)=>{
    const at = add([x,y,z],mul(n,.31));
    const b = makeBody('cargo',at,[.3,.3,.3],.45,Math.atan2(n[0],n[2]));
    b.it = { cargo:n[1] ? 'pot' : ['clock','pot','radio'][ (index+i)%3 ],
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
