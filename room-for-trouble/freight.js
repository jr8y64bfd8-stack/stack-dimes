// The customer is always right. The returns desk is always faster.
import { wake } from './bodies.js';

export function freightYard({ box, sign, things, zones, pave, lamp }) {
  // Walk straight off the east end of the arrival platform.
  box(18, -1.1, 30, 42, 0, 45, 'deck');
  box(20, -4, 32, 40, -1.1, 43, 'stone');
  zones.push({name: 'Baggage Returns', box: { min: [18, -4, 30], max: [42, 9, 45] }});
  pave('road', 18, 34, 39, 39);
  sign(14, 0, 33.8, -.5, 'BAGGAGE|RETURNS >', 1.15);
  sign(23, 0, 33, -1, 'GRAB A BAG|THROW IT IN', 1.45);
  lamp(21, 0, 43, 4);
  lamp(39, 0, 31, 5);
  box(39.3, 0, 31, 40, 5, 42, 'tile');
  // Wide mouth, with two paintable practice walls on either side.
  for (const z of [34, 38.5]) box(37.8, 0, z, 39.3, 3, z + .5, 'brick');
  box(37.8, 3, 34, 39.3, 3.5, 39, 'stone');
  sign(38.5, 3.5, 36.5, -Math.PI / 2, 'RETURNS|NO REFUNDS', 2);
  for (const z of [33, 40]) box(27.6, 0, z, 32.6, .62, z + 1, 'stone');
  const add = (cargo, x, floor, z, color) => things.push({
    kind: 'cargo', cargo, color, at: [x, floor + .31, z], yaw: Math.PI / 2
  });
  add('case', -1.3, 0, 29.9, 0xec5143);
  add('parcel', 6, 0, 31.8, 0x28b7ac);
  add('case', 29, .62, 33.5, 0xffbe23);
  add('parcel', 32, .62, 33.5, 0x31b5a5);
  add('radio', 29, .62, 40.5, 0xe76136);
  add('case', 32, .62, 40.5, 0x5788ff);
  add('radio', -11.4, .5, 32.4, 0xffbd24);
  add('parcel', -87, 5, 24.5, 0xfa739a);
  add('case', 43, -10, 67, 0x38c9b4);
}

export function returns(s, dt) {
  const o = s.out;
  for (let i=0; i<o.cargo.length; i++) {
    const b = o.cargo[i];
    if (b.c[0] < 37 && !b.waiting) continue;
    const [x,y,z] = b.c;
    if (b.held || x < 38 || x > 39.3 || z < 34.5 || z > 38.5 || y < 0 || y > 3) {
      b.waiting = 0;
      continue;
    }
    if (!b.waiting) {
      b.waiting = .42;
      s.events.push({ k: 'accepted', b });
    }
    if ((b.waiting -= dt) > 0) continue;
    const n = ++o.returns;
    wake(b);
    b.waiting = 0;
    b.c = [38.1, 1.35, 35.7 + n % 3 * .8]; // side by side, so two at once don't come out as one
    b.v = n % 3 ? [-9, 4, 0] : [-12, 10, 0];
    b.w = [0, 3, n % 3 ? 7 : 17];
    s.events.push({ k: 'returned', b, n, at: [...b.c] });
  }
}
