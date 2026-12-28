// Room for Trouble: which way a door opens. No drawing in here, so it can be tested.
//
// Every portal is a door with a leaf on a hinge. swing() tries both sides and a few angles and feels along the open leaf for
// anything in the way, so it never pokes through a wall, a post or a pane. In a floor it lies down flat if there's room for it.
import * as S from './sim.js';

export const LEAF = S.T.portalW - .03; // how wide the leaf is
const W = S.T.portalW, H = S.T.portalH, DEG = Math.PI / 180;
const UP = [-.97, -.81, -.65, -.49, -.32, -.16, 0, .16, .32, .49, .65, .81, .97]; // where to feel along the hinge. The thinnest posts are 20 cm wide, so closer together than that

// side: -1 it hangs on the left, 1 on the right. open: how far it swings, in radians. wide: 1, or less if there's no room for all of it.
// was: the way it opens now, if it's already there. It only changes sides for a good reason
export function swing(s, p, other = null, was = null) {
  const up = p.n[1], best = { side: -1, open: 0, wide: 1, score: -9 }, dist = (from, d, max, pads) => { const h = S.look(s, from, d, max); return h && (pads || !h.box?.soft || h.box.saw) ? h.dist : max; }; // a pad is so low that a door may swing over it. A seesaw isn't
  for (const side of [-1, 1]) {
    const o = S.mul(p.r, side), hinge = S.add(p.c, S.mul(o, W / 2 - .015)), at = (h, d, a = 0) => S.add(S.add(hinge, S.mul(p.u, h)), S.add(S.mul(p.n, d), S.mul(o, a)));
    const clear = a => { const d = S.add(S.mul(o, -Math.cos(a)), S.mul(p.n, Math.sin(a))); let l = LEAF; for (const h of UP) l = Math.min(l, dist(at(h, .06), d, LEAF + .03) - .03); return l; };
    // lying flat it needs even floor under it, no pad and no hole, and it mustn't cover the other door
    let flat = up > .5; if (flat) for (const a of [.2, .52, .84, 1.17]) for (const h of [-.98, -.5, 0, .5, .98]) { const d = dist(at(h, .3, a), [0, -1, 0], .5, true); if (d > .4 || d < .27) flat = false; }
    if (flat && other && S.dot(other.n, p.n) > .9 && Math.abs(S.dot(S.sub(other.c, p.c), p.n)) < .1) { const d = S.sub(other.c, at(0, 0, LEAF / 2)), across = Math.abs(S.dot(other.r, p.r)) > .5; if (Math.abs(S.dot(d, p.r)) < LEAF / 2 + (across ? W : H) / 2 + .1 && Math.abs(S.dot(d, p.u)) < H / 2 + (across ? H : W) / 2 + .1) flat = false; }
    let open = 0, wide = 0; for (const a of up > .5 ? [...(flat ? [177] : []), 104, 97, 90, 75] : up < -.5 ? [96, 90, 75] : [112, 104, 97, 90, 75]) { const l = clear(a * DEG); if (l > wide + .01) { open = a * DEG; wide = l; } if (l >= LEAF - .001) break; }
    // best: all of it fits. Then flat on the floor, then the side away from you and from the other door, so it doesn't stand in the way
    const eye = S.dot(S.sub(s.p.e, p.c), o), near = other ? S.dot(S.sub(other.c, p.c), o) : 0, score = wide / LEAF * 3 + (open > 3 ? 4 : 0) + (was ? (was.side === side ? 1 : 0) : (up < .5 && up > -.5 && eye > .3 ? -.6 : 0) - (near > 0 && near < 3 ? .3 : 0)) + (side < 0 ? .1 : 0);
    if (score > best.score) Object.assign(best, { side, open, wide: wide / LEAF, score });
  } return best;
}
// where the open leaf is: a spot on it, across from the hinge (0 to 1) and up (-1 to 1)
export function onLeaf(p, way, across, up, open = way.open) {
  const o = S.mul(p.r, way.side), hinge = S.add(p.c, S.mul(o, W / 2 - .015)), a = across * LEAF * way.wide; // shut, it reaches back over the hole. Open, it's turned about the hinge by that angle
  return S.add(S.add(hinge, S.add(S.mul(o, -Math.cos(open) * a), S.mul(p.n, Math.sin(open) * a + .055))), S.mul(p.u, up * (H - .03) / 2));
}
