// Room for Trouble: the title screen. A yellow door, a pink door, and everybody you can play as walks in one and out the other, for as long as you look.
// Poke somebody and he jumps. Nothing in here knows about the game: it has a scene of its own, and game.js says when to draw it.
import * as THREE from 'three';
import { Pool } from './parts.js';
import { SHOT, GOOFS } from './gear.js';
import { makeGoof, makeCoat } from './goofs.js';
import { goatModel } from './props.js';
import { LETTERS } from './letters.js';

const IN = [-3.7, .98], OUT = [.95, .98], HW = .52, HH = .86, SPEED = .62, GAP = 1.3, BEND = .95, FRONT = 1.3, DEEP = .75; // where the doors are, half their size. SPEED: meters a second. GAP: between two people. FRONT: how far out from the wall they walk
const BOX = [-4.62, 1.9, -.32, 4.42]; // what has to fit on the screen next to the menu: left, right, bottom, top
const ORDER = ['floatie', 'plunk', 'crumbs', 'hugs', 'nub', 'gil', 'goat', 'spooks', 'moe', 'detour', 'pail', 'pete', 'lefty'];
const dice = q => () => (q = (q * 48271) % 2147483647) / 2147483647, lin = c => new THREE.Color(c);

// the way from one door to the other, seen from above: straight out, around the corner, along the wall, around the corner, straight in
const LONG = OUT[0] - IN[0] - 2 * BEND, ARC = BEND * Math.PI / 2, STEP = FRONT - BEND + DEEP;
export const WAY = 2 * (STEP + ARC) + LONG;
export function spot(d) { // meters from the pink door: [x, z, which way you go, 0 to 1: how far you're past the corner]
  const turn = a => [Math.sin(a), Math.cos(a)];
  if (d < STEP) return [OUT[0], d - DEEP, 0];
  if ((d -= STEP) < ARC) { const a = d / BEND, [s, c] = turn(a); return [OUT[0] - BEND * (1 - c), FRONT - BEND + BEND * s, a]; }
  if ((d -= ARC) < LONG) return [OUT[0] - BEND - d, FRONT, Math.PI / 2];
  if ((d -= LONG) < ARC) { const a = d / BEND, [s, c] = turn(a); return [IN[0] + BEND * (1 - s), FRONT - BEND * (1 - c), Math.PI / 2 + a]; }
  return [IN[0], FRONT - BEND - (d - ARC), Math.PI];
}

