// The plant nursery beyond the returns counters.
import { inRect } from './sim.js';
import { wake } from './bodies.js';

export function nursery({box, put, lamp, sign, zones, things, pave}) {
  box(18, -1.1, 45, 42, 0, 59, 'deck');
  box(20, -4, 45, 40, -1.1, 57, 'stone');
  zones.push({name: 'Bloom Depot', box: {min:[18,-4,45], max:[42,10,59]}});
  pave('walk', 22, 39, 26, 58);
  box(20, 0, 58, 40, 5, 59, 'tile');
  for (const x of [19, 41]) {
    lamp(x, 0, 46, 5);
    lamp(x, 0, 57, 5);
  }
  sign(30, 5, 58.5, Math.PI, 'BLOOM DEPOT|MIND THE BEES', 2);
  put('nursery', 36, 0, 54);
  const prop = (cargo, at, color, mount) => things.push({
    kind:'cargo', cargo, color, at, mount, yaw: mount === 'east' ? Math.PI/2 : 0
  });
  for (const [x, color] of [[23,0xff658f],[26,0xffca31],[29,0x71e7ff]]) {
    prop('pot', [x,.31,51], color);
  }
  prop('clock', [24,2.3,57.69], 0x13a388, 'south');
  prop('pot', [28,2.3,57.69], 0xff6599, 'south');
  prop('clock', [38.99,2,32.4], 0xff9234, 'east');
  prop("pot", [-21,10.31,-114], 0xffdf4b);
  prop("pot", [-15,10.31,-114], 0xff6097);
}

export function tend(s) {
  const o = s.out;
  if (o.blitz && s.time >= o.blitz.end) {
    const score = o.blitz.score;
    o.bestBloom = Math.max(score, o.bestBloom || 0);
    o.blitz = null;
    s.events.push({k:'raceEnd', score, best:o.bestBloom});
  }
  // A single painted door takes out the hook. A floor needs a linked pair.
  for (let i = 0; i < o.cargo.length; i++) {
    const b = o.cargo[i];
    if (b.held) { b.rang = false; continue; }
    if (b.off) continue;
    if (b.pin) {
      const axis = b.it.mount === 'east' ? 0 : 2;
      for (let j = 0; j < 2; j++) {
        const p = s.portals[j];
        if (!p || p.n[axis] !== -1 || Math.abs(p.c[axis]-b.c[axis]-.31) > .05 || !inRect(p,b.c,.18)) continue;
        b.pin = false;
        wake(b);
        b.v[axis] = -1.4;
        b.w[axis] = 3;
        s.events.push({k:'unhook', b});
        break;
      }
    }
    if ((b.it.cargo !== 'pot' && b.it.cargo !== 'clock') || b.sleep || b.c[1] > .85 || b.v[1] >= -1) continue;
    const dx = b.c[0]-36, dz = b.c[2]-54;
    if (dx*dx + dz*dz > 1.4*1.4) continue;
    if (b.it.cargo === 'clock') {
      if (b.rang || o.blitz) continue;
      b.rang = true;
      o.blitz = {end:s.time + 30, score:0};
      b.v = [-4,6,0];
      s.events.push({k:'raceStart'});
      continue;
    }
    if (o.blitz) o.blitz.score++;
    const n = o.blooms = (o.blooms || 0)+1;
    b.bloomSafe=s.time+3;
    b.v = [-5, n%3 ? 7 : 15, -2];
    b.w = [3, 0, 6];
    s.events.push({k:'bloom', n, at:[...b.c]});
  }
}
