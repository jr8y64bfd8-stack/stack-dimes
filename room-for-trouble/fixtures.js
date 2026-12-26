// Room for Trouble: everything at a stop that a rule is attached to. Scales, glass, gum, paper, broken machines, blank billboards.
// Where they stand and what they do is in levels.js and sim.js. In here is only what they look like, so every stop gets the same ones and
// you only have to learn them once: pink bounces, paper tears, a red ring wants a hit, white billboards are there to be painted on.
//
// Each one adds its shapes to the shop. Whatever moves goes in shop.movers: a function that builds it and gives back what to do in every picture.
// If that has a poke, it hears about everything that happens in the room.
import * as THREE from 'three';
import * as S from './sim.js';
import { Kit } from './gear.js';
import { RATIO, spotOf, isOwn } from './paint.js';
import { INK, IRON, BLACK, ZINC, YELLOW, gateAt, frame } from './station.js';

const STAY = [0, 0, 0, -1], UP = [0, 1, 0], RED = 0xff3b24, GO = 0x5cff6a, mid = b => [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), dim = b => [0, 1, 2].map(i => b.max[i] - b.min[i]);
const rand = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
export const kit = f => { const k = new Kit(); k.pin = STAY; f(k); return k; };
// a lamp that can change its color
export function lens(shape, g, p, r, hex = 0x1a1a1a) { const m = shape(kit(k => k.ball(0, 0, 0, r, 0xffffff, 'glow', { detail: 1 })), g, p), c = m.geometry.attributes.color, col = new THREE.Color(); m.position.set(...p); let was = -1; const set = (h, k = 1) => { const id = h + k * 1e-3; if (id === was) return; was = id; col.setHex(h).multiplyScalar(k); for (let i = 0; i < c.count; i++) c.setXYZ(i, col.r, col.g, col.b); c.needsUpdate = true; }; set(hex); return { m, set }; }
// a picture off one of the sheets, on something that moves. at: where it is in the room, for the light
export function card(T, to, key, w, { h = w / RATIO(key), at, n, bright = 0, lift = 1, x = 0, y = 0, z = 0, spin = 0, cut = null } = {}) {
  T.used?.add(key); let [l, b, r, t] = spotOf(key); if (cut) [l, b, r, t] = [l + (r - l) * cut[0], b + (t - b) * cut[1], l + (r - l) * cut[2], b + (t - b) * cut[3]]; const g = new THREE.PlaneGeometry(w, h); g.attributes.uv.array.set([l, t, r, t, l, b, r, b]); T.dress(g, at, { n, bright, lift }); const m = new THREE.Mesh(g, isOwn(key) ? T.mine : T.cards); m.renderOrder = 2; m.position.set(x, y, z); m.rotation.z = spin; to.add(m); return m;
}

export function fixtures(r, L, m, T, front) {
  L.pads.forEach((P, i) => scale(r, P, i)); for (const b of L.glass || []) glass(r, b, T); for (const b of L.jelly || []) gum(r, b); for (const b of L.bars || []) bars(r, b); for (const b of L.rugs) if (b.soft) (b.carpet ? carpet : plate)(r, b, L); for (const b of L.paint || []) billboard(r, b, L);
  const sheets = L.crack0.filter(k => k.kind); sheets.forEach((k, i) => paperwork(r, k, i, L)); L.bangs.forEach(k => (LOOKS[k.look] || LOOKS.plain)(r, k, L)); for (const q of L.tell || []) teller(r, q); for (const k of ['door', 'door2']) if (L[k] && gateAt(L, m) !== k) shutter(r, L[k], k); if (front) signal(r, L, front); if (L.hot.length) heat(r, L); if (L.chute) shaft(r, L); r.movers.push(dents);
}

