// Room for Trouble: the doors. You shoot one at the wall, and it grows there: honeycomb around the edge, pixels breaking loose from it.
//
// Alone it's shut: the middle is full of tiles. The moment there's a second one they come off the wall, tumble away, and there's somewhere
// else behind them. All of that is one shape for each door and happens on the graphics chip, so a door costs two draws.
import * as THREE from 'three';
import * as S from './sim.js';
import { SHOT } from './gear.js';
import { makeRoom } from './station.js';
import { REACH, ON_DOORS, TILE, TILES } from './paint.js';

export const DOOR = SHOT, FRONT = .022; // FRONT: the hole is drawn this far in front of the wall, so whatever is painted on the wall stays behind it
export const RIM = FRONT + .012, OPENS = .7, LOOSE = 26; // RIM: the tiles around it cover the corners of the hole. OPENS: seconds until the last tile is gone. LOOSE: pixels that drift off
const W = S.T.portalW, H = S.T.portalH, GROW = .3;

// the bits of flat wall around a door that can take the paint: [left, bottom, right, top] of each, measured from the middle of the door.
// Paint stops at an edge, at a step and at anything that stands against the wall
export function flatBits(p) {
  const at = (a, b, d) => [0, 1, 2].map(i => p.c[i] + p.r[i] * a + p.u[i] * b + p.n[i] * d), lines = (d, lo, hi) => { const v = [lo, hi], i = d.findIndex(x => Math.abs(x) > .5), s = Math.sign(d[i]); for (const b of S.SOLIDS) { if ([0, 1, 2].some(k => b.min[k] > p.c[k] + 2.2 || b.max[k] < p.c[k] - 2.2)) continue; for (const e of [b.min[i], b.max[i]]) { const x = (e - p.c[i]) * s; if (x > lo + .004 && x < hi - .004) v.push(x); } } return v.sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > .003); };
  const A = lines(p.r, -REACH.x, REACH.x), B = lines(p.u, -REACH.down, REACH.up), out = []; for (let j = 0; j + 1 < B.length; j++) { let run = null; for (let i = 0; i + 1 < A.length; i++) { const a = (A[i] + A[i + 1]) / 2, b = (B[j] + B[j + 1]) / 2, ok = !S.inSolid(at(a, b, .03)) && S.inSolid(at(a, b, -.03)); if (ok && run) run[2] = A[i + 1]; else if (ok) out.push(run = [A[i], B[j], A[i + 1], B[j + 1]]); else run = null; } } return out;
}

