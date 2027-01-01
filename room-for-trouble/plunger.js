// A taut line only resists outward speed. Tangential momentum survives release.
import { LV, T, add, sub, mul, dot, len, look, forward, rayBox, openPair, inRect } from './sim.js';

import { wake } from './bodies.js';
const hole = (s, at) => openPair(s) && s.portals.some(p =>
  Math.abs(dot(sub(at,p.c),p.n)) < .02 && inRect(p,at));

export function latch(s, d = forward(s)) {
  if (!LV.wide || !s.plunger || s.held || s.out?.run || s.rope) return false;
  const eye = s.p.e, hit = look(s, eye, d, 65);
  let distance = hit?.dist ?? 65, normal = hit?.n, body;
  for (const b of s.bodies) {
    if (b.off || b.held) continue;
    const h = rayBox(eye, d, {min:sub(b.c,b.half), max:add(b.c,b.half)});
    if (h && h.t < distance) {
      body = b;
      distance = h.t;
      normal = h.n;
    }
  }
  if (!normal || distance < 1) return false;
  // The lost ones are heavy on purpose. From far off the line won't take them, or nobody would have to go and get them.
  if (body?.it?.lost && distance > 20) return false;
  const at = add(eye,mul(d,distance));
  if (!body && hole(s,at)) return false;
  s.rope = { at, normal, body, offset:body && sub(at,body.c), length:distance, reel:false,
    trips:s.trips, falls:s.falls, bodyTrips:body?.trips, box:!body && hit.box };
  if(body && body.m<4) {
    body.pin=false;
    wake(body);
    s.rope.yank=true;
    s.rope.release=s.time+2.5;
    body.w=[3,0,-5];
    s.events.push({k:'yank',who:body.name,b:body});
  }
  return true;
}

export function pullLine(s, dt) {
  const r = s.rope, b = r.body, p = s.p;
  if (!s.plunger || s.held || s.out?.run || s.trips !== r.trips || s.falls !== r.falls ||
      b?.off || b?.trips !== r.bodyTrips || r.box?.gone || (!b && hole(s,r.at))) { s.rope = null; return; }
  // A loose object must never become a moving anchor for its thrower.
  if (b && !r.yank && !b.upright) { s.rope=null; return; }
  if (b) r.at = add(b.c,r.offset);
  const delta = sub(r.at,p.e), distance = len(delta);
  if (distance < .5 || distance > r.length + 4) { s.rope = null; return; }
  const n = mul(delta,1/distance);
  // Cut the line before it can pull through a solid corner.
  if (look(s,p.e,n,distance-.25)) { s.rope = null; return; }
  if (r.yank) {
    const to=sub(p.e,b.c);
    to[1]-=.42;
    const left=len(to);
    if(left<1.9 || s.time>=r.release) {
      b.v=mul(b.v,.12);
      s.rope=null;
      return;
    }
    wake(b);
    b.v=mul(to,Math.min(19, (left-1.45)*10)/left);
    b.v[1]+=Math.min(3,left*.3);
    return;
  }
  if (r.reel) r.length = Math.max(1.35,r.length - 12*dt);
  const stretch = distance - r.length;
  if (stretch < -.02) return;
  // Support some of the rider's weight on an uphill tow. A free swing gets full gravity.
  if (r.reel && n[1] > 0 && !p.light) p.v[1] += T.gravity * dt * Math.min(.8,3*n[1]);
  const closing = dot(p.v,n), target = Math.min(17,Math.max(0,stretch*16));
  if (closing < target) p.v = add(p.v,mul(n,target-closing));
}