// ---------- the scales. Put something heavy on one ----------
function scale(r, P, i) {
  const [w, , d] = dim(P), [x, , z] = mid(P), y = P.min[1], big = (P.need || 1) > 1, e = .13;
  r.with(null, STAY, k => { for (const [a, b, c, f, along] of [[x - w / 2, z - d / 2, w, e, 1], [x - w / 2, z + d / 2 - e, w, e, 1], [x - w / 2, z - d / 2, e, d, 0], [x + w / 2 - e, z - d / 2, e, d, 0]]) { const n = Math.max(3, Math.round((along ? c : f) / .2)), l = (along ? c : f) / n; for (let q = 0; q < n; q++) k.slab(along ? a + q * l : a, y, along ? b : b + q * l, along ? a + (q + 1) * l : a + c, y + .055, along ? b + f : b + (q + 1) * l, (q + (along ? 0 : 1)) & 1 ? 0x17181a : YELLOW, 'shell'); } });
  r.movers.push((g, shape, T) => {
    const top = new THREE.Group(); top.position.set(x, y, z); g.add(top); const W = w - e * 2, D = d - e * 2, at = [x, y + .1, z]; shape(kit(k => { k.box(0, .055, 0, W, .05, D, big ? 0x3a3f44 : 0x8b9296, 'dark', { b: .012 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod([a * (W / 2 - .09), .078, b * (D / 2 - .09)], [a * (W / 2 - .09), .088, b * (D / 2 - .09)], .03, .03, ZINC, 'metal', { sides: 10 }); }), top, at);
    const c = card(T, top, big ? 'heavy' : 'pad', Math.min(W, D) * .74, { at, bright: .12 }); c.rotation.x = -Math.PI / 2; c.position.y = .086; const glow = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => { const q = shape(kit(k => k.box(0, 0, 0, a ? .035 : W * .8, .02, a ? D * .8 : .035, 0xffffff, 'glow')), top, at); q.position.set(a * (W / 2 - .04), .078, b * (D / 2 - .04)); return q; }), cs = new THREE.Color(); let was = null;
    return (s, t) => { const q = s.pads[i], down = Math.max(q.t, q.short ? .35 + Math.sin(t * 30) * .05 : 0); top.position.y = y - down * .045; const now = q.on ? 1 : 0; if (now !== was) { was = now; cs.setHex(now ? GO : RED); for (const o of glow) { const a = o.geometry.attributes.color; for (let j = 0; j < a.count; j++) a.setXYZ(j, cs.r, cs.g, cs.b); a.needsUpdate = true; } } };
  });
}
// over the train: one lamp for everything it's still waiting on
function signal(r, L, m) {
  const list = [...L.pads.map((p, i) => ({ icon: p.need > 1 ? 'icHeavy' : 'icPad', on: s => s.pads[i].on })), ...L.bangs.map(k => ({ icon: 'icHit', on: () => k.on }))]; if (!list.length) return; const { F, lamps: { at: [X, Y], up } } = m, W = .34, N = list.length, spot = i => { const d = (i - (N - 1) / 2) * W; return up ? [X, Y - d] : [X + d, Y]; }, at = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(F).toArray();
  r.with(F, [...at(X, Y, 0), .6], k => { k.box(X, Y, .1, up ? .36 : N * W + .1, up ? N * W + .1 : .36, .16, BLACK, 'dark', { b: .025 }); list.forEach((q, i) => { const [x, y] = spot(i); k.ring(x, y + .02, .18, .1, .016, IRON, 'dark', { seg: 18 }); k.box(x, y + .13, .24, .22, .012, .14, BLACK, 'dark', { b: .004, rx: .2 }); r.card(q.icon, F, .13, .13, k.pin, { x, y: y - .125, z: .185, bright: .35 }); }); });
  r.movers.push((g, shape) => { const all = list.map((q, i) => { const [x, y] = spot(i); return lens(shape, g, at(x, y + .02, .17), .088); }); return (s, t) => { list.forEach((q, i) => { const on = q.on(s); all[i].set(on ? GO : RED, on ? 1.25 : .75 + .25 * Math.round(.5 + .5 * Math.sin(t * 3.2))); }); }; });
}
// a sign that says how a scale is doing, for one you can't see
function teller(r, q) {
  const c = mid(q), ax = q.n.findIndex(Boolean); c[ax] = q.n[ax] > 0 ? q.min[ax] : q.max[ax]; const F = frame(c, q.n), at = (a, b, z) => new THREE.Vector3(a, b, z).applyMatrix4(F).toArray();
  r.with(F, [...c, .6], k => { k.box(0, 0, .02, 1, 1, .05, BLACK, 'dark', { b: .03 }); for (const s of [-1, 1]) for (const o of [-1, 1]) k.ball(s * .43, o * .43, .05, .022, ZINC, 'metal', { detail: 0 }); r.card('icPad', F, .52, .52, k.pin, { y: -.16, z: .05, bright: .3 }); });
  r.movers.push((g, shape) => { const a = lens(shape, g, at(0, .3, .05), .13); return s => a.set(s.pads[q.pad].on ? GO : RED); });
}

// ---------- things in the way ----------
export let pane = null; export const windowGlass = T => pane ||= T.make(new THREE.MeshStandardMaterial({ color: 0xcfe6dc, transparent: true, opacity: .15, roughness: .06, metalness: 0, envMap: T.lux.envMap, envMapIntensity: .4, depthWrite: false }));
function glass(r, b, T) { // the ticket office kind, in a steel frame
  const v = dim(b), c = mid(b), ax = v[0] < v[2] ? 0 : 2, o = 2 - ax, W = v[o], H = v[1], n = [0, 0, 0]; n[ax] = 1; const F = frame(c, n);
  r.with(F, STAY, k => { const e = .085, d = v[ax] + .05, bar = (x, y, w, h) => k.box(x, y, 0, w, h, d, INK.trim, 'shell', { b: .012 }); bar(0, H / 2 - e / 2, W, e); bar(0, -H / 2 + e / 2, W, e); bar(-W / 2 + e / 2, 0, e, H); bar(W / 2 - e / 2, 0, e, H); const cols = Math.max(1, Math.round(W / 2.4)); for (let i = 1; i < cols; i++) bar(-W / 2 + W * i / cols, 0, .06, H); for (let y = -H / 2 + 1.05; y < H / 2 - .6; y += 1.75) bar(0, y, W, .05); });
  r.movers.push(g => { const q = new THREE.Mesh(new THREE.BoxGeometry(...v.map((x, i) => i === ax ? x * .6 : x)), windowGlass(T)); q.position.set(...c); q.renderOrder = 4; g.add(q); return null; });
}
// low ones are a railing: posts, two thin bars and something to lean on
function railing(r, b) { const v = dim(b), o = v[0] > v[2] ? 0 : 2, c = mid(b), n = Math.max(1, Math.round(v[o] / 1.47)), y = b.min[1]; r.with(null, STAY, k => { const run = (y0, y1, w, col) => { const p = [...c], q = [...c]; p[o] = b.min[o]; q[o] = b.max[o]; p[2 - o] -= w; q[2 - o] += w; k.slab(p[0], y + y0, p[2], q[0], y + y1, q[2], col, 'shell'); }; for (let i = 0; i <= n; i++) { const p = [...c]; p[o] = b.min[o] + .03 + (v[o] - .06) * i / n; k.slab(p[0] - .03, y, p[2] - .03, p[0] + .03, y + v[1] - .04, p[2] + .03, INK.trim, 'shell'); } run(v[1] - .05, v[1], .045, INK.trim); run(v[1] * .62, v[1] * .62 + .03, .014, INK.trim); run(v[1] * .34, v[1] * .34 + .03, .014, INK.trim); run(.02, .13, .012, INK.deep); }); }
// a fence like on a farm. The boards never got straightened out again
function fence(r, b) { const v = dim(b), o = v[0] > v[2] ? 0 : 2, c = mid(b), n = Math.max(1, Math.round(v[o] / 1.7)), y = b.min[1], R = rand(Math.round(Math.abs(c[0] * 31 + c[2] * 17)) + 3), C = [0x8a5e38, 0x7a5230, 0x96683e]; r.with(null, STAY, k => { for (let i = 0; i <= n; i++) { const p = [...c]; p[o] = b.min[o] + .07 + (v[o] - .14) * i / n; k.box(p[0], y + v[1] / 2 + .02, p[2], .14, v[1] + .04, .14, C[1], 'wood', { b: 0 }); } for (let i = 0; i < n; i++) for (const h of [.2, .48, .76]) { const s = [.05, .17, .05], p = [...c]; s[o] = v[o] / n; p[o] = b.min[o] + v[o] * (i + .5) / n; p[2 - o] += i & 1 ? .06 : -.06; const t = (R() - .5) * .05; k.box(p[0], y + h * v[1] / .9, p[2], ...s, C[Math.floor(R() * 3)], 'wood', { b: 0, rz: o ? 0 : t, rx: o ? t : 0 }); } }); }
// the kind they put in front of a line. b.max[1] is the top of the posts
function rope(r, b) { const v = dim(b), o = v[0] > v[2] ? 0 : 2, c = mid(b), n = Math.max(1, Math.round(v[o] / 1.75)), y = b.min[1]; r.with(null, STAY, k => { const at = i => { const p = [...c]; p[o] = b.min[o] + v[o] * i / n; return p; }; for (let i = 0; i <= n; i++) { const [x, , z] = at(i); k.rod([x, y, z], [x, y + .04, z], .17, .15, 0x6b5a2a, 'metal', { sides: 10 }); k.rod([x, y, z], [x, y + v[1] - .05, z], .026, .026, 0xc8a040, 'metal', { sides: 7 }); k.ball(x, y + v[1] - .03, z, .05, 0xc8a040, 'metal', { detail: 1 }); if (i === n) break; const q = at(i + 1), m = [(x + q[0]) / 2, y + v[1] - .3, (z + q[2]) / 2]; k.pipe([[x, y + v[1] - .1, z], m, [q[0], y + v[1] - .1, q[2]]], .024, 0x8a2a2a, 'cloth', 6, 5); } }); }
// a carpet. It doesn't take a door, and it doesn't take shoes either
function carpet(r, b) { const c = mid(b), [w, , d] = dim(b), y = b.min[1]; r.with(null, STAY, k => { k.box(c[0], y + .02, c[2], w, .04, d, 0x6a1f1a, 'cloth', { b: 0 }); k.box(c[0], y + .026, c[2], w - .14, .04, d - .3, 0xc29a3a, 'cloth', { b: 0 }); k.box(c[0], y + .031, c[2], w - .2, .04, d - .4, 0x8a2822, 'cloth', { b: 0 }); }); }
function bars(r, b) { if (b.look) return (b.look === 'rope' ? rope : fence)(r, b); const v = dim(b), o = v[0] > v[2] ? 0 : 2, c = mid(b), n = Math.round(v[o] / .48); if (v[1] < 1.4) return railing(r, b); r.with(null, STAY, k => { for (let i = 0; i <= n; i++) { const p = [...c], q = [...c]; p[o] = q[o] = b.min[o] + .04 + (v[o] - .08) * i / n; p[1] = b.min[1]; q[1] = b.max[1]; k.rod(p, q, .034, .034, 0x59626a, 'metal', { sides: 8 }); } for (const y of [.05, v[1] / 2, v[1] - .05]) { const s = [.07, .07, .07]; s[o] = v[o]; k.box(c[0], b.min[1] + y, c[2], ...s, IRON, 'dark'); } }); }
// the mat Flop swings at
function plate(r, b, L) { const [w, , d] = dim(b), [x, , z] = mid(b), y = b.min[1]; r.with(null, STAY, k => { k.box(x, y + .025, z, w, .05, d, 0x8a2f22, 'cloth', { b: .015 }); k.box(x, y + .032, z, w - .16, .05, d - .16, 0xc24a34, 'cloth', { b: .01 }); if (L.tee) { k.box(x + .06, y + .04, z, .4, .05, .44, 0xf3eee0, 'shell', { b: .008 }); k.box(x - .14, y + .04, z, .3, .049, .3, 0xf3eee0, 'shell', { b: .008, ry: Math.PI / 4 }); } }); }
// a roll-up gate, for doors that aren't the train's
function shutter(r, D, key) {
  const v = dim(D), c = mid(D), ax = v[0] < v[2] ? 0 : 2, W = v[2 - ax], H = v[1], n = [0, 0, 0]; n[ax] = 1; const o = [...c]; o[1] = D.min[1]; const F = frame(o, n);
  r.with(F, STAY, k => { for (const s of [-1, 1]) k.box(s * (W / 2 - .04), H / 2, 0, .1, H, v[ax] + .12, INK.trim, 'shell', { b: .012 }); k.box(0, H - .1, 0, W, .24, v[ax] + .2, INK.deep, 'shell', { b: .02 }); });
  r.movers.push((g, shape, T) => { const q = new THREE.Group(); q.applyMatrix4(F); g.add(q); const p = new THREE.Group(); q.add(p); shape(kit(k => { const N = 13; for (let i = 0; i < N; i++) k.box(0, (i + .5) * (H - .2) / N, 0, W - .16, (H - .2) / N - .012, .07, i % 2 ? 0x7e868a : 0x90989b, 'dark', { b: .012 }); k.box(0, .05, 0, W - .16, .1, .1, YELLOW, 'shell', { b: .015 }); }), p, [c[0], c[1], c[2] + .4]); for (const z of [1, -1]) { const a = card(T, p, 'shut', 1.2, { at: [c[0], c[1], c[2] + .4], bright: .2, y: 1.45, z: z * .045 }); if (z < 0) a.rotation.y = Math.PI; }
    return s => { const k = s[key]; p.scale.y = Math.max(.03, 1 - k); p.position.y = k * (H - .22); }; });
}

// ---------- gum ----------
// Pink means it bounces. The spot you hit sinks in, a ring runs out from it, and the whole wad wobbles
export function gum(r, b) {
  r.movers.push((g, shape, T, lit) => {
    const v = dim(b), c = mid(b), flat = v[1] < Math.min(v[0], v[2]) * .8, up = flat ? 1 : v[0] < v[2] ? 0 : 2, geo = new THREE.BoxGeometry(...v, ...v.map((x, i) => Math.max(3, Math.min(14, Math.round(x / (i === up ? .3 : .36)))))), P = geo.attributes.position, R = rand(7 + Math.round(v[0] * 10)), bumps = Array.from({ length: 7 }, () => [(R() - .5) * v[0], (R() - .5) * v[1], (R() - .5) * v[2], .5 + R() * .9, (R() - .35) * .1]);
    for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], q = p.map((x, j) => x / v[j] * 2); // a box with its corners melted
      const o = [0, 1, 2].filter(j => j !== up), e = Math.hypot(...o.map(j => Math.max(0, Math.abs(q[j]) - .62) / .38)); for (const j of o) p[j] *= 1 - .1 * Math.max(0, e - .7) - .035 * Math.abs(q[up]); const lump = bumps.reduce((a, [x, y, z, w, h]) => a + h * Math.exp(-((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) / (w * w)), 0); const s = Math.sign(q[up]) || 1; p[up] -= s * v[up] * .5 * Math.min(1, Math.max(0, e - .45) * .62) * Math.abs(q[up]); p[up] += Math.max(-.05, Math.min(.03, lump)) * (Math.abs(q[up]) > .9 ? s : 0); for (const j of o) if (Math.abs(q[j]) > .99) p[j] += Math.sign(q[j]) * (lump * .8 - .02); P.setXYZ(i, ...p); }
    geo.computeVertexNormals(); const n = P.count, N = geo.attributes.normal, col = new Float32Array(n * 3), mr = new Float32Array(n * 2), pin = new Float32Array(n * 4), fl = new Float32Array(n), C = [0, 0, 0, 0], A = new THREE.Color(b.to ? 0xff5f9e : 0xff7fb0), B = new THREE.Color(0xd63d80); // (the wads that aim are a bit louder)
    for (let i = 0; i < n; i++) { const p = [P.getX(i) + c[0], P.getY(i) + c[1], P.getZ(i) + c[2]]; lit(p, [N.getX(i), N.getY(i), N.getZ(i)], C); const k = Math.max(0, Math.min(1, (P.getY(i) / v[1] + .5) * 1.2)), l = q => Math.max(.34, C[q]); col.set([(B.r + (A.r - B.r) * k) * l(0), (B.g + (A.g - B.g) * k) * l(1), (B.b + (A.b - B.b) * k) * l(2)], i * 3); mr[i * 2 + 1] = .3; pin[i * 4 + 3] = -1; fl[i] = C[3] * .4; }
    for (const [k, a, s] of [['color', col, 3], ['mr', mr, 2], ['pin', pin, 4], ['flick', fl, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s)); const mesh = new THREE.Mesh(geo, T.whole); mesh.position.set(...c); mesh.receiveShadow = true; mesh.name = 'gum'; g.add(mesh);
    if (b.to) { const F = new THREE.Group(), a = [0, 0, 0]; if (flat) { a[1] = v[1] / 2 + .035; F.position.set(...S.add(c, a)); F.rotation.set(-Math.PI / 2, 0, 0); const way = Math.atan2(-(b.to[0] - c[0]), -(b.to[2] - c[2])); card(T, F, b.big ? 'gumUp' : 'gumGo', Math.min(v[0], v[2]) * .62, { at: S.add(c, [0, v[1] / 2 + .2, 0]), bright: .25, spin: b.big ? 0 : way }); } else { a[up] = (S.LV.start[up] < c[up] ? -1 : 1) * (v[up] / 2 + .035); const s = Math.sign(a[up]); F.position.set(...S.add(c, a)); F.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(up ? 0 : s, 0, up ? s : 0)); card(T, F, 'gumGo', v[1] * .36, { at: S.add(c, S.mul(a, 1.5)), n: a.map(Math.sign), bright: .25, spin: Math.sign((b.to[2 - up] - c[2 - up]) * (up ? s : -s)) * -Math.PI / 2 }); } g.add(F); }
    const rest = Float32Array.from(P.array), o = [0, 1, 2].filter(j => j !== up); let amp0 = 0, t0 = 9, hit = [0, 0], calm = true;
    const live = (s, t, dt) => { t0 += dt; const amp = amp0 * Math.exp(-t0 * 2.6); if (amp < .004) { if (calm) return; calm = true; } else calm = false; const w = Math.sin(t0 * 15) * amp; for (let i = 0; i < n; i++) { const p = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]], h = p[up] / v[up] + .5, d = Math.hypot(p[o[0]] - hit[0], p[o[1]] - hit[1]), ring = Math.cos(d * 3.2 - t0 * 13) * amp * Math.exp(-d * .45) * Math.min(1, t0 * 9 + .3); for (const j of o) p[j] *= 1 + w * .1 * (1 - Math.abs(h - .5)); p[up] -= ring * (flat ? h : Math.abs(h - .5) * 2 * Math.sign(h - .5)) * Math.min(.5, v[up] * .5); P.setXYZ(i, ...p); } P.needsUpdate = true; if (amp > .03 || calm) geo.computeVertexNormals(); };
    live.poke = e => { if (e.k !== 'boing' || e.box !== b) return; amp0 = Math.min(1, .3 + e.v / 15); t0 = 0; hit = o.map(j => e.at[j] - c[j]); }; return live;
  });
}