// T: the materials (station.js). st: makes one draw only where it should. skin(p): what the wall looks like there, for its light
export function makeDoors(T, st, skin) {
  const seen = { value: [0, 0] }, open = { value: [0, 0] }, clock = { value: 0 }, out = { calm: false };
  const stuff = (key, more, head, begin, map) => { const m = st(new THREE.MeshLambertMaterial({ map: T.art, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, ...more })); m.customProgramCacheKey = () => key; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSeen: seen, uOpen: open, uClock: clock }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', begin); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSeen[2];varying vec3 vSpot;').replace('#include <map_fragment>', '#include <map_fragment>\nvec3 raw=diffuseColor.rgb;' + map).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=raw*.8;'); }; return m; }; // (they shine a bit by themselves, so you find them in the dark)
  // the rim grows outward from the middle
  const rim = stuff('door rim', {}, 'attribute vec3 spot;varying vec3 vSpot;', '#include <begin_vertex>\nvSpot=spot;', '{float d=length(vSpot.xy*vec2(1.,.62))*.8;diffuseColor.a*=smoothstep(0.,.12,(vSpot.z<.5?uSeen[0]:uSeen[1])*1.25-d);}');
  // (one pass: two would put the shader together again in every picture)
  // mid: the middle of the tile and which door it's on. luck: four numbers of its own. The last one is over 1 for a loose pixel
  const loose = stuff('door tiles', { side: THREE.DoubleSide, forceSinglePass: true }, `attribute vec3 mid;attribute vec4 luck;uniform float uSeen[2],uOpen[2],uClock;varying vec3 vSpot;
    vec2 turned(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}`, `vec3 transformed;vSpot=mid;{float i=mid.z,grown=i<.5?uSeen[0]:uSeen[1],gone=i<.5?uOpen[0]:uOpen[1];vec2 c=position.xy-mid.xy,away=mid.xy/max(.2,length(mid.xy));
    if(luck.w<1.){float k=clamp(grown*1.7-length(mid.xy)*.6,0.,1.),t=clamp(gone*1.7-(1.1-length(mid.xy))*.35-luck.x*.3,0.,1.);k*=1.+.35*sin(k*3.1416);c=turned(c,t*(luck.y-.5)*9.);
      transformed=vec3(mid.xy+c*k*(1.-t*t)+away*t*(.25+luck.z*.4),.008+t*(.3+luck.x*.9)+c.x*sin(t*6.*(luck.z-.5)));if(t>=1.)transformed=vec3(0.);}
    else{float t=fract(uClock*(.16+luck.y*.14)+luck.x),k=step(.95,grown)*sin(t*3.1416);transformed=vec3(mid.xy+c*k+away*t*(.12+luck.z*.3)+vec2(sin(t*5.+luck.x*9.)*.03,0.),${(RIM + .01).toFixed(3)}+t*(.05+luck.y*.16));}}`, '');
  const attrs = (g, n, list) => { for (const [k, s] of list) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); return g; }, wet = v => v.map(x => .34 + x * .72);
  const make = (_, i) => {
    const g = new THREE.Group(), frame = new THREE.Mesh(new THREE.BufferGeometry(), rim), [l, b, r, t] = ON_DOORS.leaf[i]; let q = 71 + i * 9; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647, uv = (x, y) => [l + (r - l) * (x / W + .5), b + (t - b) * (y / H + .5)];
    const n = TILES.length * 12 + LOOSE * 6, G = attrs(new THREE.BufferGeometry(), n, [['position', 3], ['normal', 3], ['uv', 2], ['mid', 3], ['luck', 4], ['color', 3]]), A = G.attributes; let o = 0;
    const corner = (x, y, m, k, u) => { A.position.setXYZ(o, x, y, 0); A.normal.setXYZ(o, 0, 0, 1); A.uv.setXY(o, ...u); A.mid.setXYZ(o, m[0], m[1], i); A.luck.setXYZW(o++, ...k); };
    for (const m of TILES) { const k = [rnd(), rnd(), rnd(), 0], P = Array.from({ length: 6 }, (_, j) => [m[0] + Math.cos(j * Math.PI / 3) * TILE * 1.03, m[1] + Math.sin(j * Math.PI / 3) * TILE * 1.03]); for (let j = 1; j < 5; j++) for (const c of [P[0], P[j], P[j + 1]]) corner(...c, m, k, uv(...c)); }
    for (let j = 0; j < LOOSE; j++) { const a = rnd() * 6.283, m = [Math.cos(a) * (W / 2 + .1), Math.max(-H / 2 + .05, Math.sin(a) * (H / 2 + .1))], k = [rnd(), rnd(), rnd(), 2], z = .012 + rnd() * .022, c = TILES[rnd() * TILES.length | 0], u = uv(c[0], c[1] - TILE * .35); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) corner(m[0] + x * z, m[1] + y * z, m, k, u); }
    G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.4); const tiles = new THREE.Mesh(G, loose); frame.renderOrder = 3; tiles.renderOrder = 4; frame.receiveShadow = true; g.add(frame, tiles); return { g, frame, tiles, p: null, o: null, t: 0, seen: 0 };
  };
  const doors = DOOR.map(make);
  // a new spot: cut the rim to fit, and take on the light that falls there
  function put(d, i, p) {
    const sk = skin(p), at = (a, b) => [0, 1, 2].map(k => p.c[k] + p.r[k] * a + p.u[k] * b), [l, b0, r, t] = ON_DOORS.frame[i], cut = []; for (const [x0, y0, x1, y1] of flatBits(p)) { const nx = Math.max(1, Math.ceil((x1 - x0) / .6)), ny = Math.max(1, Math.ceil((y1 - y0) / .6)); for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) cut.push([x0 + (x1 - x0) * k / nx, y0 + (y1 - y0) * j / ny, x0 + (x1 - x0) * (k + 1) / nx, y0 + (y1 - y0) * (j + 1) / ny]); }
    const n = cut.length * 6, G = attrs(new THREE.BufferGeometry(), n, [['position', 3], ['normal', 3], ['uv', 2], ['spot', 3], ['color', 3]]), A = G.attributes; let o = 0; for (const [x0, y0, x1, y1] of cut) for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { A.position.setXYZ(o, x, y, RIM); A.normal.setXYZ(o, 0, 0, 1); A.uv.setXY(o, l + (r - l) * (x + REACH.x) / (REACH.x * 2), b0 + (t - b0) * (y + REACH.down) / (REACH.up + REACH.down)); A.spot.setXYZ(o, x, y, i); A.color.setXYZ(o++, ...wet(sk.light(at(x, y)))); } d.frame.geometry.dispose(); d.frame.geometry = G;
    const c = d.tiles.geometry.attributes.color, mid = wet(sk.light(p.c)); for (let a = 0; a < c.count; a++) c.setXYZ(a, ...mid); c.needsUpdate = true;
  }
  return Object.assign(out, { doors,
    // hands back true in the moment something changed, so the wet floor can have another look
    live(s, dt) {
      const pair = S.openPair(s); let news = false; if (!out.calm) clock.value += dt; doors.forEach((d, i) => {
        const p = s.portals[i]; if (!p) { if (d.p) news = true; d.p = null; makeRoom(i, null); return; } if (d.p !== p) { d.p = p; d.t = 0; d.seen = pair ? .55 : 0; news = true; put(d, i, p); } if (d.o !== s.portals[1 - i]) { d.o = s.portals[1 - i]; news = true; }
        const was = d.t; d.seen = Math.min(1, d.seen + dt / GROW); d.t = pair ? Math.min(1, d.t + dt / OPENS) : 0; if (d.t === 1 && was < 1) news = true; seen.value[i] = d.seen; open.value[i] = d.t; const lid = Math.abs(p.n[1]) > .5, x = W / 2 + .3;
        makeRoom(i, p, [x, x, H / 2 + .05, H / 2 + (lid ? .2 : .5)], [W / 2 + .17, H / 2 + (lid ? .14 : .01), H / 2 + .18], Math.min(1, d.seen * 1.6));
      }); return news;
    } });
}