// a tile: flat in front, with a slanted edge all around. Cheap, because there are seven hundred
function tile(w, h, d, e) {
  const p = [], n = [], A = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], B = A.map(([x, y]) => [x - Math.sign(x) * e, y - Math.sign(y) * e]), quad = (a, b, c, q, m) => { for (const v of [a, b, c, a, c, q]) { p.push(...v); n.push(...m); } };
  quad([...B[0], d], [...B[1], d], [...B[2], d], [...B[3], d], [0, 0, 1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = [[0, -.8, .6], [.8, 0, .6], [0, .8, .6], [-.8, 0, .6]][i]; quad([...A[i], d - e], [...A[j], d - e], [...B[j], d], [...B[i], d], m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
function hexagon(c) { // one piece of honeycomb, pointing at you
  const p = [], n = [], at = (i, r, z) => [Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r, z], put = (m, ...v) => { for (const q of v) { p.push(...q); n.push(...m); } };
  for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3, x = Math.cos(a), y = Math.sin(a), top = [at(i, c * .8, .17), at(i + 1, c * .8, .17)], mid = [at(i, c * .97, .13), at(i + 1, c * .97, .13)], low = [at(i, c * .97, -.04), at(i + 1, c * .97, -.04)];
    put([0, 0, 1], [0, 0, .17], ...top); put([x * .75, y * .75, .66], mid[0], mid[1], top[1], mid[0], top[1], top[0]); put([x, y, 0], low[0], low[1], mid[1], low[0], mid[1], mid[0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
const many = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, y, z, rx, ry, rz, s, k], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (k !== undefined) m.setColorAt(i, c.set(k)); }); m.frustumCulled = false; return m; };
const picture = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const round = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const PAINTS = [['#ffc414', '#f39a00', '#fff0a0', '#ff7a12', '#ffd23f'], ['#ff2f8c', '#d81670', '#ffb3d4', '#8b35ff', '#ff5ca5']];

export function makeParade(R, env, { still = false, quick = false, film = { plain: f => f() } } = {}) {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .5, 60), rnd = dice(77), shiny = o => new THREE.MeshStandardMaterial({ roughness: .3, envMap: env, envMapIntensity: .5, ...o }); sc.background = lin(0x0a4a50);
  for (const [c, k, x, y, z] of [[0xfff0da, 2.3, -3.5, 7, 7.5], [0xff6fb0, 1, 6, 1, 3], [0x6fa8ff, 1, -6, 1, -1]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); sc.add(l); } sc.add(new THREE.HemisphereLight(0xdfe6ff, 0x4a4a6a, .8));
  // ---------- the wall and the platform ----------
  const W = .74, H = .37, wall = []; for (let y = 0; y < 21; y++) for (let x = -14; x <= 19; x++) wall.push([(x + (y & 1 ? .5 : 0)) * W, y * H + H / 2, 0, (rnd() - .5) * .03, (rnd() - .5) * .03, 0, 1, y === 2 ? '#f4ead0' : ['#1f8f92', '#1c8588', '#219a9b', '#187a7f'][rnd() * 4 | 0]]);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 9).translate(0, 4.5, 0), new THREE.MeshBasicMaterial({ color: 0x0a4a50 })), floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2).translate(0, 0, 22), shiny({ color: 0x26324a, roughness: .42 })), edge = []; for (let i = -28; i < 36; i++) edge.push([i * .54, .012, 2.75, 0, 0, 0, 1]);
  sc.add(back, floor, many(tile(W - .03, H - .03, .045, .018), shiny({ roughness: .24 }), wall), many(new THREE.BoxGeometry(.5, .03, .34), shiny({ color: 0xffc414, roughness: .5 }), edge));
  // ---------- the doors ----------
  const C = .105, cells = [], bits = [], hide = [], far = (x, y) => { const a = Math.abs(x) - HW + .42, b = Math.abs(y) - HH + .42; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - .42; };
  const sky = picture(256, 384, (g, w, h) => { const f = g.createRadialGradient(w / 2, h * .45, 10, w / 2, h / 2, h * .62); f.addColorStop(0, '#3b2a86'); f.addColorStop(.55, '#1b1550'); f.addColorStop(1, '#0a0a26'); g.fillStyle = f; g.fillRect(0, 0, w, h); const r = dice(91); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; g.beginPath(); g.arc(r() * w, r() * h, r() ** 3 * 2.4 + .6, 0, 7); g.fill(); } });
  [IN, OUT].forEach(([X, Y], i) => {
    const r = dice(5813 + i * 3571), ink = () => { const t = r(); return PAINTS[i][t < .42 ? 0 : t < .64 ? 1 : t < .72 ? 2 : t < .86 ? 3 : 4]; };
    for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const x = a * C * 1.5, y = (b + (a & 1 ? .5 : 0)) * C * Math.sqrt(3), d = far(x, y), k = ink(), m = r(); if (d < 0 || d > .225 + m * .15 || Y + y < .1) continue; cells.push([X + x, Y + y, .05 + r() * .05, 0, 0, 0, 1, k]); hide.push([X + x + .07, Y + y - .09, .052, 0, 0, 0, 1]); }
    for (let n = 0; n < 12; n++) { const t = r() * 6.283, k = .3 * (1.05 + r() * .9); bits.push([X + Math.cos(t) * (HW + k), Math.max(.08, Y + Math.sin(t) * (HH + k)), .15 + r() * .5, r() * 1.2, r() * 1.2, r(), C * (.3 + r() * .75), ink()]); }
    const g = new THREE.ShapeGeometry(round((HW + C) * 2, (HH + C) * 2, .5), 10), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) / (HW + C) / 2 + .5, uv.getY(q) / (HH + C) / 2 + .5); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: sky })); m.position.set(X, Y, .055); sc.add(m);
  });
  const shade = o => new THREE.MeshBasicMaterial({ color: 0x031d24, transparent: true, depthWrite: false, ...o }), loose = many(new THREE.BoxGeometry(1, 1, 1), shiny({}), bits); sc.add(many(new THREE.CircleGeometry(C, 6), shade({ opacity: .28 }), hide), many(hexagon(C), shiny({ roughness: .34 }), cells), loose);
  // ---------- the title ----------
  const letters = [], face = { cream: 0xfff4d6, gold: 0xffcb22 }, side = shiny({ color: 0xe0307f, roughness: .5 }), dark = shade({ opacity: .34 });
  const word = (text, size, deep, color, X, Y, seed, swing, lean) => { const r = dice(seed * 613 + 7), k = size / 1000, front = shiny({ color, emissive: color, emissiveIntensity: .14 }), run = [...text].map(c => c === ' ' ? .4 * size : LETTERS[c][0] * k + .02 * size); let x = X;
    [...text].forEach((c, i) => { const w = run[i], mid = x + w / 2; x += w; if (c === ' ') return; const q = new THREE.ShapePath(); for (const m of LETTERS[c][1].matchAll(/([MLQ])([-\d ]+)/g)) { const v = m[2].split(' ').map(n => n * k); m[1] === 'M' ? q.moveTo(...v) : m[1] === 'L' ? q.lineTo(...v) : q.quadraticCurveTo(...v); }
      const shapes = q.toShapes(), lay = g => g.translate(-LETTERS[c][0] * k / 2, -size * .36, 0), m = new THREE.Mesh(lay(new THREE.ExtrudeGeometry(shapes, { depth: deep, bevelEnabled: true, bevelThickness: size * .03, bevelSize: size * .022, bevelSegments: 2, curveSegments: 7 })), [front, side]), d = new THREE.Mesh(lay(new THREE.ShapeGeometry(shapes, 7)), dark), rest = [mid, Y + (mid - X) * lean + (r() - .5) * 2 * .05 * size, .25], roll = (r() - .5) * 2 * swing + lean;
      m.position.set(...rest); m.rotation.z = d.rotation.z = roll; d.position.set(rest[0] + .15, rest[1] - .2, .056); d.scale.setScalar(1.03); letters.push({ m, d, rest, roll, hop: -1, wait: 0 }); sc.add(d, m); }); };
  word('ROOM FOR', .58, .16, face.cream, -4.42, 3.82, 4, .035, .03); word('TROUBLE', 1.12, .3, face.gold, -4.46, 2.78, 9, .06, .03);
  // ---------- everybody ----------
  const pool = new Pool(shiny({ roughness: .7, envMapIntensity: .5 }), 60), time = { value: 0 }; pool.mesh.castShadow = pool.mesh.receiveShadow = false; sc.add(pool.mesh);
  const blob = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: picture(64, 64, (g, w) => { const f = g.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(6,10,24,.72)'); f.addColorStop(1, 'rgba(6,10,24,0)'); g.fillStyle = f; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false }), Array.from({ length: 12 }, () => [0, -9, 0, 0, 0, 0, 1])), M = new THREE.Matrix4(); sc.add(blob);
  const cast = {}, crowd = []; // crowd: who's on the way right now, the one in front first
  const meet = id => cast[id] ||= (() => { if (id === 'goat') { const g = goatModel(time, () => cast.goat?.cry > 0); g.g.scale.setScalar(1.42); sc.add(g.g); return { id, g: g.g, goat: g, cry: 0 }; }
    const o = GOOFS.find(o => o.id === id), b = makeGoof(id, o.own, { smooth: quick ? .3 : .5, coat: makeCoat(m => m, env), seed: ORDER.indexOf(id) * 2.7 }); b.g.scale.setScalar(.94); b.g.traverse(m => { m.castShadow = m.receiveShadow = m.frustumCulled = false; }); sc.add(b.g); return { id, g: b.g, b }; })();
  let next = 0, t = 0; const join = d => { const who = meet(ORDER[next]); next = (next + 1) % ORDER.length; Object.assign(who, { d, hop: -1, down: 0, cry: 0 }); who.g.visible = true; crowd.push(who); };
  for (let i = 0; i < 6; i++) join(WAY - .78 - i * (WAY - 1.35) / 5);
  const pose = (who, i) => {
    const [x, z, way] = spot(Math.min(who.d, WAY)), open = Math.min(1, Math.max(0, (who.d - STEP) / ARC)) * Math.min(1, Math.max(0, (WAY - STEP * .6 - who.d) / ARC)), turn = way - .95 * open * Math.sin(Math.min(Math.PI, way)), up = who.hop >= 0 ? Math.sin(Math.min(1, who.hop / .62) * Math.PI) * .62 : 0; // (they turn a bit toward you while they walk along the wall)
    who.g.position.set(x, up, z); who.g.rotation.set(0, -turn + Math.PI, 0);
    if (who.goat) { const o = who.down > 0 ? Math.min(1, Math.min(who.down, 1.9 - who.down) * 6) : 0; who.g.position.y = .71 * (1 - o) + .36 * o + up; who.g.rotation.set(0, -turn + Math.PI, 0); who.goat.g.rotateZ(o * Math.PI / 2); who.goat.live({ mode: o > .4 ? 'out' : 'walk', t: who.down > 1.2 ? 1 : 9 }, { v: [0, 0, o || still ? 0 : SPEED * 2.4] }); }
    else who.b.live({ walk: who.d * 1.25, go: still || up ? 0 : .85, air: up ? 1 : 0, t: t + 3, h: 1.6, pitch: .02, look: [up ? .4 : 0, .06] });
    const s = (who.goat ? 1.3 : 1.25) * (1 - up * .5); M.makeScale(s, 1, s * .8); M.setPosition(x, .014 + i * .0004, z < .25 ? -9 : z); blob.setMatrixAt(i, M);
  };
  let vw = 1, vh = 1, skip = 0, px = 80; // px: points to a meter
  const out = {
    // stage: the piece of the screen next to the menu, in points
    size(w, h, stage) {
      vw = w; vh = h; px = Math.min(stage.width / (BOX[1] - BOX[0]), stage.height / (BOX[3] - BOX[2])); const far = h / px / (2 * Math.tan(cam.fov * Math.PI / 360)), x = (BOX[0] + BOX[1]) / 2, y = (BOX[2] + BOX[3]) / 2; cam.aspect = w / h;
      cam.position.set(x, y + far * .018, far + .6); cam.lookAt(x, y, .6); cam.setViewOffset(w, h, w / 2 - stage.left - stage.width / 2, h / 2 - stage.top - stage.height / 2, w, h); cam.far = far + 14; cam.updateProjectionMatrix();
    },
    tick(dt) {
      if (still) dt = 0; t += dt; time.value = t;
      for (const q of letters) { if (q.wait > 0 && (q.wait -= dt) <= 0) q.hop = 0; if (q.hop >= 0 && (q.hop += dt) > .6) q.hop = -1; const up = q.hop >= 0 ? Math.sin(q.hop / .6 * Math.PI) * .26 : 0; q.m.position.set(q.rest[0], q.rest[1] + up, q.rest[2] + up * .8); q.m.rotation.z = q.roll + (q.hop >= 0 ? Math.sin(q.hop * 14) * .14 * (1 - q.hop / .6) : Math.sin(t * .9 + q.rest[0]) * .008); q.d.position.y = q.rest[1] - .2 - up * .5; }
      for (const who of crowd) { who.d += dt * SPEED; if (who.hop >= 0 && (who.hop += dt) > .62) who.hop = -1; if (who.down > 0) who.down = Math.max(0, who.down - dt); if (who.cry > 0) who.cry -= dt; }
      while (crowd.length && crowd[0].d >= WAY) crowd.shift().g.visible = false; if (!still && crowd[crowd.length - 1].d >= GAP) join(crowd[crowd.length - 1].d - GAP);
      crowd.forEach(pose); for (let i = crowd.length; i < 12; i++) { M.makeTranslation(0, -9, 0); blob.setMatrixAt(i, M); } blob.instanceMatrix.needsUpdate = true;
    },
    draw() { sc.updateMatrixWorld(); const goat = crowd.find(w => w.goat); pool.fill(goat ? goat.g : null); film.plain(() => { R.setScissorTest(false); R.setViewport(0, 0, vw, vh); R.clear(true, true, true); R.render(sc, cam); }); },
    // every other picture is plenty for walking, and the phone stays cool
    frame(dt) { skip += dt; if (skip < 1 / 34) return false; out.tick(Math.min(.06, skip)); skip = 0; out.draw(); return true; },
    // somebody gets poked: who was it? Letters count
    poke(x, y) {
      const v = new THREE.Vector3(), at = (a, b, c) => { v.set(a, b, c).project(cam); return Math.hypot((v.x + 1) / 2 * vw - x, (1 - v.y) / 2 * vh - y); }, unit = px; let best = null, near = unit * .85;
      for (const who of crowd) { const [a, c] = spot(who.d); if (c < -.1) continue; const d = at(a, .75, c); if (d < near) { near = d; best = who; } } if (best) { if (best.goat) { if (best.down <= 0) { best.down = 1.9; best.cry = .5; } } else if (best.hop < 0) best.hop = 0; return best.id; }
      let l = null; near = unit * .6; for (const q of letters) { const d = at(...q.rest); if (d < near) { near = d; l = q; } } if (l) { if (l.hop < 0) l.hop = 0; return 'letter'; } return null;
    },
    cheer() { if (!still) letters.forEach((q, i) => { q.wait = .05 + i * .05; }); }, // the title does a wave, one letter after the other
    who: () => crowd.map(w => w.id), crowd, still, scene: sc, camera: cam
  };
  return out;
}