// ---------- blank billboards: where the launch walls are ----------
// (paint marks where the pale part is, as a thin box around the wall. The frame goes on the wall itself)
function billboard(r, b, L) {
  const v = dim(b), ax = v.indexOf(Math.min(...v)), c = mid(b), n = [0, 0, 0], inside = s => { const p = [...c]; p[ax] += s * .3; return L.air.some(a => S.inside(p, a)); }; n[ax] = inside(1) ? 1 : -1; if (ax === 1) return; const o = 2 - ax, F = frame(c, n), W = v[o], H = v[1];
  r.with(F, STAY, k => { const e = .1, bar = (x, y, w, h) => k.box(x, y, .03, w, h, .07, INK.trim, 'shell', { b: .012 }); bar(0, H / 2 - e / 2, W, e); bar(0, -H / 2 + e / 2, W, e); bar(-W / 2 + e / 2, 0, e, H); bar(W / 2 - e / 2, 0, e, H); });
  const p = [...c]; p[1] = b.max[1] - .92; r.tag('yourAd', p, n, Math.min(3.4, W * .56), { lift: 1.1 });
}

// ---------- paper: you go right through it ----------
// It keeps a hole in the shape of whoever did. uHole: where, and who (1 you, 2 a block)
const PAPER = []; const sheetOf = (T, i) => PAPER[i] ||= (() => {
  const holes = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)), m = T.make(new THREE.MeshLambertMaterial({ map: new THREE.Texture(), vertexColors: true, side: THREE.DoubleSide })); m.customProgramCacheKey = () => 'station paper'; m.userData.holes = holes;
  m.onBeforeCompile = sh => { sh.uniforms.uHole = { value: holes }; sh.uniforms.uDamp = { value: T.damp() }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 on;varying vec2 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn=on;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vOn;uniform vec4 uHole[6];uniform sampler2D uDamp;float seg(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
      float who(vec2 p,float k){if(k>1.5){vec2 q=abs(p)-.3;return length(max(q,0.))+min(max(q.x,q.y),0.)-.05;}float s=p.x<0.?-1.:1.;vec2 q=vec2(p.x*s,p.y);float d=length(vec2(p.x,p.y-.7))-.2;vec2 b=abs(vec2(p.x,p.y-.13))-vec2(.17,.33);d=min(d,length(max(b,0.))+min(max(b.x,b.y),0.)-.05);d=min(d,seg(q,vec2(.18,.4),vec2(.42,.74),.075));d=min(d,seg(q,vec2(.1,-.2),vec2(.25,-.95),.1));return d;}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float gap=9.;for(int i=0;i<6;i++)if(uHole[i].z>.5){vec2 n=texture2D(uDamp,vOn*.6+uHole[i].xy).rg-.5;gap=min(gap,who(vOn-uHole[i].xy,uHole[i].z)+n.x*.05+n.y*.07);}if(gap<0.)discard;if(gap<.05)diffuseColor.rgb=mix(vec3(.93,.9,.82),diffuseColor.rgb,smoothstep(.028,.05,gap));if(!gl_FrontFacing)diffuseColor.rgb=mix(vec3(.5,.4,.27),diffuseColor.rgb,.12);`); }; return m; })();
function paperwork(r, k, i, L) {
  const v = dim(k), c = mid(k), ax = k.ax, art = k.art || (k.kind === 'sheet' ? 'word' : 'ad'); if (k.kind === 'boxes') return cartons(r, k);
  if (k.kind === 'paper') { const n = [0, 0, 0]; n[ax] = 1; r.with(frame(c, n), STAY, q => { const W = v[2 - ax], H = v[1], e = .1; for (const s of [-1, 1]) { q.box(s * (W / 2 - e / 2), 0, 0, e, H, .14, INK.trim, 'shell', { b: .012 }); q.box(0, s * (H / 2 - e / 2), 0, W, e, .14, INK.trim, 'shell', { b: .012 }); } }); }
  r.movers.push((g, shape, T, lit) => {
    const n = [0, 0, 0], away = L.start[ax] + (ax === 1 ? 99 : 0) > c[ax] ? 1 : -1; n[ax] = away; const u = ax === 1 ? [-Math.round(Math.sin(L.start[3])), 0, -Math.round(Math.cos(L.start[3]))] : UP, R = S.cross(u, n), W = Math.abs(S.dot(R, v)), H = Math.abs(S.dot(u, v)), nx = Math.max(2, Math.round(W / .8)), ny = Math.max(2, Math.round(H / .8)), pos = [], nor = [], col = [], uv = [], on = [], C = [0, 0, 0, 0], key = k.word ? 'w' + k.word : art, [l, b, rr, t] = (T.used?.add(key), spotOf(key)), at = (a, o) => S.add(c, S.add(S.mul(R, a), S.mul(u, o)));
    const vert = (a, o) => { const p = at(a * W / 2, o * H / 2); lit(p, n, C, true, S.add(p, S.mul(n, .1))); pos.push(...p); nor.push(...n); col.push(...[0, 1, 2].map(q => (C[q] + C[3] * .8) * 1.05 + .06)); uv.push(l + (rr - l) * (a * .5 + .5), b + (t - b) * (o * .5 + .5)); on.push(a * W / 2, o * H / 2); };
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const q = (a, o) => vert(a / nx * 2 - 1, o / ny * 2 - 1); q(x, y); q(x + 1, y); q(x + 1, y + 1); q(x, y); q(x + 1, y + 1); q(x, y + 1); }
    const geo = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2], ['on', on, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); const m = sheetOf(T, i % 6); m.map = isOwn(key) ? T.mine.map : T.cards.map; const holes = m.userData.holes; holes.forEach(h => h.set(0, 0, 0, 0)); const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.name = 'paper'; g.add(mesh); let seen = 0;
    return s => { if (k.kind === 'sheet') { mesh.visible = !k.gone; return; } const mine = (s.holes || []).filter(h => h.from === k); if (mine.length === seen) return; seen = mine.length; holes.forEach((h, j) => { const o = mine[mine.length - 1 - j]; if (!o) return h.set(0, 0, 0, 0); const d = S.sub(o.at, c); h.set(S.dot(d, R), S.dot(d, u), o.who === 'you' ? 1 : 2, 0); }); };
  });
}
// a stack of boxes, for landing in
function cartons(r, k) { const v = dim(k), N = v.map(x => Math.max(1, Math.round(x / .62))), R = rand(31); r.movers.push((g, shape) => { const q = shape(kit(K => { for (let x = 0; x < N[0]; x++) for (let y = 0; y < N[1]; y++) for (let z = 0; z < N[2]; z++) { if (y === N[1] - 1 && R() < .25) continue; const s = v.map((a, i) => a / N[i]), p = [x, y, z].map((a, i) => k.min[i] + (a + .5) * s[i]); K.box(...p, s[0] * .95, s[1] * .97, s[2] * .95, [0xc99a5b, 0xb98a4e, 0xd6aa6c][R() * 3 | 0], 'cloth', { b: .015, ry: (R() - .5) * .08 }); K.box(p[0], p[1] + s[1] * .488, p[2], s[0] * .16, .006, s[2] * .94, 0xdccf9a, 'shell'); } }), g, null); return () => { q.visible = !k.gone; }; }); }

// ---------- broken machines ----------
// Every one of them has a red ring on it, and a note
const LOOKS = {
  // the departure board, on two rods. Fly into it and it remembers when the train is
  board(r, k, L) {
    const v = dim(k), c = mid(k), W = v[0], H = v[1], top = S.castWalls([c[0], k.max[1] + .1, c[2]], UP, 30)?.t ?? 2; r.movers.push((g, shape, T) => {
      const p = new THREE.Group(); p.position.set(c[0], k.max[1] + .1 + top, c[2]); g.add(p); const y = -(top + .1 + H / 2), at = [c[0], c[1], c[2] + .4];
      shape(kit(q => { q.box(0, y, 0, W, H, .2, BLACK, 'dark', { b: .03 }); for (const s of [-1, 1]) { q.rod([s * W * .38, 0, 0], [s * W * .38, y + H / 2, 0], .018, .018, IRON, 'dark', { sides: 6 }); q.box(s * W * .38, -.02, 0, .16, .04, .16, IRON, 'dark', { b: .008 }); } for (const s of [-1, 1]) q.box(0, y + s * (H / 2 - .02), 0, W + .04, .07, .24, INK.trim, 'shell', { b: .012 }); }), p, at);
      const w = W - .16, h = w / RATIO('board'), up = y + (H - h) / 2 - .06, faces = ['board', 'boardMix', 'boardSoon', 'boardNow'].map(key => { const o = [card(T, p, key, w, { at, bright: .55, y: up, z: .106 }), card(T, p, key, w, { at, bright: .55, y: up, z: -.106 })]; o[1].rotation.y = Math.PI; return o; }), notes = ['hit', 'again'].map(key => { const o = [card(T, p, key, H * .42, { at, bright: .3, y: y - H * .24, z: .112, spin: -.05 }), card(T, p, key, H * .42, { at, bright: .3, y: y - H * .24, z: -.112, spin: .05 })]; o[1].rotation.y = Math.PI; return o; }); let a = 0, va = 0, since = 9, was = 0;
      const live = (s, t, dt) => { since += dt; const now = k.on ? 2 : k.hit ? 1 : 0; if (now !== was) { was = now; since = 0; } const f = !now ? 0 : since < .9 ? 1 : now + 1; faces.forEach((o, i) => o.forEach(q => { q.visible = i === f; })); if (f === 1) faces[1].forEach(q => { q.position.y = up + (Math.floor(since * 18) & 1) * .012; }); notes.forEach((o, i) => o.forEach(q => { q.visible = now === i; })); va += (-a * 9 - va * .55) * dt; a += va * dt; p.rotation.x = a; };
      live.poke = e => { if ((e.k === 'bang' || e.k === 'clunk' || e.k === 'half') && e.box === k) va += (e.at[2] > c[2] ? 1 : -1) * Math.min(4.2, e.v * .5); }; return live;
    });
  },
  // the vending machine. Somebody's in there
  vend(r, k) {
    const v = dim(k), c = mid(k), W = v[0], H = v[1], D = v[2], base = [c[0], k.min[1], c[2]], F = frame(base, k.n), f = D / 2; r.movers.push((g, shape, T) => {
      const p = new THREE.Group(); p.position.set(...base); p.quaternion.setFromRotationMatrix(new THREE.Matrix4().extractRotation(F)); g.add(p); const at = S.add(base, S.add(S.mul(k.n, f + .4), [0, 1.2, 0])), RD = 0xb0342a, x1 = W / 2 - .36;
      shape(kit(q => { q.box(-W / 2 + .03, H / 2, 0, .06, H, D, RD, 'shell', { b: .012 }); q.box(W / 2 - .19, H / 2, 0, .38, H, D, RD, 'shell', { b: .02 }); q.box(0, H - .16, 0, W, .32, D, RD, 'shell', { b: .02 }); q.box(0, .22, 0, W, .44, D, RD, 'shell', { b: .02 }); q.box(0, H / 2, -f + .03, W, H, .06, 0x2a1a18, 'dark'); q.box(-.2, .3, f + .004, .72, .2, .02, BLACK, 'dark', { b: .01 }); for (const y of [.92, 1.3, 1.66]) q.box((-W / 2 + x1) / 2, y - .27, -.18, x1 + W / 2 - .06, .02, D * .5, 0x9aa0a2, 'dark');
        const R = rand(9), C = [0x3fa0d8, 0xffd23f, 0x55c26a, 0xe8541c, 0xc9a0ff, 0xf4f0e4]; for (const [y, h] of [[.67, .2], [1.05, .18], [1.41, .18]]) for (let i = 0; i < 6; i++) { const x = -W / 2 + .14 + i * .155; if (y > .9 && Math.abs(x + .16) < .3 && y < 1.3) continue; q.box(x, y + h / 2 - .02, -.3 + (R() - .5) * .04, .1, h, .08, C[R() * 6 | 0], 'shell', { b: .015, rz: (R() - .5) * .15 }); }
        q.box(-.2, H - .375, -.1, .9, .03, D * .6, 0xfff2d0, 'glow'); for (let i = 0; i < 12; i++) q.box(W / 2 - .26 + (i % 3) * .07, 1.42 - Math.floor(i / 3) * .075, f + .008, .05, .05, .02, 0xd8d2c0, 'shell', { b: .006 }); q.box(W / 2 - .19, 1.6, f + .006, .22, .1, .015, 0x10240f, 'dark'); q.box(W / 2 - .19, .98, f + .008, .03, .1, .02, BLACK, 'dark'); }), p, at);
      const glassy = new THREE.Mesh(new THREE.PlaneGeometry(x1 + W / 2 - .06, H - .8), windowGlass(T)); glassy.position.set((-W / 2 + x1) / 2 + .02, H / 2 + .06, f - .005); glassy.renderOrder = 4; p.add(glassy); card(T, p, 'snacks', W - .16, { at, bright: .7, y: H - .16, z: f + .004 }); const note = card(T, p, 'hit', .52, { at, bright: .25, x: W / 2 - .3, y: .62, z: f + .014, spin: -.09 }), oos = card(T, p, 'broken', .62, { at, bright: .2, x: -.32, y: 1.62, z: f + .012, spin: .06 }); let shake = 0, side = 1;
      const live = (s, t, dt) => { shake *= Math.exp(-3.4 * dt); p.rotation.z = Math.sin(t * 34) * .05 * shake; p.position.x = base[0] + Math.sin(t * 41) * .03 * shake; note.visible = !k.on; oos.rotation.z = .06 + (k.on ? .9 : 0); const him = s.bodies.find(o => o.it?.inside !== undefined && o.hid); if (him && shake < .02) p.rotation.z = Math.sin(t * 27) * .006 * Math.max(0, Math.sin(t * 1.3) - .6) * side; }; // (he's trying)
      live.poke = e => { if ((e.k === 'bang' || e.k === 'clunk') && e.box === k) shake = Math.min(1, .3 + e.v * .09); }; return live;
    });
  },
  // the fuse box. All the lights hang off it
  fuse(r, k) {
    const v = dim(k), c = mid(k), F = frame(c, k.n), ax = k.ax, W = v[2 - ax], H = v[1], D = v[ax]; r.movers.push((g, shape, T) => {
      const p = new THREE.Group(); p.applyMatrix4(F); g.add(p); const at = S.add(c, S.mul(k.n, .6)), f = D / 2; shape(kit(q => { q.box(0, 0, 0, W, H, D, 0x7f8784, 'dark', { b: .03 }); q.box(0, 0, f, W - .14, H - .14, .02, 0x6a726f, 'dark', { b: .01 }); q.box(-W * .3, H / 2 + .3, -f + .06, .07, .6, .07, IRON, 'dark'); q.box(W * .2, H / 2 + .3, -f + .06, .07, .6, .07, IRON, 'dark'); q.box(-W * .22, -.1, f + .012, .06, .34, .03, BLACK, 'dark', { b: .008 }); }), p, at);
      const lever = new THREE.Group(); lever.position.set(-W * .22, -.1, f + .02); p.add(lever); shape(kit(q => { q.rod([0, 0, 0], [0, .02, .22], .02, .02, ZINC, 'metal', { sides: 8 }); q.ball(0, .02, .24, .055, 0xd83a24, 'shell', { detail: 1 }); }), lever, at); const on = lens(shape, p, [W * .24, H * .3, f + .03], .05); card(T, p, 'volts', W * .34, { at, bright: .25, x: W * .2, y: .06, z: f + .014 }); const note = card(T, p, 'hit', W * .62, { at, bright: .5, x: .02, y: -H * .27, z: f + .03, spin: -.06 }); let a = 1, shake = 0;
      const live = (s, t, dt) => { a += ((k.on ? 0 : 1) - a) * Math.min(1, dt * 12); lever.rotation.x = -.7 + a * 1.5; on.set(k.on ? GO : RED, k.on ? 1.2 : .6 + .4 * Math.round(.5 + .5 * Math.sin(t * 4))); note.visible = !k.on; shake *= Math.exp(-5 * dt); p.position.set(c[0] + Math.sin(t * 50) * .012 * shake, c[1], c[2]); }; live.poke = e => { if ((e.k === 'bang' || e.k === 'clunk') && e.box === k) shake = 1; }; return live;
    });
  },
  plain(r, k) { LOOKS.fuse(r, k); }
};

// ---------- where you came down ----------
// Land hard, or meet a wall, and it stays there: a dent in your shape. The last eight of them
function dents(g, shape, T) {
  const all = Array.from({ length: 8 }, () => { const m = card(T, g, 'dent', 1.24, { at: [0, 0, 0], bright: 0 }); m.matrixAutoUpdate = false; m.visible = false; return m; }), M = new THREE.Matrix4(); let next = 0, state = null;
  const put = (p, n, up, w = 1) => { const k = S.takes(state, p, n); if (!k || S.len(S.sub(k.c, p)) > .75) return; const m = all[next++ % all.length], r = S.cross(up, n), c = S.add(k.c, S.mul(n, .008)); M.set(r[0], up[0], n[0], c[0], r[1], up[1], n[1], c[1], r[2], up[2], n[2], c[2], 0, 0, 0, 1); m.matrix.copy(M); m.visible = true; T.dress(m.geometry, S.add(c, S.mul(n, .2)), { n, lift: w }); };
  const live = s => { state = s; }; live.poke = e => { if (!state || (e.k !== 'land' && e.k !== 'splat')) return; const e0 = state.p.e; if (e.k === 'land' && e.v > 13) { const y = state.p.yaw; put([e0[0], e0[1] - state.p.h, e0[2]], UP, Math.abs(Math.sin(y)) > .7 ? [-Math.sign(Math.sin(y)), 0, 0] : [0, 0, -Math.sign(Math.cos(y)) || -1]); } if (e.k === 'splat' && e.v > 11) { const p = [...e0], n = [0, 0, 0]; p[1] -= .55; n[e.ax] = -e.side; p[e.ax] += e.side * S.T.radius; put(p, n, UP); } };
  return live;
}

// ---------- the heating ----------
function heat(r, L) { // it lights the place from below. One lamp every few meters is plenty
  for (const h of L.hot) { const [w, , d] = dim(h), nx = Math.max(1, Math.round(w / 7)), nz = Math.max(1, Math.round(d / 4.5)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = [h.min[0] + (i + .5) * w / nx, h.max[1] + .5, h.min[2] + (j + .5) * d / nz]; if (S.inSolid(p) || !L.air.some(a => S.inside(p, a))) continue; r.lamps.push({ p, at: [[p[0], p[1], p[2] - 1], p, [p[0], p[1], p[2] + 1]], c: [2.1, .72, .2], r: 2.1 }); } }
}
// the shaft you fall in through: ribs, a ladder nobody used, and a light at the top
function shaft(r, L) {
  const c = L.chute, [x, , z] = mid(c), y0 = Math.max(...L.air.filter(a => S.inside([x, a.max[1] - .05, z], a)).map(a => a.max[1])), y1 = c.max[1]; r.with(null, STAY, k => { for (let y = y0 + .02; y < y1; y += 2.2) for (const [a, b, e, f] of [[c.min[0], c.min[2], c.max[0], c.min[2] + .09], [c.min[0], c.max[2] - .09, c.max[0], c.max[2]], [c.min[0], c.min[2], c.min[0] + .09, c.max[2]], [c.max[0] - .09, c.min[2], c.max[0], c.max[2]]]) k.slab(a, y, b, e, y + .16, f, INK.trim, 'shell'); for (const s of [-1, 1]) k.rod([x + s * .19, y0, c.min[2] + .14], [x + s * .19, y1, c.min[2] + .14], .018, .018, 0x8a5a2c, 'metal', { sides: 6 }); for (let y = y0 + .3; y < y1; y += .42) k.rod([x - .19, y, c.min[2] + .14], [x + .19, y, c.min[2] + .14], .013, .013, 0x8a5a2c, 'metal', { sides: 5 }); });
  for (let y = y1 - 1; y > y0 + 1; y -= 6) r.bulb([c.max[0], y, z], [-1, 0, 0], { r: 1.3, size: .4 }); const n = Math.min(9, Math.floor((y1 - y0) / 4)); for (let i = 1; i <= n; i++) r.tag('down', [x, y0 + i * (y1 - y0) / (n + .6), c.max[2]], [0, 0, -1], .7, { bright: .25 });
}
