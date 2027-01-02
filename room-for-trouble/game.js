import { clearPlatform, lines as railLines, ride as takeTrain } from './transit.js';
import { markers } from './course.js';
import { board } from './clubhouse.js';
import { gates as raceGates, pin } from './stunts.js';
import { souvenir } from './clubBook.js';
import { sputter } from './sputter.js';
import { serviceDay, punch, prizes, earned } from './expressPass.js';
import { departures, stampResult } from './departures.js';
import { inspector, passenger, receipt } from './fares.js';
// Room for Trouble: drawing, touch controls and sound. The rules live in sim.js.
import * as THREE from 'three';
import * as S from './sim.js';
import { around } from './bodies.js';
import { makeSound } from './sound.js';
import { SAY } from './lines.js';
import { LEVELS, airOf } from './levels.js';
import { cutTiles } from './walls.js';
import { part, dye, grp, bit, mir, blocks, Pool } from './parts.js';
import { GUNS, LOOKS, GOOFS, PAINT as regularPaint, SKIN, Kit, MAT, light, makeGun, makeArms, makeBody } from './gear.js'; import { makeGoof, makeCoat, isGoof } from './goofs.js'; import { makeCrowd } from './crowd.js';
import { makeLocker } from './locker.js';
import { makeParade } from './parade.js';
import { makeLine, FREE } from './wholeline.js';
import { cargoModel, shelfModel, blockModel, goatModel, fakeModel, sawModel, crackModel, paneField, contraryDoor } from './props.js';
import { FAINT } from './actors.js';
import { TRACKS } from './music.js';
import { WORLD, CHORES, FEATS, GAGS, begin, keep, call, lostOnes, homeCount } from './world.js';
import { makeLand } from './land.js'; import { drawPacks, quickShadows, Loose } from './cull.js';
import { makeSky } from './sky.js';
import { makeOutside } from './outside.js';
import { kevinModel } from './folk.js';
import { stuff, station, roomLight } from './station.js';
import { STOPS } from './stops.js';
import { windowGlass } from './fixtures.js';
import { makeFilm, LOOKS as FILMS } from './film.js'; import * as air from './air.js';
import { makeDoors, DOOR, FRONT } from './doors.js'; import { makeHaze } from './haze.js';
import { openSaves, MOTION } from './saves.js';
import { GOALS, again, bankRun, card, count, goalText, starsAt, total } from './stars.js';
import { Hands } from './hands.js';
import { Coach, STEPS } from './coach.js';
import { latch } from './plunger.js';
import { routes, guidance, arrowPosition } from './routes.js';
import { makeSpeech } from './speech.js';
import { recordings, sample } from './recordings.js';
import { Announcer, SPEED as captionSpeed } from './pa.js';
import { Guide, homePortal, COLORS } from './guide.js';
const OUT = 'out'; // the room number for outside
const { T } = S, $ = id => document.getElementById(id), COLOR = DOOR;

// what the phone remembers (saves.js keeps it safe). Motion switches nobody has touched follow the phone's Reduce Motion setting
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const PAINT = regularPaint.concat(prizes.map(p=>[p.name,p.color]),[souvenir]);
const memory = openSaves(() => localStorage, {
  rooms: LEVELS.map(l => l.name),
  fresh: { sens: 1, boost: true, tapWall: false, doris: true, voice: .4, muteVoice: false, subtitles: false, vol: .6, music: .6, track: 'shuffle', left: false, floaty: true, fancy: true, flip: null, steer: null, sway: null, gear: null },
  look: { guns: GUNS.map(g => g.id), looks: LOOKS.map(l => l.id), paints: PAINT.length, skins: SKIN.length, tracks: TRACKS.map(t => t.id) }
});
const { set, saved } = memory, save = () => memory.save(), moves = k => set[k] ?? !calm.matches;
let room = saved.last, s = S.newState(room), guide = new Guide();
const hands = new Hands(s, { touch: set.tapWall }), coach = new Coach(), doris = new Announcer(); doris.on = set.doris;
const teach = again => { const n = S.LV.name; coach.left = set.left; coach.tap = set.tapWall; if (again) saved.taught = (saved.taught || []).filter(k => k !== n); coach.start(s, !S.LV.wide && !(saved.taught || []).includes(n)); }, taught = () => { if (!coach.list) return; coach.stop(); saved.taught = [...new Set([...(saved.taught || []), S.LV.name])]; save(); };

// ---------- renderer ----------
const canvas = $('game');
let R;
let gl, SPENT; try { R = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' }); drawPacks(R); quickShadows(); air.thicken(); gl = R.getContext(); SPENT = [gl.DEPTH, gl.STENCIL]; }
catch (e) { $('err').hidden = false; $('err').textContent = "This browser couldn't start 3D. Close other tabs and reload."; $('play').textContent = 'No 3D here'; throw e; }
// A phone short on memory can take the 3D away while the game is still loading. Then it loads again, twice at most
let awake = false; canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); if (awake) return; let tries = 9; try { tries = +(sessionStorage.tries || 0); sessionStorage.tries = tries + 1; } catch {} // (no storage, no counting, so no second try either)
  if (tries < 2) return setTimeout(() => location.reload(), 300); $('play').textContent = "Didn't load"; $('err').hidden = false; $('err').textContent = 'Your phone ran out of room for the 3D. Close some other apps, then open this again.';
});
R.autoClear = false; R.info.autoReset = false; R.setClearColor(0x24494a);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
const film = makeFilm(R); if (!film.check()) console.warn('no film', film.why); // (film.js: everything gets drawn into a picture first, and that one gets developed)
const scene = new THREE.Scene(), mats = []; let wove = 0; const weaving = () => { for (; wove < mats.length; wove++) air.weave(mats[wove]); }; // (before anything gets drawn, every material finds out where the lamps are)
// every material only draws inside the portal opening being filled right now
const st = m => { m.stencilWrite = true; m.stencilFunc = THREE.EqualStencilFunc; mats.push(m); return m; };
const hemi = new THREE.HemisphereLight(0xffffff, 0xcfe0d8, 2.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0cf, 1.5); sun.position.set(5, 14, 7); sun.castShadow = true;
scene.add(sun, sun.target);

// ---------- the room, with soft corner shading worked out once at load ----------
function hitWithin(o, dx, dy, dz, max, list) {
  let best = max;
  for (const b of list) {
    let t0 = 0, t1 = best, ok = true;
    for (let i = 0; i < 3; i++) {
      const d = i === 0 ? dx : i === 1 ? dy : dz;
      if (Math.abs(d) < 1e-7) { if (o[i] <= b.min[i] || o[i] >= b.max[i]) { ok = false; break; } continue; }
      let a = (b.min[i] - o[i]) / d, c = (b.max[i] - o[i]) / d; if (a > c) { const x = a; a = c; c = x; }
      if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}
const RAYS = Array.from({ length: 28 }, (_, i) => { const r = Math.sqrt((i + .5) / 28), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
const SUN = new THREE.Vector3(5, 14, 7).normalize();
function aimSun(L) { // fit the shadow picture tightly around the room, turned along its long side. The tighter it fits, the cleaner the shadow edges
  const k = sun.shadow.camera, lo = [0, 1, 2].map(i => Math.min(...L.air.map(a => a.min[i]))), hi = [0, 1, 2].map(i => Math.max(...L.air.map(a => a.max[i]))), long = hi[0] - lo[0] > hi[2] - lo[2]; k.up.set(long ? 1 : 0, 0, long ? 0 : 1);
  const X = new THREE.Vector3().crossVectors(k.up, SUN).normalize(), Y = new THREE.Vector3().crossVectors(SUN, X), box = new THREE.Box3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const a of L.air) for (let i = 0; i < 8; i++) { v.set(i & 1 ? a.max[0] + .3 : a.min[0] - .3, i & 2 ? a.max[1] + .3 : a.min[1] - .3, i & 4 ? a.max[2] + .3 : a.min[2] - .3); box.expandByPoint(w.set(v.dot(X), v.dot(Y), v.dot(SUN))); }
  const c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3()), px = [Math.min(1024, Math.ceil(z.x * 64) || 1), Math.min(2048, Math.ceil(z.y * 64) || 1)];
  sun.target.position.copy(X).multiplyScalar(c.x).addScaledVector(Y, c.y).addScaledVector(SUN, c.z); sun.position.copy(sun.target.position).addScaledVector(SUN, z.z / 2 + 2);
  k.left = -z.x / 2; k.right = z.x / 2; k.bottom = -z.y / 2; k.top = z.y / 2; k.near = 1; k.far = z.z + 3; k.updateProjectionMatrix(); sun.shadow.normalBias = .026; sun.shadow.bias = -.03 / (k.far - k.near); sun.shadow.radius = 1.8;
  if (sun.shadow.mapSize.x !== px[0] || sun.shadow.mapSize.y !== px[1]) { sun.shadow.mapSize.set(...px); sun.shadow.map?.dispose(); sun.shadow.map = null; }
}
// outside: islands, sky and everything that moves out there. Built the first time you walk out, then kept
let isles = null, sky = null, roam = null; const haze = new THREE.Fog(0x10151f, 60, 620), murk = new THREE.FogExp2(0x1a1d1a, .034), SUN_OUT = new THREE.Vector3(.46, .66, .60).normalize(), SX = new THREE.Vector3(0, 1, 0).cross(SUN_OUT).normalize(), SY = SUN_OUT.clone().cross(SX);
function mood() { // the light, and how far you can see
  const out = !!S.LV.wide, inn = !out && !!STOPS[S.LV.name]; hemi.color.setHex(out ? 0xa6b6d8 : inn ? 0xeef6e6 : 0xffffff); hemi.groundColor.setHex(out ? 0x5c5046 : inn ? 0x8a8474 : 0xcfe0d8); hemi.intensity = out ? 1.5 : inn ? 1.55 : 2.35; sun.color.setHex(out ? 0xe6ecff : inn ? 0xf2ffe6 : 0xfff0cf); sun.intensity = out ? 2.3 : inn ? 1.2 : 1.5; scene.fog = out ? haze : inn ? murk : null; air.AIR.uAirSun.value.set(SUN_OUT.x, SUN_OUT.y, SUN_OUT.z, out ? .2 : 0); air.AIR.uAirSunTint.value.set(.5, .6, 1); lens.near = out ? .04 : .01; lens.far = out ? 900 : 60; depthMax = out ? 3 : 4;
  if (out && isles) isles.wake(); if (out && !isles) { isles = makeLand(R, st, WORLD, SUN_OUT); sky = makeSky(R, st, SUN_OUT); isles.sky(sky.map); roam = makeOutside(WORLD, st, who => talkT[who] || 0); scene.add(isles.g, sky.g, roam.glow.mesh, roam.beams, roam.home); }
  if (isles) { for (const o of [isles.g, sky.g, roam.glow.mesh, roam.beams]) o.visible = out; roam.home.visible = false; }
}
// the sharp shadows cover the ground around you. It moves in whole dots, so the edges hold still while you walk
function followSun() {
  const k = sun.shadow.camera, half = 20, px = 2048, f = flat(S.forward(s)), c = PIV.set(s.p.e[0] + f[0] * 8, s.p.e[1] - 1, s.p.e[2] + f[2] * 8), d = 2 * half / px, x = Math.round(c.dot(SX) / d) * d, y = Math.round(c.dot(SY) / d) * d, z = c.dot(SUN_OUT);
  sun.target.position.copy(SX).multiplyScalar(x).addScaledVector(SY, y).addScaledVector(SUN_OUT, z); sun.position.copy(sun.target.position).addScaledVector(SUN_OUT, 120); k.up.set(0, 1, 0); k.left = k.bottom = -half; k.right = k.top = half; k.near = 1; k.far = 230; k.updateProjectionMatrix(); sun.shadow.normalBias = .05; sun.shadow.bias = -.0003; sun.shadow.radius = 1.6;
  if (sun.shadow.mapSize.x !== px || sun.shadow.mapSize.y !== px) { sun.shadow.mapSize.set(px, px); sun.shadow.map?.dispose(); sun.shadow.map = null; }
}
const fittings = dt => { doors.calm = hands.calm; if (doors.live(s, dt)) dressed?.mirror?.again(); dressed?.live(s, time.value, dt); dressed?.mirror?.tick(dt); }; // the doors, and whatever moves by itself at this stop
let world = null, dressed = null; // walls, glass, door and pad of the room you're in. dressed: it's part of the station, and station.js looks after all of that
// what the wall looks like where a door gets painted, so the slab that swings out of it matches
function skinOf(p) {
  if (dressed || S.LV.wide) return (dressed || isles).skinOf(p); const flat = Math.abs(p.n[1]) > .5, C = S.LV.look, tint = p.n[1] > .5 ? C.floor : p.n[1] < -.5 ? C.ceiling : C.wall;
  return { map: plainMap(), size: 1, grime: 0, plain: true, tint, uv: v => flat ? [v[0], v[2]] : Math.abs(p.n[0]) > .5 ? [v[2], v[1]] : [v[0], v[1]], row: () => [0, 9], light: () => [.92, .92, .92] };
}
let plain = null; function plainMap() { // the tile of a room that isn't dressed yet
  if (plain) return plain; const tile = document.createElement('canvas'); tile.width = tile.height = 256; const g = tile.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e3e7e6'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 0, 5, 256); g.fillStyle = '#f4f6f5'; g.fillRect(5, 126, 251, 3); g.fillRect(126, 5, 3, 251);
  const map = new THREE.CanvasTexture(tile); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return plain = map;
}
function buildRoom() {
  if (world) { world.traverse(o => o.geometry && o.geometry.dispose()); scene.remove(world); } world = new THREE.Group(); scene.add(world); dressed = null; mood(); if (S.LV.wide) { R.setClearColor(0x080b12); pool.lit = manPool.lit = null; air.lights(isles.lamps); film.grade(FILMS.out); furnish(); return; } const L = S.LV, C = L.look, H = STOPS[L.name], SOL = H ? [...S.SOLIDS.filter(b => !b.ghost), ...L.rugs.filter(b => !b.soft).map(b => ({ ...b, prop: true, rug: true }))] : S.SOLIDS, cell = H ? H.cell || .5 : L.fly ? 1 : .5; R.setClearColor(H ? 0x050505 : C.wall); aimSun(L);
  const parts = { shell: { p: [], n: [], c: [], u: [] }, props: { p: [], n: [], c: [], u: [] } }, col = new THREE.Color(), memo = new Map();
  const open = q => airOf(L).some(b => S.inside(q, b)) && !(H ? SOL.some(b => S.inside(q, b)) : S.inSolid(q));
  // how open it is around a corner: 28 looks in all directions, up to 2.4 m. list: what's close enough to be in the way
  const around = ({ at: q, n, ax }) => { const lo = [0, 1, 2].map(i => Math.min(q[0][i], q[2][i]) - 2.4), hi = [0, 1, 2].map(i => Math.max(q[0][i], q[2][i]) + 2.4), y = q[0][ax] + n[ax] * .015; return SOL.filter(b => (n[ax] > 0 ? b.max[ax] > y : b.min[ax] < y) && b.min[0] < hi[0] && b.max[0] > lo[0] && b.min[1] < hi[1] && b.max[1] > lo[1] && b.min[2] < hi[2] && b.max[2] > lo[2]); };
  const shade = (v, n, t1, t2, mid, list) => {
    const key = v.map(x => Math.round(x * 50)).join() + n + (v[0] < mid[0]) + (v[1] < mid[1]) + (v[2] < mid[2]); let a = memo.get(key); if (a !== undefined) return a;
    const o = v.map((x, i) => x + (mid[i] - x) * .06 + n[i] * .015); let sum = 0;
    for (const [x, y, z] of RAYS) sum += Math.min(1, hitWithin(o, t1[0] * x + t2[0] * y + n[0] * z, t1[1] * x + t2[1] * y + n[1] * z, t1[2] * x + t2[2] * y + n[2] * z, 2.4, list) / 2.4);
    a = .5 + .5 * Math.pow(sum / RAYS.length, .8); memo.set(key, a); return a;
  };
  const tiles = cutTiles(SOL, open, cell, [L.hall, ...L.hot, ...(L.paint || [])]);
  for (const t of tiles) { // k: how much light gets to each corner. order: which way to split the square, so the shading runs smooth
    const { n, i, j, mid, at: q } = t, t1 = [0, 0, 0], t2 = [0, 0, 0]; t1[i] = 1; t2[j] = 1; const list = around(t), k = t.k = list.length ? q.map(v => shade(v, n, t1, t2, mid, list)) : [1, 1, 1, 1]; // (in the middle of a big wall there's nothing around)
    t.order = (k[0] + k[2] > k[1] + k[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]); if (t.sg < 0) t.order.reverse(); t.lit = S.inside(t.probe, L.hall, .01);
  }
  if (H) { L.next = LEVELS[room + 1]?.name; dressed = station(L, H, tiles, open, { ...stuff(st, R), n: room, s, talk: who => talkT[who] || 0, calm: () => hands.calm, rumble: () => snd.rumble, glow: glowFrom }); LIT.clear(); pool.lit = manPool.lit = spotLight; world.add(dressed.g); air.lights(dressed.lamps); film.grade(FILMS.lines[Math.floor(room / 5)] || FILMS.lines[0]); furnish(); return; }
  for (const { b, ax, n, probe, at: q, k, order, lit } of tiles) {
    const part = b.prop ? parts.props : parts.shell, hot = n[1] > .5 && L.hot.some(h => S.inside(probe, h, .02)), pale = !b.prop && L.paint?.some(h => S.inside(probe, h)), tone = lit ? 0xffe9a8 : hot ? (b.prop ? 0xc93a1c : 0xff6a30) : pale ? 0xffffff : L.fly && b.prop && n[1] > .5 && b.max[0] - b.min[0] > 2 && b.max[2] - b.min[2] > 2 ? C.floor : b.prop ? (n[1] > .5 ? 0xfff4dc : 0xf6e3bd) : n[1] > .5 ? C.floor : n[1] < -.5 ? C.ceiling : C.wall;
    for (const o of order) {
      const v = q[o]; col.setHex(tone).multiplyScalar(lit ? .75 + .45 * k[o] : hot ? .7 + .45 * k[o] : pale ? .35 + .8 * k[o] : k[o]); if (ax === 0 && !b.prop && !lit) col.multiplyScalar(.93);
      part.p.push(...v); part.n.push(...n); part.c.push(col.r, col.g, col.b);
      part.u.push(...(ax === 1 ? [v[0], v[2]] : ax === 0 ? [v[2], v[1]] : [v[0], v[1]]));
    }
  }
  buildRoom.mat ||= st(new THREE.MeshLambertMaterial({ map: plainMap(), vertexColors: true }));
  for (const [name, p] of Object.entries(parts)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(p.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(p.c, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.u, 2));
    const m = new THREE.Mesh(geo, buildRoom.mat); m.receiveShadow = true; m.castShadow = name === 'props'; world.add(m);
  }
  furnish();
}

// What can move is lit by the place it's in: the room's own light comes from all around it (roomLight in station.js), and how much there is of it depends on where it stands
const shinesOn = { value: .42 }, lacquer = (o, gloss = 1) => { const m = st(new THREE.MeshStandardMaterial({ roughness: .58, metalness: 0, envMapIntensity: gloss, ...o })); m.customProgramCacheKey = () => 'lacquer'; m.onBeforeCompile = sh => { sh.uniforms.uSky = shinesOn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSky;').replace('#include <lights_fragment_maps>', 'irradiance*=uSky;\n#include <lights_fragment_maps>'); }; return m; };
let roomEnv = null, outEnv = null; function glowFrom(env) { if (roomEnv !== env) { if (roomEnv && roomEnv !== outEnv && roomEnv !== shine) roomEnv.userData.toss?.(); roomEnv = env; } for (const m of mats) if (m.isMeshStandardMaterial) m.envMap = env; if (!dressing) gunGlow(env); }
const gunGlow = env => { for (const m of Object.values(MAT)) if (m.isMeshStandardMaterial) { m.envMap = env; m.userData.was ??= m.envMapIntensity; m.envMapIntensity = m.userData.was * (env === shine ? 1 : 1.7); } }; // (a can in your hand always gets a bit more than its share)
const LIT = new Map(), LC = [0, 0, 0, 0]; function spotLight(x, y, z) { const k = ((Math.round(x * 2) + 2048) * 4096 + Math.round(z * 2) + 2048) * 512 + Math.round(y * 2) + 128; let c = LIT.get(k); if (!c) { dressed.light([x, y + .15, z], UPWARD, LC); const a = [LC[0] + LC[3] * .7, LC[1] + LC[3] * .8, LC[2] + LC[3] * .65]; dressed.light([x, y + .15, z], DOWNWARD, LC); c = a.map((v, i) => Math.min(1.45, .34 + .62 * (v * .7 + LC[i] * .6))); LIT.set(k, c); } return c; }
const UPWARD = [0, 1, 0], DOWNWARD = [0, -1, 0];
const paint = () => lacquer({ vertexColors: true });

const O = 0xf58a35, DK = 0x2b2320;
// every loose box in the room goes into one pool and is drawn in one go
const pool = new Pool(lacquer({}), 2600); scene.add(pool.mesh);
const course = markers();
const fillBoxes = () => pool.fill(world, s.out && course(s,hands.calm), S.LV.wide && roam.g, S.LV.wide && crowd?.g, ...models.flatMap(m => [m.a.g, m.b.g]), ...shelves.map(q => q.g), ...tubes.map(f => f.m.g));
// models are drawn facing +z, but everything in the physics faces -z
function catModel() {
  const g = new THREE.Group(), all = grp(g, 0, -.31, 0), G = 0x7a8492, D = 0x58616e, WT = 0xfffaf0; all.rotation.y = Math.PI; const sit = grp(all), up = grp(all); sit.scale.setScalar(.6);
  const head = to => { const h = grp(to); bit(h, [[0, 0, 0, .46, .36, .36, G], [0, -.08, .17, .24, .16, .08, WT], [0, -.02, .215, .06, .04, .02, 0xf09aa0], ...mir([[.15, .22, -.02, .13, .1, .1, G], [.17, .3, -.02, .08, .07, .08, G], [.15, .22, .035, .07, .07, .02, 0xf0b0b4], [.29, -.06, .16, .16, .012, .012, WT], [.29, -.1, .16, .15, .012, .012, WT], [.115, .05, .186, .13, .1, .02, 0xc6ec5e], [.115, .05, .2, .035, .1, .01, DK], [.115, .098, .195, .15, .045, .03, G]]), [0, .185, .05, .06, .02, .2, D]]); return h; }, tail = (to, x, y, z) => { const t = [grp(to, x, y, z)]; for (let i = 0; i < 4; i++) { bit(t[i], [[0, .1, 0, .1, .22, .1, i === 3 ? WT : i % 2 ? D : G]]); if (i < 3) t.push(grp(t[i], 0, .2, 0)); } return t; };
  bit(sit, [[0, .3, 0, .38, .56, .4, G], [0, .3, .17, .24, .46, .1, WT], [0, .14, -.02, .46, .26, .46, G], [0, .5, -.01, .4, .05, .42, D], [0, .34, -.01, .4, .05, .42, D], ...mir([[.12, .04, .24, .12, .08, .18, WT]])]); const h1 = head(sit), t1 = tail(sit, -.12, .08, -.22), arm = bit(sit, [[0, -.02, .15, .12, .12, .4, G], [0, -.02, .38, .13, .13, .12, WT]], .16, .3, .1); h1.position.set(0, .74, .06);
  const body = grp(up); bit(body, [[0, .32, 0, .22, .22, .46, G], [0, .33, -.08, .23, .225, .05, D], [0, .33, .06, .23, .225, .05, D], [0, .23, .02, .15, .05, .36, WT]]); const h2 = head(body), t2 = tail(body, 0, .38, -.22), legs = [[-.07, .17], [.07, .17], [-.07, -.17], [.07, -.17]].map(([x, z]) => bit(up, [[0, -.1, 0, .07, .22, .07, G], [0, -.2, .01, .075, .05, .09, WT]], x, .225, z)); h2.position.set(0, .5, .27); h2.scale.setScalar(.6); t2[0].scale.setScalar(.6);
  return { g, b: all, live(a, bd) {
    const t = time.value, sp = Math.hypot(bd.v[0], bd.v[2]), walk = sp > .5 && a.mode !== 'box' && a.mode !== 'push'; sit.visible = !walk; up.visible = walk; const f = (this.f = (this.f || 0) + sp * .016 * 9); legs.forEach((l, i) => { l.rotation.x = Math.sin(f + (i % 3 ? Math.PI : 0)) * .7; }); body.position.y = Math.abs(Math.sin(f)) * .015;
    for (const q of [t1, t2]) q.forEach((o, i) => { o.rotation.z = Math.sin(t * 2.6 - i * .7) * .28 + .1; o.rotation.x = -.14; }); const near = a.mode === 'push' ? [2, 1.25, .35].reduce((m, w) => Math.max(m, 1 - Math.min(1, Math.abs(a.t - w) / .3)), 0) : 0; arm.rotation.set(-.15 * near, -near * .15, 0); arm.scale.z = .35 + near * 1.25; h1.rotation.set(a.mode === 'push' ? .1 : 0, a.mode === 'push' && Math.sin(a.t * 3.2) > 0 ? 1.1 : 0, Math.sin(t * .9) * .05); // between shoves she looks right at you
  } };
}
function cartonModel() { const g = new THREE.Group(), K = 0xc99a5b, E = 0xb3854a, F = 0xdab07a, h = .54, w = .7, list = [[0, -h / 2 + .02, 0, w, .04, w, E], ...mir([[w / 2 - .02, 0, 0, .04, h, w, K], [w / 2 + .1, h / 2 + .015, 0, .24, .03, w - .06, F]]), [0, 0, w / 2 - .02, w, h, .04, K], [0, 0, -w / 2 + .02, w, h, .04, K], [0, h / 2 + .015, w / 2 + .1, w - .06, .03, .24, F], [0, h / 2 + .015, -w / 2 - .1, w - .06, .03, .24, F]]; for (const z of [w / 2 + .004, -w / 2 - .004]) list.push([0, -.04, z, .05, .22, .01, 0x7a5a30], [0, .06, z, .23, .04, .01, 0x7a5a30], [0, .1, z, .15, .04, .01, 0x7a5a30], [0, .14, z, .07, .04, .01, 0x7a5a30], [0, -.19, z, .26, .03, .01, 0x7a5a30]); g.add(part(list)); return { g }; }
function tinyModel() { // the bouncer
  const g = new THREE.Group(), p = grp(g, 0, -.86, 0), NV = 0x2b3c5e, OR = 0xffa02e, WT = 0xfffaf0; p.rotation.y = Math.PI; p.scale.set(.86, .88, .86); const b = grp(p);
  bit(b, [[0, .82, 0, 1.06, 1.24, .8, NV], [0, 1.0, 0, .94, 1.04, .86, NV], [0, .76, .4, .78, 1.02, .1, WT], [0, .7, .45, .62, .72, .06, WT], ...mir([[.11, 1.3, .44, .15, .13, .07, 0xe0344f]]), [0, 1.3, .455, .07, .08, .08, 0xb3203a]]);
  const h = grp(b, 0, 1.66, .02); bit(h, [[0, 0, 0, .7, .5, .62, NV], [0, .24, 0, .58, .06, .52, NV], ...mir([[.15, -.06, .3, .22, .22, .05, WT]]), [0, -.07, .4, .24, .06, .24, OR], [.36, -.05, .02, .04, .1, .1, 0x3d444c], [.36, -.16, .05, .025, .16, .025, 0x3d444c]]);
  const jaw = bit(h, [[0, 0, 0, .2, .05, .2, 0xe2861c]], 0, -.13, .38), specs = bit(h, [[0, .05, .325, .64, .06, .06, 0x15181d], ...mir([[.16, .02, .33, .24, .15, .06, 0x15181d], [.33, .05, .12, .03, .05, .4, 0x15181d]])]), eyes = bit(h, mir([[.15, .0, .325, .1, .13, .02, WT], [.15, -.01, .338, .045, .06, .01, DK]]));
  const wing = [-1, 1].map(k => bit(b, [[k * .05, -.32, 0, .12, .72, .4, 0x22304c]], k * .55, 1.28, 0)), feet = [-1, 1].map(k => bit(p, [[0, -.06, .1, .34, .12, .5, OR]], k * .26, .12, .12));
  return { g, b: p, live(a, bd) {
    const t = time.value, sp = Math.hypot(bd.v[0], bd.v[2]), out = a.mode === 'down', f = (this.f = (this.f || 0) + sp * .016 * 5), talk = (talkT.tiny || 0) > 0, go = Math.min(1, sp / 1.2), k = a.mode === 'bump' ? Math.sin(Math.PI * Math.min(1, (.42 - a.t) / .42)) : 0, panic = out ? Math.min(1, .25 + sp * .3) : 0;
    b.position.z = k * .42; b.rotation.set(-k * .3, 0, out ? 0 : Math.sin(f) * .13 * go); b.scale.set(1 + k * .07, 1 - k * .05, 1 + k * .06);
    h.rotation.set(out ? -.5 : 0, out ? Math.sin(t * 9) * .4 * panic : talk ? Math.sin(t * 9) * .45 : Math.sin(t * .6) * .25, 0); jaw.position.y = -.13 - (talk || out ? Math.abs(Math.sin(t * 19)) * .07 : 0);
    specs.position.set(0, out ? .24 : 0, out ? -.03 : 0); eyes.visible = out; // the glasses come off when his dignity does
    wing.forEach((w, i) => { const q = i ? 1 : -1; w.rotation.set(out ? Math.sin(t * 21 + i) * .5 * panic : 0, 0, q * (out ? 1.2 + Math.sin(t * 25 + i * 2) * .5 * panic : .12 + k * .9 + go * .3)); }); feet.forEach((l, i) => { l.rotation.x = out ? Math.sin(t * 23 + i * Math.PI) * .7 * panic : -Math.max(0, Math.sin(f + i * Math.PI)) * .5 * go; });
  } };
}
function flopModel() { // the tube man
  const p = new THREE.Group(), A = 0xff7a2f, B = 0xffa04d, WT = 0xfffaf0; bit(p, [[0, .15, 0, .84, .3, .84, 0x444b52], [0, .31, 0, .66, .04, .66, 0x262b30], ...mir([[.43, .15, 0, .03, .18, .5, 0x8b959c]]), [0, .15, .43, .5, .18, .03, 0x8b959c], [0, .15, -.43, .5, .18, .03, 0x8b959c], [.28, .16, .45, .08, .08, .02, 0x9be36a]]);
  const spine = [], seg = []; let at = grp(p, 0, .32, 0); for (let i = 0; i < 6; i++) { seg.push(bit(at, [[0, .15, 0, .44 - i * .012, .31, .4 - i * .01, i % 2 ? B : A]])); spine.push(at); at = grp(at, 0, .29, 0); }
  const h = at, big = grp(h); bit(big, [[0, .24, 0, .5, .5, .46, A], ...mir([[.12, .32, .235, .12, .15, .02, WT], [.11, .31, .25, .06, .08, .01, DK]]), [0, .165, .245, .22, .04, .01, WT]]); const mouth = bit(big, [[0, 0, 0, .28, .14, .02, 0x7d2c10]], 0, .12, .235);
  const hair = [-.18, -.06, .06, .18].map((x, i) => bit(big, [[0, .12, 0, .06, .26, .06, i % 2 ? 0xffd84a : 0xffe88a]], x, .48, 0)), arm = [-1, 1].map(k => { const a = []; let q = grp(spine[4], k * .2, .16, 0); for (let i = 0; i < 4; i++) { bit(q, [[k * .13, 0, 0, .28, .17 - i * .015, .17 - i * .015, i % 2 ? A : B]]); a.push(q); q = grp(q, k * .25, 0, 0); } for (const y of [-.05, 0, .05]) bit(q, [[k * .08, y * 1.3, 0, .16, .03, .05, B]]); return a; });
  return { g: p, live(a, dt) {
    const t = time.value, wind = a.mode === 'wind' ? Math.min(1, 1 - a.t / .34) : 0, hh = .4 - a.hit, sw = a.hit > 0 ? (hh < .05 ? hh / .05 : Math.pow(1 - (hh - .05) / .35, 2)) : 0, d = a.mode === 'wind' || a.hit > 0 ? a.dir : S.sub(s.p.e, a.at), yaw = Math.atan2(d[0], d[2]); let q = yaw - (this.yaw ?? yaw); q -= Math.round(q / 6.2832) * 6.2832; this.yaw = (this.yaw ?? yaw) + q * Math.min(1, dt * (a.mode === 'wind' ? 22 : 5)); p.rotation.y = this.yaw;
    const lazy = 1 - Math.max(wind, sw) * .8, fat = 1 + wind * .3 - sw * .12; seg.forEach(m => m.scale.set(fat, 1, fat)); big.scale.setScalar(1 + wind * .28);
    spine.forEach((o, i) => { o.rotation.z = (Math.sin(t * 6.8 - i * .75) * .2 + (Math.sin(t * .9 + 1) > .86 && i < 3 ? .32 : 0)) * lazy; o.rotation.x = Math.cos(t * 5.1 - i * .6) * .08 * lazy - wind * .13 + sw * .17; o.rotation.y = wind * .16 - sw * .24; }); // every so often he half deflates
    h.rotation.z = Math.sin(t * 9) * .22 * lazy; hair.forEach((o, i) => { o.rotation.z = Math.sin(t * 24 + i * 1.3) * .5; }); mouth.scale.y = (talkT.flop || 0) > 0 ? 1 + Math.abs(Math.sin(t * 20)) * 1.1 : 1 + wind;
    arm.forEach((r, j) => r.forEach((o, i) => { const k = j ? 1 : -1, calm = j ? lazy : 1; o.rotation.z = k * (Math.sin(t * 10.5 - i * .85 + j * 2) * .42 + .25) * calm; o.rotation.y = Math.cos(t * 8.3 - i * .7 + j) * .35 * calm + (j ? wind * .5 - sw * .42 : 0); }));
  } };
}
const makeModel = b => b.it?.cargo ? cargoModel(b.it) : ({ block: blockModel, carton: cartonModel, goat: () => goatModel(time, () => (talkT.goat || 0) > 0), cat: catModel, tiny: tinyModel, fake: () => fakeModel(time, () => (talkT.fake || 0) > 0), kevin: () => kevinModel(time, () => talkT.kevin || 0) })[b.name]();
let models = [], tubes = []; // one for each loose box, plus a twin for whatever is half way through a portal
let crowd = null; const folks = () => { crowd = makeCrowd(st, shine, time); scene.add(crowd.g); return crowd; }; // the goofs who live outside
let shelves = [];
// One for everything that hangs on a wall. A door painted right there takes it down for as long as it's open.
function shelve() {
  for (const q of shelves) scene.remove(q.g);
  shelves = (s.renderBodies || s.bodies).flatMap(b => {
    const n = b.hook || (b.it?.cargo && b.it.mount ? b.it.mount === 'east' ? [1, 0, 0] : [0, 0, 1] : null);
    if (!n || n[1]) return [];
    const g = shelfModel(), c = [...b.c], side = b.hook ? 1 : S.castWalls(c, n, .5) ? -1 : 1, m = S.mul(n, side);
    g.position.set(...c); g.rotation.y = Math.atan2(m[0], m[2]); scene.add(g);
    return [{ g, c, n: m }];
  });
}
const shelfUp = q => !s.portals.some(p => p && S.dot(p.n, q.n) > .99 && Math.abs(S.dot(S.sub(q.c, p.c), p.n) - .31) < .1 && S.inRect(p, q.c, .35));
function stock() { shelve(); for (const m of models) scene.remove(m.a.g, m.b.g); models = (s.renderBodies || s.bodies).map(b => { const m = b.it?.who ? (crowd || folks()).model() : { a: makeModel(b), b: makeModel(b) }; m.b.g.visible = false; scene.add(m.a.g, m.b.g); return m; }); for (const f of tubes) scene.remove(f.m.g); tubes = s.actors.filter(a => a.kind === 'flop').map(a => { const m = flopModel(); m.g.position.set(...a.at); scene.add(m.g); return { a, m }; }); }
const talkT = {}; // who is talking, and for how long

// shots in flight: a fat blob of paint, with drops trailing behind it
const shotMat = st(new THREE.MeshBasicMaterial()), shotMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .17, .17), shotMat, 12); shotMesh.frustumCulled = false; shotMesh.count = 0; shotMesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(shotMesh);
const blobMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13, 1).scale(.8, .8, 1.9), shotMat, 2); blobMesh.frustumCulled = false; blobMesh.count = 0; blobMesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(blobMesh);
const trail = makeHaze(st); scene.add(trail.mesh); // and what hangs in the air behind it

// you, as seen through a portal
const manMat = lacquer({}), manPool = new Pool(manMat, 220), man = new THREE.Group(); let you = null; scene.add(man, manPool.mesh);

// door, pads, glass and jelly for the room you're in. The door shows one lamp for each pad it is waiting on
const glassMat = st(new THREE.MeshLambertMaterial({ color: 0xdff6ff, transparent: true, opacity: .2, depthWrite: false })), jellyMat = st(new THREE.MeshLambertMaterial({ color: 0x63d98b, transparent: true, opacity: .78 }));
let door = null, doorB = null, caps = [], lamps = [], tells = [], jellies = [], rides = [], panes = [];
const FACES = { block: [[0, 0, 0, .74, .74, .04, O], [-.13, .07, .025, .09, .14, .02, DK], [.13, .07, .025, .09, .14, .02, DK], [0, -.1, .025, .13, .045, .02, DK]], heavy: [[0, -.12, 0, .74, .42, .05, DK], [0, .13, 0, .56, .12, .05, DK], ...mir([[.13, .26, 0, .07, .16, .05, DK]]), [0, .33, 0, .33, .07, .05, DK]] };
function furnish() {
  if (dressed || S.LV.wide) { // fixtures.js made nearly everything already. Thick glass and seesaws are the same ones as anywhere
    door = doorB = null; caps = []; lamps = []; tells = []; jellies = []; rides = S.LV.rides.map(q => { const m = sawModel(q); world.add(m.g); return m; }); if (S.LV.wide) { const f = paneField(S.LV.crack, S.LV.solid.filter(b => b.m === 'glass'), st); world.add(f.g); panes = [f]; return; } const glass = windowGlass({ ...stuff(st, R) }); panes = S.LV.crack0.filter(k => !k.kind).map(k => { const m = crackModel(k, st, glass, Math.sign(S.LV.start[k.ax] - k.min[k.ax]) || 1); world.add(m.g); if (m.top) world.add(m.top); return m; }); return;
  }
  const L = S.LV, put = (m, sh = true) => { m.castShadow = m.receiveShadow = sh; world.add(m); return m; }, P = L.pads; door = doorB = null; caps = []; lamps = []; tells = (L.tell || []).map(q => { const g = put(part([[0, 0, .02, 1, 1, .04, 0x2f3640]])), lamp = part([[0, 0, .04, .9, .9, .03, 0x9a3b2a]]), face = part(FACES.block, 0, 0, .06); g.position.set(...[0, 1, 2].map(i => q.n[i] ? (q.n[i] > 0 ? q.min[i] : q.max[i]) : (q.min[i] + q.max[i]) / 2)); g.quaternion.setFromUnitVectors(V3([0, 0, 1]), V3(q.n)); face.scale.setScalar(.8); g.add(lamp, face); return { lamp, q }; }); jellies = []; rides = L.rides.map(q => { const m = sawModel(q); world.add(m.g); return m; }); panes = L.wide ? [(() => { const f = paneField(L.crack, L.solid.filter(b => b.m === 'glass'), st); world.add(f.g); return f; })()] : L.crack.map(k => { const m = crackModel(k, st, glassMat, Math.sign(L.start[k.ax] - k.min[k.ax]) || 1); world.add(m.g); if (m.top) world.add(m.top); return m; }); if (L.door2) doorB = put(contraryDoor(L.door2));
  if (L.door) {
    const D = L.door, w = D.max[0] - D.min[0], h = D.max[1] - D.min[1]; door = put(part([[0, h / 2, 0, w, h, .22, 0xe8735a], [0, h / 2, .115, w - .3, h - .3, .03, 0xf28d74]]));
    P.forEach((q, i) => { const one = P.length < 2, z = one ? 1.05 : .62, x = one ? 0 : (i - (P.length - 1) / 2) * .8; lamps.push(part([[x, 1.45, .14, z, z, .03, 0x9a3b2a]])); door.add(lamps[i]); if (one) door.add(part(q.need > 1 ? FACES.heavy : FACES.block, 0, 1.45, .165)); });
  }
  P.forEach((q, i) => {
    const w = q.max[0] - q.min[0], d = q.max[2] - q.min[2], x = (q.min[0] + q.max[0]) / 2, z = (q.min[2] + q.max[2]) / 2, y = q.min[1], big = q.need > 1; put(part([[x, y + .035, z, w, .07, d, big ? 0x3a3f48 : 0xc4533d]]));
    const cap = put(part([[0, 0, 0, w - .28, .1, d - .28, 0xf28d74]], x, y + .11, z)); cap.userData = { y, i }; caps.push(cap); if (big) { const f = part(FACES.heavy); f.rotation.x = -Math.PI / 2; f.position.y = .06; f.scale.setScalar(1.5); cap.add(f); }
  });
  for (const q of L.jelly || []) {
    const v = [0, 1, 2].map(i => q.max[i] - q.min[i]), g = new THREE.Group(); g.position.set((q.min[0] + q.max[0]) / 2, q.min[1], (q.min[2] + q.max[2]) / 2); world.add(g); const m = new THREE.Mesh(new THREE.BoxGeometry(...v, 8, 2, 8).translate(0, v[1] / 2, 0), jellyMat); m.receiveShadow = true; m.renderOrder = 2; g.add(m);
    const bub = []; for (let i = 0; i < 22; i++) { const z = .05 + (i * .37 % 1) * .09; bub.push([(i * .618 % 1 - .5) * (v[0] - .3), .08 + (i * .414 % 1) * (v[1] - .16), (i * .732 % 1 - .5) * (v[2] - .3), z, z, z, i % 3 ? 0x3fae6d : 0xc9ffd9]); } g.add(part(bub)); jellies.push({ g, geo: m.geometry, rest: Float32Array.from(m.geometry.attributes.position.array), box: q, v, a: 0, t: 9, x: 0, z: 0, flat: true });
  }
  for (const b of L.bars || []) { const c = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), v = [0, 1, 2].map(i => b.max[i] - b.min[i]), o = v[0] > v[2] ? 0 : 2, n = Math.round(v[o] / .48), list = []; for (let i = 0; i <= n; i++) { const p = [...c]; p[o] = b.min[o] + .04 + (v[o] - .08) * i / n; list.push([...p, .08, v[1], .08, 0x4b5563]); } for (const y of [.04, v[1] / 2]) list.push([c[0], b.min[1] + y, c[2], o ? .07 : v[0], .07, o ? v[2] : .07, 0x3f4854]); put(part(list)); } // (one flat wall to a block, a row of bars to look at)
  for (const g of L.glass || []) { const v = [0, 1, 2].map(i => g.max[i] - g.min[i]), c = [0, 1, 2].map(i => (g.max[i] + g.min[i]) / 2), m = put(new THREE.Mesh(new THREE.BoxGeometry(...v), glassMat), false); m.position.set(...c); m.renderOrder = 3; const e = .09, ax = v[0] < v[2] ? 0 : 2, o = 2 - ax; for (const [dy, dl, hy, hl] of [[v[1] / 2, 0, e, v[o]], [-v[1] / 2, 0, e, v[o]], [0, v[o] / 2 - e / 2, v[1], e], [0, -v[o] / 2 + e / 2, v[1], e]]) { const s3 = [0, 0, 0], p3 = [...c]; s3[ax] = v[ax] + .03; s3[o] = hl; s3[1] = hy; p3[1] += dy; p3[o] += dl; put(part([[0, 0, 0, ...s3, 0xf2fbff]], ...p3)); } }
  for (const r of L.rugs) if (r.soft) { const w = r.max[0] - r.min[0], d = r.max[2] - r.min[2], x = (r.min[0] + r.max[0]) / 2, z = (r.min[2] + r.max[2]) / 2, y = r.min[1]; put(part([[x, y + .03, z, w, .06, d, 0xc23b52], [x, y + .04, z, w - .24, .06, d - .24, 0xe35a70], ...(L.tee ? [[-.12, .3], [.1, .3], [.1, .74], [.19, .54], [.28, .34], [.37, .14]].map(([a, b], i) => i < 1 ? [x - .1, y + .05, z, .5, .06, b * .6, 0xfff3dc] : [x + a + .08, y + .05, z, .1, .06, b, 0xfff3dc]) : [[x, y + .05, z, .34, .06, .34, 0xfff3dc]])])); } else { const w = r.max[0] - r.min[0], d = r.max[2] - r.min[2], x = (r.min[0] + r.max[0]) / 2, z = (r.min[2] + r.max[2]) / 2, y = r.min[1]; put(part([[x, y + .03, z, w - .3, .06, d - .1, 0xc23b52], ...(w > d ? [-1, 1].map(k => [x, y + .04, z + k * (d / 2 - .4), w - .5, .08, .14, 0xf2c14e]) : [-1, 1].map(k => [x + k * (w / 2 - .5), y + .04, z, .14, .08, d - .3, 0xf2c14e]))])); }
}
// jelly: the spot you hit sinks, a ring runs out from it, and the whole slab jiggles
function moveJelly(dt) {
  for (const j of jellies) {
    j.t += dt; const amp = j.a * Math.exp(-j.t * 2.6); if (amp < .004) { if (j.flat) continue; j.flat = true; } else j.flat = false; const p = j.geo.attributes.position, w = Math.sin(j.t * 15) * amp;
    for (let i = 0; i < p.count; i++) { const x = j.rest[i * 3], y = j.rest[i * 3 + 1], z = j.rest[i * 3 + 2], up = y / j.v[1], d = Math.hypot(x - j.x, z - j.z), ring = Math.cos(d * 3.4 - j.t * 13) * amp * Math.exp(-d * .5) * Math.min(1, j.t * 9 + .3); p.setXYZ(i, x * (1 + w * .14 * (1 - Math.abs(up - .5))), y - ring * up * .34, z * (1 + w * .14 * (1 - Math.abs(up - .5)))); }
    p.needsUpdate = true; if (amp >= .004) j.geo.computeVertexNormals();
  }
}
function poke(e, at) { const j = jellies.find(j => Math.abs(j.box.min[0] - e.box.min[0]) < .01 && Math.abs(j.box.min[2] - e.box.min[2]) < .01); if (j) { j.a = Math.min(1, .25 + e.v / 16); j.t = 0; j.x = at[0] - j.g.position.x; j.z = at[2] - j.g.position.z; } }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = (a) => new THREE.Vector3(...a), ONE = new THREE.Vector3(1, 1, 1);

// ---------- the launcher in your hands ----------
const handScene = new THREE.Scene(), handCam = new THREE.PerspectiveCamera(50, 1, .02, 5), gun = new THREE.Group(), spinner = grp(gun, 0, -.034, -.012); let held = null, arms = null, seat = [0, 0, 1]; // seat: a long tool sits lower, more to the side and smaller, so it doesn't cover what you aim at. A phone held sideways has room for a bigger one (moveGun). held: the gun you picked. spinner: it can twirl around the trigger
const handSky = new THREE.HemisphereLight(0xffffff, 0x9aa9a4, .35), handKey = new THREE.DirectionalLight(0xfff0cf, 1.15); handKey.position.set(-1.5, 3, 2); handScene.add(handSky, handKey, gun);
let shine = null; try { shine = light(R); } catch (e) { console.warn('no reflections', e); }
// The title screen is a scene of its own, next to the menu. It gets drawn before the heavy work starts, so there's something to look at while the rest loads
let parade = null; try { parade = makeParade(R, shine, { film, still: matchMedia('(prefers-reduced-motion:reduce)').matches }); } catch (e) { console.warn('no title', e); document.body.classList.add('flat'); }
if (gl.isContextLost()) throw Error('3D is gone'); // (no use building a station without it. The page loads again by itself)
const curtain = () => { const q = $('stage').getBoundingClientRect(); if (q.width) parade?.size(innerWidth, innerHeight, q); };
const POKED = { hugs: 'hug', crumbs: 'coo', plunk: 'plop', spooks: 'boo', gil: 'honk', lefty: 'twang', nub: 'grunt', moe: 'pickup', pail: 'bell', pete: 'pair', floatie: 'float', goat: 'bleat', letter: 'grab' };
$('whistle').onclick = e => { wake(); const box = $('stage').getBoundingClientRect(), who = parade?.poke(e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height * .7); if (!who) return; snd.play(POKED[who] || 'hop'); if (who === 'goat') snd.play('faint'); if (APP.haptic) APP.haptic(who === 'goat' ? 'medium' : 'light'); };
if (parade && !window.__roomTest) { R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(innerWidth, innerHeight, false); curtain(); parade.tick(0); parade.draw(); await new Promise(go => requestAnimationFrame(() => setTimeout(go))); }
const junk = o => o && o.traverse(q => { q.geometry?.dispose(); });
// what's picked, with the colors looked up. Every gun and outfit remembers its own color
const gunInk = () => set.gear.paint[set.gear.gun] ?? GUNS.find(g => g.id === set.gear.gun).own, worn = () => LOOKS.find(l => l.id === set.gear.look), suitInk = () => set.gear.suit[set.gear.look] ?? worn().own ?? -1; // (-1: a goof in his own color)
const outfit = () => ({ gun: set.gear.gun, look: set.gear.look, paint: PAINT[gunInk()][1], suit: PAINT[suitInk()]?.[1] ?? worn().hex, skin: SKIN[set.gear.skin] });
// put it on
let myCoat = null; const coatOf = () => makeCoat(st, roomEnv || shine);
function wear() {
  const G = set.gear, { paint, suit, skin } = outfit();
  junk(held?.g); junk(arms); held?.g.removeFromParent(); arms?.removeFromParent(); held = makeGun(G.gun, paint); held.g.position.set(0, .034, .012); spinner.add(held.g); arms = makeArms(held.hold, G.look, suit, skin); gun.add(arms); seat = GUNS.find(g => g.id === G.gun).seat || [0, 0, 1];
  you?.g.removeFromParent(); you?.junk?.(); you = isGoof(G.look) ? makeGoof(G.look, suit, { gun: G.gun, paint, far: true, coat: myCoat ||= coatOf() }) : makeBody(G.look, suit, skin, G.gun, paint); man.add(you.g); s.plunger = G.gun === 'plunger'; s.rope = null; s.ray = G.gun === 'zapper'; s.look = G.look;
}
const gunGag = sputter();
const feel = { kick: [0, 0], back: 0, up: 0, down: 0, tx: 0, ty: 0, aim: 0, sx: 0, sy: 0, spin: 0, spinV: 0, idle: 0, twirl: 0, jam: 0, dip: 0 };
function moveGun(dt) {
  const f = feel, ease = r => 1 - Math.exp(-r * dt); f.kick = f.kick.map(k => k * Math.exp(-13 * dt)); f.back *= Math.exp(-11 * dt); f.up *= Math.exp(-9 * dt); f.dip *= Math.exp(-7 * dt); f.jam = Math.max(0, f.jam - dt); f.aim = Math.max(0, f.aim - dt);
  f.down += ((s.held ? 1 : 0) - f.down) * ease(12); f.sx += (Math.max(-.12, Math.min(.12, inp.dyaw * 1.6)) - f.sx) * ease(10); f.sy += (Math.max(-.1, Math.min(.1, inp.dpitch * 1.4)) - f.sy) * ease(10);
  if (!f.aim) { f.tx *= Math.exp(-6 * dt); f.ty *= Math.exp(-6 * dt); } f.spinV *= Math.exp(-2.6 * dt); f.spin += f.spinV * dt;
  const busy = s.held || Math.hypot(s.p.v[0], s.p.v[2]) > .5 || !s.p.ground || inp.dyaw || inp.dpitch || f.aim; f.idle = busy ? 0 : f.idle + dt; if (f.idle > 11) { f.idle = -6; f.twirl = 1.1; snd.play('throw'); } if (f.twirl > 0 && (f.twirl -= dt) <= 0) { f.twirl = 0; snd.play('grab'); }
  const wide = Math.max(0, Math.min(1, (vw / vh - .6) / 1.2)), sp = hands.calm ? 0 : Math.min(1, Math.hypot(s.p.v[0], s.p.v[2]) / T.walk) * (s.p.ground ? 1 : 0), b = s.p.walk * 3.2, air = s.p.ground ? 0 : Math.max(-.05, Math.min(.05, -s.p.v[1] * .005)), tw = f.twirl ? 1 - f.twirl / 1.1 : 0, shake = f.jam ? Math.sin(f.jam * 60) * .06 : 0, look = Math.sin(Math.PI * tw), both = held.hold.L;
  gun.scale.setScalar(seat[2] * (1 + .33 * wide)); gun.position.set(.02 + seat[0] + wide * (seat[1] ? .25 : .23) + Math.sin(b) * .008 * sp + f.sx * .25, -.2 + seat[1] + wide * (seat[1] ? .035 : -.015) - f.down * .3 - f.dip * .08 + Math.abs(Math.cos(b)) * .008 * sp + air + look * (both ? .05 : .03) + Math.sin(time.value * 1.6) * .002, -.62 + f.back * .07);
  gun.rotation.set(.13 + gunGag.tick(dt, hands.calm || trial || f.twirl || s.held) + f.ty + f.up * .3 - f.down * .7 + f.sy + (both ? look * .2 : 0), .1 + wide * .16 + f.tx + f.sx + shake + (both ? look * .5 : 0), f.sx * .8 + shake * .5 - (both ? look * .75 : 0), 'YXZ'); spinner.rotation.x = both ? 0 : -tw * Math.PI * 4; // bored: turn it over to look at it, or twirl it if one hand is enough
  held.live(dt, { kick: f.kick, spin: f.spin, spinV: f.spinV, next: hands.next, t: time.value });
}
// where the shot leaves the gun, out in the room
const tipV = new THREE.Vector3();
function muzzle() {
  gun.updateWorldMatrix(true, true); held.tip.getWorldPosition(tipV).project(handCam); const d = .7, y = Math.tan((baseFov() + kick) * Math.PI / 360) * d; return S.add(s.p.e, S.qRot(S.eyeQuat(s), [tipV.x * y * vw / vh, tipV.y * y, -d]));
}

// ---------- portals ----------
const W = T.portalW, H = T.portalH, F = .075;
const bars = (d, o = 0, studs = []) => { const g = blocks([...studs.map(x => [x, (H + F) / 2 + F * 1.6, d / 2, .13, .13, d * 1.4, 0xffffff]), [-(W + F) / 2 - o, 0, d / 2, F, H + F * 2 + o * 2, d, 0xffffff], [(W + F) / 2 + o, 0, d / 2, F, H + F * 2 + o * 2, d, 0xffffff], [0, (H + F) / 2 + o, d / 2, W + o * 2, F, d, 0xffffff], [0, -(H + F) / 2 - o, d / 2, W + o * 2, F, d, 0xffffff]]); return g; };
const time = { value: 0 };
const doors = makeDoors(stuff(st, R), st, skinOf), gates = COLOR.map((hex, i) => {
  const g = doors.doors[i].g; g.matrixAutoUpdate = false; g.visible = false; scene.add(g);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, 0, FRONT), st(new THREE.ShaderMaterial({
    uniforms: { t: time, c: { value: new THREE.Color(hex) } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;uniform vec3 c;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 k=floor(v*vec2(6.,10.));float r=h(k),w=.5+.5*sin(t*(1.+r*2.)+r*6.28);vec2 e=abs(v-.5)*2.;float edge=max(e.x,e.y);
      gl_FragColor=vec4(c*mix(.28,.62,w*.6+edge*.4),1.);\n#include <colorspace_fragment>\n}`
  })));
  g.add(face); return { g, face, mat: new THREE.Matrix4() };
});
// invisible shapes that cut each portal's opening into the picture
const cutScene = COLOR.map(() => { const sc = new THREE.Scene(); sc.matrixWorldAutoUpdate = false; return sc; });
const cutMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc });
const depMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc });
// with your nose at a door its hole is closer than the camera can see, and the wall behind it would show. So then it counts as right in front of the eye
const noseMat = depMat.clone(); noseMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=-gl_Position.w*.99999;'); };
const flatGeo = new THREE.PlaneGeometry(W, H).translate(0, 0, FRONT), deepGeo = new THREE.BoxGeometry(W, H, .5).translate(0, 0, FRONT - .25);
const cuts = cutScene.map(sc => { const m = new THREE.Mesh(flatGeo, cutMat); m.matrixAutoUpdate = false; m.frustumCulled = false; sc.add(m); return m; });
// a dashed outline, showing where the next door would go
const ghost = new THREE.Mesh(bars(.02), st(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .62, depthWrite: false }))); ghost.matrixAutoUpdate = false; ghost.renderOrder = 8; // drawn as if it stood 15 cm closer to you, so a picture on the wall doesn't hide it
ghost.material.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn;').replace('#include <project_vertex>', '#include <project_vertex>\nvOn=position.xy;vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*(1.-.15/max(.5,length(mvPosition.xyz))),1.);gl_Position.z=nearer.z/nearer.w*gl_Position.w;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn;').replace('#include <color_fragment>', `#include <color_fragment>\n{float up=step(${(W / 2 + .015).toFixed(3)},abs(vOn.x)),run=mix(vOn.x,vOn.y,up)*3.6;if(abs(fract(run)-.5)<.16)discard;}`);
}; ghost.visible = false; scene.add(ghost);

// in the flying rooms: a dotted line to where you'll come down, and a frame waiting for a portal
const spot = new THREE.Mesh(bars(.05, .1), st(new THREE.MeshBasicMaterial({ color: 0xffffff }))); spot.matrixAutoUpdate = false; spot.visible = false; scene.add(spot);
const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .12), st(new THREE.MeshBasicMaterial({ color: 0xffffff })), 40); dots.frustumCulled = false; dots.count = 0; scene.add(dots);
const basis = (p, k = 1, out = new THREE.Matrix4()) => out.set(p.r[0] * k, p.u[0] * k, p.n[0], p.c[0], p.r[1] * k, p.u[1] * k, p.n[1], p.c[1], p.r[2] * k, p.u[2] * k, p.n[2], p.c[2], 0, 0, 0, 1);
const TURN = new THREE.Matrix4().makeRotationY(Math.PI), through = [new THREE.Matrix4(), new THREE.Matrix4()];

// bits that fly off when a portal lands, and the shot itself
const bitMat = st(new THREE.MeshBasicMaterial()), bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), bitMat, 200); bits.frustumCulled = false; bits.count = 0; scene.add(bits);
bits.setColorAt(0, new THREE.Color(1, 1, 1)); let live = [];
function burst(c, n, r, u, hex, count = 20) {
  const k = new THREE.Color(hex);
  for (let i = 0; i < count && live.length < 48; i++) {
    const side = Math.random() < .5, a = side ? (Math.random() < .5 ? -.5 : .5) : Math.random() - .5, b = side ? Math.random() - .5 : (Math.random() < .5 ? -.5 : .5);
    live.push({ p: S.add(c, S.add(S.mul(r, a * W), S.mul(u, b * H))), v: S.add(S.mul(n, 1 + Math.random() * 2.5), S.add(S.mul(r, a * 2), S.mul(u, b * 2))), t: 0, d: .35 + Math.random() * .3, k });
  }
}
// a ring of light going one way, while you go the other
function blast(p, d) { const u = S.norm(S.cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), r = S.cross(d, u); for (let i = 0; i < 16 && live.length < 48; i++) { const a = i / 16 * Math.PI * 2, o = S.add(S.mul(u, Math.cos(a)), S.mul(r, Math.sin(a))); live.push({ p: S.add(p, S.mul(o, .06)), v: S.add(S.mul(d, 7 + (i & 1) * 4), S.mul(o, 2.6)), t: 0, d: .34 + (i & 3) * .05, g: 0, k: new THREE.Color(i & 1 ? 0xffffff : 0x8dffb8) }); } }
function puff(p, d, hex) { const k = new THREE.Color(hex); for (let i = 0; i < 7 && live.length < 48; i++) live.push({ p, v: S.add(S.mul(d, 2 + Math.random() * 3), [Math.random() * 2 - 1, Math.random() * 2, Math.random() * 2 - 1]), t: 0, d: .16 + Math.random() * .16, k }); }
const PIV = new THREE.Vector3(), EU = new THREE.Euler(), SC = new THREE.Vector3(), QT = new THREE.Quaternion(), AXIS = new THREE.Vector3(0, 0, 1), PUFF = new THREE.Vector3();
// a pane goes to pieces: flat shards, thrown the way it was hit
function shatter(k, at, dir, v) {
  const w = [0, 1, 2].map(i => k.max[i] - k.min[i]), cols = [0xf2fbff, 0xcdeffd, 0xa9dcf0].map(h => new THREE.Color(h));
  for (let i = 0; i < 90 && live.length < 200; i++) { const p = [0, 1, 2].map(a => k.min[a] + Math.random() * w[a]), d = S.len(S.sub(p, at)), f = v * .55 * Math.exp(-d * .5); live.push({ p, v: S.add(S.mul(dir, f + Math.random() * 2), [(Math.random() - .5) * 4, Math.random() * 3.2, (Math.random() - .5) * 4]), t: 0, d: .7 + Math.random() * .8, k: cols[i % 3], s: [1 + Math.random() * 4, 1 + Math.random() * 4, .3], r: [Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 6] }); }
}
// paper and cardboard: light, so it flutters down. col: what was printed on it
function rip(k, at, dir, v, col = [0xf4eedd, 0xe2d9c0, 0xd8a524], big = 1) {
  const w = [0, 1, 2].map(i => k.max[i] - k.min[i]), cols = col.map(h => new THREE.Color(h));
  for (let i = 0; i < 80 && live.length < 200; i++) { const p = [0, 1, 2].map(a => at[a] + (Math.random() - .5) * Math.min(w[a], a === 1 ? 2.2 : 1.6)), f = v * (.25 + Math.random() * .5); live.push({ p, v: S.add(S.mul(dir, f), [(Math.random() - .5) * 5, Math.random() * 3.4, (Math.random() - .5) * 5]), t: 0, d: 1.1 + Math.random() * 1.3, k: cols[i % cols.length], s: [(1 + Math.random() * 3) * big, (1 + Math.random() * 3) * big, .2], r: [Math.random() * 16 - 8, Math.random() * 16 - 8, Math.random() * 6], g: 3.2, drag: 2.2 }); }
}
const poof = (at, hex = 0xfff3dc, n = 16) => { const k = new THREE.Color(hex); for (let i = 0; i < n && live.length < 200; i++) { const a = Math.random() * 6.28; live.push({ p: S.add(at, [Math.cos(a) * .2, Math.random() * .4 - .2, Math.sin(a) * .2]), v: [Math.cos(a) * (1 + Math.random() * 2), 1 + Math.random() * 2, Math.sin(a) * (1 + Math.random() * 2)], t: 0, d: .35 + Math.random() * .3, k }); } };
function drawFlying() {
  let n = 0, m = 0; const k = new THREE.Color();
  for (const f of s.fly) { f.from ??= muzzle(f.which); trail.add(f, COLOR[f.which]); const a = f.t / f.T; k.setHex(COLOR[f.which]); if (m < 2) { const d = S.norm(S.sub(f.to, f.from)); M4.compose(PIV.set(...S.add(S.mul(f.from, 1 - a), S.mul(f.to, a))), Q.setFromUnitVectors(SC.set(0, 0, -1), new THREE.Vector3(...d)).multiply(QT.setFromAxisAngle(AXIS, f.t * 9)), PUFF.set(1 + Math.sin(f.t * 40) * .16, 1 - Math.sin(f.t * 40) * .16, 1)); blobMesh.setMatrixAt(m, M4); blobMesh.setColorAt(m++, k); } for (let i = 1; i < 5 && n < 12; i++) { const u = Math.max(0, a - i * .07), z = .55 - i * .1; M4.compose(PIV.set(...S.add(S.mul(f.from, 1 - u), S.mul(f.to, u))), Q.setFromEuler(EU.set(f.t * 22 + i, f.t * 15, i)), new THREE.Vector3(z, z, z)); shotMesh.setMatrixAt(n, M4); shotMesh.setColorAt(n++, k); } }
  shotMesh.count = n; blobMesh.count = m; for (const q of [shotMesh, blobMesh]) if (q.count) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }
}
function moveBits(dt) {
  trail.tick(dt);
  live = live.filter(b => (b.t += dt) < b.d);
  live.forEach((b, i) => { b.v[1] -= (b.g ?? 7) * dt; if (b.drag) b.v = S.mul(b.v, Math.exp(-b.drag * dt)); b.p = S.add(b.p, S.mul(b.v, dt)); const z = 1 - b.t / b.d; if (b.s) { const q = Math.min(1, z * 3); M4.compose(PIV.set(...b.p), Q.setFromEuler(EU.set(b.r[0] * b.t, b.r[1] * b.t, b.r[2])), SC.set(b.s[0] * q, b.s[1] * q, b.s[2] * q)); } else M4.makeScale(z, z, z).setPosition(...b.p); bits.setMatrixAt(i, M4); bits.setColorAt(i, b.k); });
  bits.count = live.length; if (live.length) { bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; }
}

// ---------- camera and the drawing order ----------
const cams = Array.from({ length: 7 }, () => { const c = new THREE.PerspectiveCamera(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; return c; });
const lens = new THREE.PerspectiveCamera(70, 1, .01, 60);
let vw = 1, vh = 1, depthMax = 4, kick = 0;
// how sharp, step by step. The very first thing a slow phone gives up is the lens and the soft shade (FANCY), then sharpness, and at the end the light in the air
const SHARP = Math.min(2, devicePixelRatio || 1), PR = [SHARP, SHARP, ...[1.6, 1.3, 1].filter(v => v < SHARP)], FANCY = 0, top = () => set.fancy ? 0 : 1; let prI = top();
function resize() {
  vw = innerWidth; vh = innerHeight; film.rich = prI === FANCY && !film.flat ? 1 : 0; air.AIR.uAirOn.value = PR[prI] < 1.5 && PR[prI] < SHARP ? 0 : 1; R.setPixelRatio(PR[prI]); R.setSize(vw, vh, false); lens.aspect = handCam.aspect = vw / vh; handCam.updateProjectionMatrix(); layT = 1; idle = 0; if (!$('rooms').hidden) tiles(); if (!$('start').hidden) curtain(); // (sideways the map has longer rows)
}
const baseFov = () => vw < vh ? 86 : 64;

const tmpV = new THREE.Vector4(), VP = new THREE.Matrix4();
// the box on screen that holds a portal, cut down to the opening we're already looking through
function screenBox(i, cam, sc, least = 3) {
  VP.multiplyMatrices(lens.projectionMatrix, cam.matrixWorldInverse); const p = s.portals[i];
  let x0 = 1, y0 = 1, x1 = -1, y1 = -1, behind = 0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const q = S.add(p.c, S.add(S.mul(p.r, a * W / 2), S.mul(p.u, b * H / 2))); tmpV.set(q[0], q[1], q[2], 1).applyMatrix4(VP);
    if (tmpV.w < .02) { behind++; continue; }
    const x = tmpV.x / tmpV.w, y = tmpV.y / tmpV.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (behind) return behind === 4 ? null : sc;
  const l = Math.max(sc[0], Math.floor((x0 * .5 + .5) * vw) - 2), b = Math.max(sc[1], Math.floor((y0 * .5 + .5) * vh) - 2), r = Math.min(sc[2], Math.ceil((x1 * .5 + .5) * vw) + 2), t = Math.min(sc[3], Math.ceil((y1 * .5 + .5) * vh) + 2);
  return r - l < least || t - b < least ? null : [l, b, r, t];
}
const scissor = b => R.setScissor(b[0], b[1], b[2] - b[0], b[3] - b[1]);
// bend the near edge of the view onto the exit portal so nothing behind it gets in the way
const plane = new THREE.Plane(), clipV = new THREE.Vector4(), qv = new THREE.Vector4();
function clipTo(cam, p, d) {
  cam.projectionMatrix.copy(lens.projectionMatrix); if (d > -.06) return;
  plane.setFromNormalAndCoplanarPoint(V3(p.n), V3(S.add(p.c, S.mul(p.n, -.004)))).applyMatrix4(cam.matrixWorldInverse);
  clipV.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements;
  qv.set((Math.sign(clipV.x) + e[8]) / e[0], (Math.sign(clipV.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clipV.multiplyScalar(2 / clipV.dot(qv));
  e[2] = clipV.x; e[6] = clipV.y; e[10] = clipV.z + 1; e[14] = clipV.w;
}
let passes = 0;
const loose = new Loose(), TINY = [3, 30, 40, 40, 40]; // a door inside a door smaller than this is only paint. Nobody can see into it, and it costs a whole extra look
function mark(i, cam, ref, op) { cutMat.stencilRef = ref; cutMat.stencilZPass = op; cuts[i].material = cutMat; R.render(cutScene[i], cam); }
// the hole of a door, for an eye that's d in front of the wall. Right at the door it's a box, so its edge can't cut into the picture. The front of it always stays
// between you and the wall: if it reached past you, the last bit of the way out of a door would be black
function hole(i, d) { const p = s.portals[i], e = cuts[i].matrixWorld.elements, back = d < .3 ? Math.min(0, d * .6 - FRONT) : 0; cuts[i].geometry = d < .3 ? deepGeo : flatGeo; for (let k = 0; k < 3; k++) e[12 + k] = p.c[k] + p.n[k] * back; }
function drawView(level, sc, from) {
  const cam = cams[level], eye = [cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]], done = [false, false], off = [9, 9];
  if (S.openPair(s) && level < depthMax) {
    const see = [0, 1].filter(i => i !== from).map(i => ({ i, d: S.dot(S.sub(eye, s.portals[i].c), s.portals[i].n), far: S.len(S.sub(eye, s.portals[i].c)) })).filter(o => o.d > 0).sort((a, b) => b.far - a.far);
    for (const { i, d } of see) {
      const b = screenBox(i, cam, sc, TINY[level]); if (!b) continue;
      const j = 1 - i, next = cams[level + 1]; done[i] = true; scissor(b);
      if (level === 0) off[i] = d; hole(i, off[i]);
      mark(i, cam, level, THREE.IncrementStencilOp);
      next.matrixWorld.multiplyMatrices(through[i], cam.matrixWorld); next.matrixWorldInverse.copy(next.matrixWorld).invert(); clipTo(next, s.portals[j], -d);
      next.projectionMatrixInverse.copy(next.projectionMatrix).invert();
      drawView(level + 1, b, j);
      scissor(b); hole(i, off[i]); mark(i, cam, level + 1, THREE.DecrementStencilOp);
    }
  }
  scissor(sc); R.clearDepth(); depMat.stencilRef = noseMat.stencilRef = level;
  for (let i = 0; i < 2; i++) if (done[i]) { hole(i, off[i]); cuts[i].material = off[i] < FRONT + lens.near * 1.9 ? noseMat : depMat; R.render(cutScene[i], cam); }
  gates.forEach((g, i) => { g.face.visible = !done[i] && S.openPair(s); }); // (a door that isn't open yet is only paint)
  doors.doors.forEach((d, i) => { d.tiles.visible = i !== from; }); // (looking out of a door you don't see its own tiles from behind)
  for (const m of mats) m.stencilRef = level;
  manMat.colorWrite = manMat.depthWrite = level > 0; you.show?.(level > 1 ? 2 : level); crowd?.pick(eye); // you don't see your own body, only its shadow
  (S.LV.wide ? isles : dressed)?.hide.look(lens.projectionMatrix, cam, sc, vw, vh, from >= 0 ? s.portals[from] : null, s.portals);
  air.pick(eye, damp(), dressed ? dressed.zap() : 1, from >= 0 ? s.portals[from] : null);
  if (S.LV.wide ? isles : dressed) loose.hide(cam); R.render(scene, cam); loose.show(); passes++;
}
let airy = 0, outAt = 0; // 0 standing, 1 in the air
// Use the same muzzle projection as the paint trail, including left-handed view.
const cord = new THREE.Mesh(new THREE.CylinderGeometry(.023,.023,1,8),st(new THREE.MeshBasicMaterial({color:0xffcb66})));
const sucker = new THREE.Mesh(new THREE.CylinderGeometry(.09,.24,.32,24),st(new THREE.MeshLambertMaterial({color:0xef4538})));
const vertical = new THREE.Vector3(0,1,0), lineDir = new THREE.Vector3();
scene.add(cord,sucker);
function drawLine() {
  const r = s.rope;
  cord.visible = sucker.visible = !!r;
  if (held.cup) held.cup.visible = !r;
  if (!r) return;
  sucker.quaternion.setFromUnitVectors(vertical,lineDir.set(...r.normal));
  sucker.position.set(...r.at).addScaledVector(lineDir,.16);
  cord.position.set(...muzzle());
  lineDir.subVectors(sucker.position,cord.position);
  cord.position.addScaledVector(lineDir,.5);
  cord.scale.y = lineDir.length();
  cord.quaternion.setFromUnitVectors(vertical,lineDir.normalize());
}
function pose() {
  const q = S.eyeQuat(s), tr = hands.calm ? 0 : Math.max(0, snd.rumble - .3) * .008, tv = time.value, e = tr ? S.add(s.p.e, [Math.sin(tv * 71) * tr * .5, Math.sin(tv * 53 + Math.sin(tv * 17)) * tr, 0]) : s.p.e, cam = cams[0]; // (tr: a train goes by behind the wall)
  lens.fov = baseFov() + kick; lens.updateProjectionMatrix(); S.VIEW[1] = Math.tan(lens.fov * Math.PI / 360); S.VIEW[0] = S.VIEW[1] * vw / vh;
  cam.matrixWorld.compose(V3(e), Q.set(...q), ONE); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(lens.projectionMatrix); cam.projectionMatrixInverse.copy(lens.projectionMatrixInverse);
  s.portals.forEach((p, i) => {
    gates[i].g.visible = !!p; if (!p) return;
    basis(p, 1, gates[i].g.matrix); basis(p, 1, cuts[i].matrix); cuts[i].matrixWorld.copy(cuts[i].matrix);
  });
  if (S.openPair(s)) for (let i = 0; i < 2; i++) through[i].multiplyMatrices(basis(s.portals[1 - i]), TURN).multiply(basis(s.portals[i]).invert());
  (s.renderBodies || s.bodies).forEach((b, k) => {
    if (b.it?.cargo) {
      // Skip distant hand props. A portal can bring a far prop into view.
      const model = models[k], close = S.openPair(s) || Math.abs(b.c[0] - e[0]) + Math.abs(b.c[2] - e[2]) < 62;
      model.a.g.visible = close && !b.off;
      if (!close) { model.b.g.visible = false; return; }
    }
    const m = models[k], act = s.actors.find(o => o.b === b); m.a.g.position.set(...b.c); m.a.g.quaternion.set(...b.q); m.b.g.visible = false; if (act && act.mode === 'box') { const bx = s.bodies.find(o => o.name === 'carton'); m.a.g.quaternion.set(...bx.q).multiply(Q.setFromAxisAngle(PIV.set(0, 1, 0), Math.PI)); }
    if (S.openPair(s) && !b.off) for (let i = 0; i < 2; i++) { // half in, half out: show the other half too
      const p = s.portals[i], d = S.dot(S.sub(b.c, p.c), p.n);
      if (d > 0 && d < b.rad + .05 && S.inRect(p, b.c, .1)) { m.b.g.visible = true; m.b.g.position.set(...S.mapPoint(p, s.portals[1 - i], b.c)); m.b.g.quaternion.set(...S.qMul(S.mapQuat(p, s.portals[1 - i]), b.q)); }
    }
    if (act) { m.a.live(act, b); if (m.b.g.visible) m.b.live(act, b); } if (m.a.self) { m.a.self(s, b); if (m.b.g.visible) m.b.self(s, b); }
  });
  for (const q of shelves) q.g.visible = shelfUp(q) && Math.abs(q.c[0] - e[0]) + Math.abs(q.c[2] - e[2]) < 62;
  airy += ((s.p.ground ? 0 : 1) - airy) * .16; const deep = you.live({ walk: s.p.walk, go: s.p.ground ? Math.min(1, Math.hypot(s.p.v[0], s.p.v[2]) / T.walk) : 0, air: airy, pitch: s.p.pitch, t: time.value, h: s.p.h, kick: Math.min(1, feel.back / 1.5) }), Y = [0, Math.sin(s.p.yaw / 2), 0, Math.cos(s.p.yaw / 2)]; let mq = S.qMul(s.p.tilt, Y);
  if (s.p.flip) { const f = s.p.flip, k = Math.min(1, f.t / f.T), a = Math.PI * (k * k * (3 - 2 * k)), n = Math.sin(a); mq = S.qMul(mq, [f.ax[0] * n, f.ax[1] * n, f.ax[2] * n, Math.cos(a)]); } // heels over head
  man.quaternion.set(...mq); man.position.set(...S.add(e, S.qRot(mq, [0, -deep, 0])));
  if (door) { const D = S.LV.door; door.position.set((D.min[0] + D.max[0]) / 2, D.min[1] + s.door * (D.max[1] - D.min[1]), (D.min[2] + D.max[2]) / 2); }
  if (doorB) { const D = S.LV.door2; doorB.position.set((D.min[0] + D.max[0]) / 2, D.min[1] + s.door2 * (D.max[1] - D.min[1]), (D.min[2] + D.max[2]) / 2); }
  for (const t of tells) dye(t.lamp, s.pads[t.q.pad].on ? 0xa6f56a : 0x8a3324);
  for (const m of rides) m.live(.016); for (const m of panes) m.live();
  for (const c of caps) { const q = s.pads[c.userData.i]; c.position.y = c.userData.y + .11 - Math.max(q.t, q.short ? .3 + Math.sin(time.value * 30) * .04 : 0) * .075; } // not heavy enough: it strains
  s.pads.forEach((q, i) => { if (caps[i]) dye(caps[i], q.on ? 0x9be36a : S.LV.pads[i].need > 1 ? 0xe0a13c : 0xf28d74); if (lamps[i]) dye(lamps[i], q.on ? 0xa6f56a : 0x8a3324); });
  const now = time.value; for (const f of tubes) f.m.live(f.a, Math.min(.05, Math.max(0, now - (f.was ?? now)))), f.was = now;
}
// the lens looks at whatever is under the dot: a wall, a door, or somebody standing in the way. It takes a moment to get there, like an eye does
function focusOn(dt, now) {
  const e = s.p.e, f = S.forward(s); let t = S.castWalls(e, f, 60)?.t ?? 60; for (const b of s.bodies) { if (b.off) continue; const x = b.c[0] - e[0], y = b.c[1] - e[1], z = b.c[2] - e[2], l = x * f[0] + y * f[1] + z * f[2]; if (l < .3 || l > t) continue; if (x * x + y * y + z * z - l * l < .3) t = Math.max(.4, l - .3); }
  const k = now ? 1 : 1 - Math.exp(-6 * dt); film.focus = 1 / (1 / film.focus + (1 / Math.max(.4, t) - 1 / film.focus) * k);
}
let lookAt = -9; const damp = () => S.LV.wide ? .012 : .0095; // how much light hangs in the air
// What's behind a door has no depth of its own on the picture, only the door does. So the closer you get to one, the less the lens and the soft shade do. 1: no door around
function nearDoor() { let k = 1; if (S.openPair(s)) for (const p of s.portals) { const e = S.sub(s.p.e, p.c), d = S.dot(e, p.n), x = Math.max(0, Math.abs(S.dot(e, p.r)) - W / 2), y = Math.max(0, Math.abs(S.dot(e, p.u)) - H / 2); if (d > -.3) k = Math.min(k, Math.max(0, Math.min(1, (Math.hypot(d, x, y) - .35) / 1.3))); } return k; }
const away = new THREE.PerspectiveCamera(1, 1, .1, .2); away.position.set(0, 9000, 0); away.rotation.x = Math.PI / 2; away.updateMatrixWorld(); let frames = 0; // looks at nothing
// A phone paints in small tiles and keeps them on the chip until the picture is done. Send it something new halfway through and it has to put
// all of them away and fetch them again, which takes time and makes it warm. So whatever moved gets sent first: three.js does that when it
// looks at a thing, even if the thing turns out to have nothing to draw
const bus = new THREE.Scene(), empty = new THREE.MeshBasicMaterial(), sent = new WeakMap(); empty.visible = false; bus.matrixWorldAutoUpdate = false; let crew = null, moved = [];
function send() {
  if (!crew) { crew = []; scene.traverse(o => { if (o.isInstancedMesh) crew.push(o); }); } moved.length = 0;
  for (const o of crew) { const v = o.instanceMatrix.version + (o.instanceColor ? o.instanceColor.version : 0) * 1e6; if (o.count && sent.get(o) !== v) { sent.set(o, v); moved.push(o); } } if (!moved.length) return;
  const was = moved.map(o => [o.material, o.frustumCulled]); for (const o of moved) { o.material = empty; o.frustumCulled = false; } bus.children = moved; R.render(bus, away); moved.forEach((o, i) => { [o.material, o.frustumCulled] = was[i]; });
}
function draw() {
  const out = S.LV.wide, tn = time.value; pose(); drawLine(); drawFlying(); passes = 0; R.info.reset(); const turn = !trial?.still && (!(out || prI > 1) || !(frames++ & 1)); if (out) { if (turn) followSun(); roam.live(Math.min(.05, Math.max(0, tn - outAt)), s, tn); roam.g.updateMatrixWorld(true); sky.live(tn, R.getPixelRatio()); isles.live(s, tn, .016); const by = isles.passing(s.p.e); if (by) snd.play('express', by); } outAt = tn; pool.mesh.boundingSphere.center.set(...s.p.e); pool.mesh.boundingSphere.radius = out ? 700 : 60; scene.matrixWorldAutoUpdate = true; scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false;
  weaving(); film.start(); fillBoxes(); manPool.fill(man); send(); if (turn) { R.shadowMap.needsUpdate = true; // (outside, or on a phone that's having a hard time, the shadows are one picture late)
    for (const m of mats) m.stencilRef = 0; you.show?.(2); crowd?.pick(null); if (out) { isles.hide.all(); sky.g.visible = false; } (out ? isles : dressed)?.cast(true); R.render(scene, away); (out ? isles : dressed)?.cast(false); if (out) sky.g.visible = true; }
  air.look([s.p.e, ...(S.openPair(s) ? s.portals.map(p => S.add(p.c, S.mul(p.n, .3))) : [])], Math.min(.1, Math.max(0, tn - lookAt)), tn - lookAt > 1 || tn < lookAt); focusOn(Math.min(.1, Math.max(0, tn - lookAt)), tn - lookAt > 1 || tn < lookAt); lookAt = tn; air.pick(s.p.e, 0);
  if (dressed) dressed.hide.all(); if (dressed?.mirror) { const air = [trail.mesh, ghost, aimDoor, spot, dots, bits, shotMesh, man, manPool.mesh], seen = air.map(m => m.visible); for (const m of mats) m.stencilRef = 0; for (const m of air) m.visible = false; dressed.mirror.draw(R, scene); air.forEach((m, i) => { m.visible = seen[i]; }); } // (what the wet floor sees. Not the things that are only there for you, and not you: the picture stays when you walk on)
  const full = [0, 0, vw, vh]; R.setScissorTest(false); R.clear(true, true, true); R.setScissorTest(true); film.world();
  loose.start(scene, S.LV.wide && sky ? sky.g : null); drawView(0, full, -1);
  R.setScissor(0, 0, vw, vh); if (film.open) film.hands(); else R.clearDepth(); R.render(handScene, handCam); // hands last, on top of everything
  if (film.open) film.show(cams[0], nearDoor()); else gl.invalidateFramebuffer(gl.FRAMEBUFFER, SPENT); // the picture stays. How far away everything was doesn't have to be saved
}

// ---------- sound ----------
const snd = makeSound(), speech = makeSpeech(snd, set, recordings); snd.volume(set.vol); snd.music(set.music);
// another app, a call, the lock screen: put everything away and stop the clock, so you don't come back in the middle of a fall
document.addEventListener('visibilitychange', () => { snd.rest(document.hidden); if (!document.hidden) return; speech.stop(); if (trial) return trial.stop(); if (playing && !s.won) pause(); else { bank(); save(); } });
const wake = () => snd.wake(); for (const k of ['click', 'touchend']) addEventListener(k, wake, { capture: true, passive: true });
let shout = '', shoutT = 0, stepped = 0, wide = false; // wide: the door is open
const pick = a => a[Math.random() * a.length | 0], quiet = {};
// a speech bubble that follows whoever is talking
function say(who, mood, force, body, n) {
  const now = s.time, box = SAY[who], found = mood === 'grab' && body?.it?.lost && !body.met; if (!box || !box[mood] || (!force && !found && now < (quiet[who] || 0))) return;
  quiet[who] = now + 2.4; if (found) body.met = true; const text = found ? body.it.lost.found : n >= 0 ? box[mood][n % box[mood].length] : pick(box[mood]), old = bubbles.find(b => b.who === who && (!body || !b.body || b.body === body)); if (old) { old.el.remove(); bubbles.splice(bubbles.indexOf(old), 1); }
  const el = document.createElement('div'); el.className = 'say ' + who; el.innerHTML = '<b></b><span></span>'; el.firstChild.textContent = body?.it?.lost?.name || HERD[s.actors.filter(q => q.kind === 'goat').findIndex(q => q.b === body)] || { big: 'The Big Block', block: 'Block', gus: 'Gus', fake: 'Definitely a Block', goat: 'Gertie', cat: 'Duchess', flop: 'Flop', tiny: 'Tiny', phone: 'Phone', duck: 'The small duck', kevin: 'Kevin', righty: 'Righty' }[who] || GOOFS.find(g => g.id === who)?.name; el.lastChild.textContent = text; $('talk').append(el);
  bubbles.push({ who, el, body, until: now + 1.5 + text.length * .045 }); talkT[who] = Math.min(1.5, .3 + text.length * .035);
  const hz = body?.it?.lost ? 176 + body.it.lost.name.charCodeAt(0) % 9 * 13 : THROAT[who]; if (hz) snd.talk(text, hz, who === 'tiny' ? .5 : .34); // (a mumble in no language. Only Doris uses words)
}
const tallTalkers = new Set(GOOFS.map(g => g.id));
// how low everybody mumbles
const THROAT = { block: 205, fake: 172, tiny: 82, flop: 290, big: 46, gus: 118, phone: 344, duck: 392, kevin: 92, nub: 150, lefty: 226, righty: 262, detour: 132, crumbs: 318, plunk: 98, moe: 184, hugs: 162, gil: 300, spooks: 246, pete: 206, pail: 276, floatie: 236 };
const HERD = ['Gertie', 'Bertie', 'Myrtle', 'Dirk', 'Olga', 'Steve']; // there are more goats outside
const bubbles = [], bv = new THREE.Vector4();
function moveBubbles(dt) {
  for (const k in talkT) talkT[k] -= dt;
  const spots = [], card = bubbles.length && $('toast'), tips = !card || s.out ? [] : [...(s.time < 4.5 ? ['title'] : []), 'coach', 'hint'].map($).filter(q => !q.hidden && q.offsetWidth && (q.id !== 'title' || +getComputedStyle(q).opacity > .1)).map(q => q.getBoundingClientRect()), lid = !card ? 0 : s.out && toastT > 0 ? card.offsetTop + card.offsetHeight + 6 : card.offsetTop - (s.out ? 4 : 16); // (under the hint or the yellow card, which both move down on a phone with a camera in the screen)
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i], tube = b.who === 'flop' && tubes[0], body = tube ? { c: S.add(tube.a.at, [0, 1.9, 0]) } : b.who === 'big' ? { c: S.add(s.p.e, S.mul(S.forward(s), 4)) } : b.body || s.bodies.find(o => o.name === b.who); if (body && b.near === undefined) b.near = Math.max(12, S.len(S.sub(body.c, s.p.e))); if (s.time > b.until || !body || (s.out && S.len(S.sub(body.c, s.p.e)) > b.near + 10)) { b.el.remove(); bubbles.splice(i, 1); continue; } // (you can't hear him from the next island)
    bv.set(body.c[0], body.c[1] + ({ block: .5, fake: .6, goat: 1.05, cat: .6, flop: .95, tiny: 1.1, gus: .72, kevin: .62, duck: .3, righty: .7 }[b.who] || (tallTalkers.has(b.who) ? 1.02 : 0)), body.c[2], 1).applyMatrix4(cams[0].matrixWorldInverse).applyMatrix4(cams[0].projectionMatrix);
    let x = bv.x / Math.abs(bv.w || 1), y = bv.y / Math.abs(bv.w || 1); if (bv.w < 0) { x = -Math.sign(x || 1); y = .1; }
    const w = b.el.offsetWidth / 2 + 8, h = b.el.offsetHeight; const X = Math.max(w, Math.min(vw - w, (x * .5 + .5) * vw)); let Y = Math.max(h + lid + i * 8, Math.min(vh - 210, (.5 - y * .5) * vh)); for (const r of tips) if (X - w < r.right + 6 && X + w > r.left - 6 && Y - h < r.bottom + 8) Y = r.bottom + 8 + h; // (held upright, a tip can be three lines long)
    if (s.out) { for (const id of ['tally', 'callBtn']) { const r = $(id).getBoundingClientRect(); if (r.width && X - w + 8 < r.right && X + w - 8 > r.left && Y - h < r.bottom && Y > r.top) Y = r.bottom + h + 6; } for (const [a, b2, c, d] of spots) if (Math.abs(a - X) < c + w - 8 && Y > b2 - d - 4 && Y - h < b2 + 4) Y = b2 + h + 6; spots.push([X, Y, w, h]); } b.el.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)`; // (nobody talks over anybody, or over the numbers)
  }
}
// news from outside
const notices={
  chain:'The orchestra has lost its luggage.',
  flower:'One adult fare. Two leaves under five.',
  passenger:'Please collect your passenger at baggage claim.',
  tow:'The wall has requested a little space.',
  luggage:'Please remain seated until your bag lands.',
  secret:'Signal lime unlocked in Your gear!'
};
function reactOut(e) {
  if(e.k==='yank'){
    snd.play('throw');
    if(e.b.it?.who || e.b.it?.lost || e.who==='kevin') say(e.who,'thrown',true,e.b);
  }
  if (e.k==='kickup') {
    poof(e.at, e.n%3 ? 0xffdf67 : 0xff6587, 16);
    snd.play('hoop',Math.min(5,e.n));
  }
  if (e.k==='gate') {
    snd.play('hoop',Math.min(5,e.n));
    poof(e.at,0xffcf30,14);
  }
  if (e.k==='chainEnd') {
    toasts.unshift(['Chain ×'+e.n,'Best '+e.best+' · All items travel separately.','hop']);
    bank(); save();
  }
  if (e.k==='finishLap') {
    const diff=e.time-e.previous;
    const result=!e.previous ? 'Race your ghost in Stunt Club' : Math.abs(diff)<.005 ? 'A tie. Both of you came first.' :
      e.record ? 'Beat your ghost by '+(-diff).toFixed(2)+' s' : diff.toFixed(2)+' s behind · Best '+e.best.toFixed(2)+' s';
    toasts.unshift([(e.record?'New best · ':'Last train · ')+e.time.toFixed(2)+' s',result,'course']);
    bank(); save();
  }
  if (e.k==='lateLap') toasts.unshift(['The train waited three minutes.','Back to the start ring for another go.']);
  if (e.k==='repeatStunt') toasts.unshift([e.name,'Repeat performance.','hop']);
  if (e.k==='souvenir') {
    if (e.id!=='lap' || e.today) toasts.unshift([e.name,e.today?'Daily dare complete!':notices[e.id],'feat']);
    bank(); save();
  }
  if (e.k === 'accepted') snd.play('click');

  if (e.k === 'raceStart') snd.play('ring', .8);
  if (e.k === 'raceEnd') {
    snd.play('whistle');
    toasts.push(['Bloom Blitz · ' + e.score, 'Best this visit · ' + e.best, 'hop']);
  }
  if (e.k === 'bloom') {
    snd.play('boing', .8);
    poof(e.at, 0xff6799, 24);
    if (!s.out.blitz) toasts.push(['Bloom Depot · ' + e.n, ['Now a climbing plant.', 'Repotted.', 'Still needs water.'][e.n%3], 'hop']);
  }
  if (e.k === 'returned') {
    const air = e.n % 3 === 0;
    snd.play(air ? 'boing' : 'throw', .8);
    poof(e.at, air ? 0xffcf30 : 0x7feedd, air ? 22 : 8);
    toasts.push(['Return ' + e.n, air ? 'Upgraded to air mail.' : e.n % 3 === 1 ? 'Delivered to sender.' : 'Address still yours.', 'hop']);
  }
  if (e.k === 'grab' && e.b.it?.cargo === 'radio') snd.play('ring', .6);
  if (e.k === 'throw' && e.b.it?.cargo === 'cone') snd.play('whistle');
  if (e.k === 'pop') { snd.play('pop', e.n); for (let i = 0; i < 3; i++) poof(S.add(e.at, [Math.random() - .5, Math.random() - .5, Math.random() - .5]), [0xff6f61, 0xffd23f, 0xff7fb1, 0x55d6c2][(e.i + i) % 4], 14); if (e.n % 10 === 0) toasts.push([`${e.n} balloons`, 'They never saw it coming']); bank(); save(); }
  if (e.k === 'homing') snd.play('hop'); if (e.k === 'home') { snd.play('home', e.n); poof(e.b.c, 0xffd98a, 22); say(e.b.name, 'home', true, e.b); bank(); save(); }
  if (e.k === 'whistle') snd.play('whistle'); if (e.k === 'here') say('block', 'here', true, e.b);
  if (e.k === 'hoop') { snd.play('hoop', e.n); burst(e.at, [0, 1, 0], [1, 0, 0], [0, 0, 1], 0xffd23f, 26); } if (e.k === 'hoopfail') snd.play('off'); if (e.k === 'course') { toasts.push([e.name, `${e.t.toFixed(1)} seconds`, 'course']); bank(); save(); }
  if (e.k === 'ring') snd.play('ring', e.v); if (e.k === 'bell') { snd.play('bell'); roam.ring(); } if (e.k === 'wrap') { snd.play('wrap'); $('fade').classList.add('blue'); shout = pick(SAY.you.fall); shoutT = 2.4; } if (e.k === 'bodywrap' && S.len(S.sub(e.b.c, s.p.e)) < 90) say(e.who, 'fell', true, e.b);
  if (e.k === 'zone' && !(s.out.arrivedAt > s.time - .25) && !(seenAt[e.name] > s.time - 100)) { seenAt[e.name] = s.time; if (s.time > .6) { $('rName').textContent = e.first ? 'You found' : 'Welcome back to'; $('rWhat').textContent = e.name; $('title').classList.remove('go'); void $('title').offsetWidth; $('title').classList.add('go'); if (e.first) snd.play('place'); } }
  if (e.k === 'confetti') { poof(e.at, [0xff6f61, 0xffd23f, 0xff7fb1, 0x55d6c2, 0xa98bff][Math.random() * 5 | 0], 14); if (Math.random() < .3) snd.play('pop', 1 + Math.random() * 10 | 0); }
  if (e.k === 'feat') { toasts.push([e.name, e.what, e.id === 'all' ? 'course' : 'feat']); bank(); save(); }
  // the locals. poof: what flies off them, in their own color
  if (e.b?.it?.who && earshot(e)) {
    const own = GOOFS.find(g => g.id === (e.who === 'righty' ? 'lefty' : e.who))?.own ?? 0xffffff; if (['poke', 'honk', 'hug', 'prick', 'plop', 'stretch', 'twang', 'bong', 'coo', 'boo', 'shriek', 'bumped', 'pair'].includes(e.k)) snd.play(e.k, e.v ?? 1);
    if (e.k === 'hit') { snd.play('bump', Math.min(1, e.v / 14)); poof(S.add(e.b.c, [0, .3, 0]), own, 12); } if (e.k === 'catch') snd.play('plop'); if (e.k === 'toss') snd.play('throw', .9);
    if (e.k === 'poke') poof(S.add(e.b.c, [0, .3, 0]), own, 7); if (e.k === 'coo') poof(e.b.c, 0xd9a45e, 9); if (e.k === 'pair') for (let i = 0; i < 4; i++) poof(S.add(e.b.c, [Math.random() - .5, .4 + Math.random(), Math.random() - .5]), i & 1 ? 0xff7fb1 : own, 12);
    if (e.k === 'prick' || e.k === 'bumped' || e.k === 'twang') { feel.dip = 1; kick += 14; shout = ''; } if (e.k === 'bong' && e.v === 1) { feel.dip = 1; kick += 8; }
  }
  // the newer places
  if (e.k === 'hopon') { snd.play('aboard'); feel.dip = 1; kick += 8; doris.tell('roof'); } if (e.k === 'hopoff') snd.play('alight'); if (e.k === 'clack') snd.play('rails'); if (e.k === 'tour') doris.tell(e.name === 'The Escalator' && s.out.feats.has('kevin') ? 'fixed' : e.name); if (e.k === 'whack') { snd.play('whack'); feel.dip = 1; kick += 18; doris.tell('whack'); }
  if (e.k === 'splash') { const v = Math.min(1, e.v / 32); snd.play('splosh', v); for (let i = 0; i < 2 + v * 5; i++) poof(S.add(e.at, [Math.random() * 2 - 1, .3 + Math.random() * v, Math.random() * 2 - 1]), i & 1 ? 0xa4e85c : 0x7cc83e, 10); } if (e.k === 'mark') snd.play('squeak', e.n); if (e.k === 'squeak') snd.play('squeak', [1, 5, 11][e.i]);
  if (e.k === 'swish') { snd.play('swish', e.hi); poof(e.at, 0xffa62e, 16); if (e.you) { shout = 'That is traveling'; shoutT = 2; } } if (e.k === 'wrench') { snd.play('wrench'); poof(e.at, 0xffd23f, 5); } if (e.k === 'lift') { snd.play('lift'); if (!e.b) { kick += 14; feel.dip = 1; } }
}
// what the small things sound like when they hit something. A duck only squeaks if you mean it
const KNOCK = { duck: ['squeak', 9], trash: ['clang'], gate: ['clang'], hydrant: ['clang'], news: ['clunk'], tools: ['clunk'], board: ['clunk'], mug: ['tink', .5], skull: ['tock'], bat: ['tock'], softball: ['tock'], any: ['pat'] };
const WHY = { paper: 'Paper will not hold a door', bang: 'Not on the machine', flat: 'No room for a door there', glass: 'Paint runs right off glass', jelly: 'Gum is too soft for a door', door: 'Not on a door', soft: 'Doors only go on bare walls, floors and ceilings', hall: 'Not in the way out' }; let whys = {};
const earshot = e => S.len(S.sub(e.at, s.p.e)) < 24, HEARD = new Set(['thud', 'boing', 'bodywarp', 'poof', 'freeze']);
// The iPhone app (../room-for-trouble-app) sets this before the game starts. On the web it's empty and everything is open.
const APP = window.TroubleApp || {};
const BUZZ = { win: 'good', butt: 'heavy', splat: 'heavy', bang: 'heavy', smash: 'heavy', launched: 'heavy', flung: 'medium', boing: 'medium', slapped: 'heavy', warp: 'light', grab: 'light', throw: 'light', faint: 'medium', ouch: 'bad' };
const buzz = e => { if (!APP.haptic || (e.b && e.b !== s.held && e.k !== 'flung' && e.k !== 'faint' && e.k !== 'throw' && e.k !== 'grab') || (e.who && e.who !== 'you' && ['boing', 'launched', 'splat'].includes(e.k))) return; const k = e.k === 'land' ? (e.v > 9 ? 'medium' : '') : BUZZ[e.k]; if (k) APP.haptic(k); };
// In the app, free roam opens once you've been through enough stops. Once it's open it stays open.
const stopsDone = () => Object.keys(saved.best).length, shut = () => !!APP.roamAfter && stopsDone() < APP.roamAfter && !saved.world;
// The Whole Line, in the iPhone app: what's free, what isn't, and the card that sells it (wholeline.js)
let soldFrom = 'start'; const onTop = () => CARDS.find(c => !$(c).hidden) || 'menu', whole = makeLine({ store: APP.store, disk: (() => { try { return localStorage; } catch { return null; } })(),
  paint({ price, busy, say, what }) { if ($('line').hidden) { soldFrom = onTop(); show('line'); } $('lineLead').textContent = `${what === 'roam' ? 'Free roam is' : what === 'daily' ? 'The Daily Express is' : `Stop ${what + 1}, ${NAMES[what]}, is`} part of the Whole Line. The first ${FREE} stops are free.`; $('lineBuy').textContent = busy ? 'Talking to the App Store' : price ? `Buy it, ${price}` : 'Buy it'; $('lineBuy').disabled = $('lineRestore').disabled = busy; $('lineSay').textContent = say; },
  done(go) { snd.play('feat'); if (APP.haptic) APP.haptic('good'); show(soldFrom); go?.(); },
  changed() { roamSigns(); playSign(); if (!$('rooms').hidden) tiles(); } });
$('lineBuy').onclick = whole.buy; $('lineRestore').onclick = whole.restore; $('lineBack').onclick = () => { whole.close(); show(soldFrom); };
function roamSigns() { for (const id of ['roamBtn', 'roamBtn2']) { const b = $(id), sale = whole.locked('roam'); b.disabled = shut() && !sale; b.classList.toggle('shut', shut() || sale); (b.querySelector('span') || b).innerHTML = sale ? 'Free roam<small>In the Whole Line</small>' : shut() ? `Free roam<small>${stopsDone()} of ${APP.roamAfter} stops</small>` : 'Free roam'; } }
const ticket = inspector(document.getElementById("stub"));
function react() {
  for (const e of s.events) {
    if (!trial) { ticket.react(s, e, hands.calm); gunGag.hear(e, s.time); buzz(e); }
    e.at ??= e.b?.c || s.bodies.find(o => o.name === e.who)?.c || s.p.e; doris.hear(e); (S.LV.wide ? isles : dressed)?.poke(e); if (e.b?.it?.who && HEARD.has(e.k) && !earshot(e)) continue; // (somebody falling over on the next island is none of your business)
    window.__roomTest?.log?.push([+s.time.toFixed(2), e.k, e.which ?? '', ...s.p.e.map(v => +v.toFixed(1))].join(' '));
    const v = Math.min(1, (e.v || 0) / 18), box = e.who === 'block' || e.who === 'fake';
    if(e.k==='alarm' && earshot(e)){ snd.play('alarm'); poof(e.at,0xffd338,22); }
    if(e.k==='startled' && earshot(e)) say(e.who,'shot',true,e.b);
    if(e.k==='petals' && earshot(e)){
      poof(e.at,0xba5426,18); poof(e.at,e.color,20); snd.play('clunk',.65);
    }
    if(e.k==='static' && earshot(e)) snd.play('static',e.warp);
    if(e.k==='unpacked' && earshot(e)){ snd.play('squeak',1); poof(e.at,0xffdf36,12); }
    if(e.k==='spring' && earshot(e)) snd.play('boing',.6);
    if (e.k === 'unhook') snd.play(e.b.it.cargo === 'clock' ? 'ring' : 'click');
    if (e.k === 'launch') { snd.play('launch', e.which, set.gear.gun); feel.kick[e.which] = 1; feel.back = 1.5; feel.up = 1.5; feel.spinV = 26; kick = Math.max(kick, 3.5); const f = s.fly.find(f => f.which === e.which); if (f) { f.from = muzzle(e.which); puff(f.from, f.d, COLOR[e.which]); } }
    if (e.k === 'shoot') { const p = s.portals[e.which]; snd.play('shoot', e.which); snd.play('spray', e.which); if (S.openPair(s)) snd.play('slab', e.which); burst(p.c, p.n, p.r, p.u, COLOR[e.which]); }
    if (e.k === 'fizzle') { const why = dressed && e.why === 'flat' ? 'Paint only sticks to tile and concrete' : dressed && e.why === 'hall' ? 'Not on the train' : WHY[e.why]; if (why && (whys[e.why] = (whys[e.why] || 0) + 1) < 3) { shout = why; shoutT = 2.2; } snd.play('fizzle'); feel.jam = .3; if (e.at) puff(e.at, [0, 1, 0], 0x9aa3a0); $('cross').classList.add('no'); setTimeout(() => $('cross').classList.remove('no'), 180); }
    if (e.k === 'warp') snd.play('warp', v);
    if (e.k === 'bodywarp' && e.b.it?.cargo && e.b.trips > 3 && e.b.trips % 6) continue; // (a pot that falls through the same two doors forever. Once in a while is enough)
    if (e.k === 'bodywarp') { const wild = box && e.v > 15; if (!wild || (e.b.trips & 1)) snd.play('warp', wild ? .4 : 0); say(e.who, wild ? 'loop' : 'warp', false, e.b); }
    if (e.k === 'land') { snd.play('land', v); feel.dip = Math.min(1, v * 1.6); }
    if (e.b?.it?.small && ['thud', 'scuff', 'grab', 'unhook'].includes(e.k)) { const [name, n] = KNOCK[e.b.it.cargo] || KNOCK.any; if (e.k !== 'thud' || name !== 'squeak' || v > .25) snd.play(name, n ?? Math.max(.15, v)); if (e.k === 'thud' || e.k === 'scuff') continue; }
    if (e.k === 'thud') snd.play(e.who === 'cat' || e.who === 'carton' ? 'pat' : e.who === 'tiny' ? 'land' : 'thud', v);
    if (e.k === 'boing') { if (!e.box.pool) snd.play('boing', v); const b = e.who === 'you' ? null : s.bodies.find(o => o.name === e.who); poke(e, b ? b.c : s.p.e); if (!b) { kick += 4 + v * 8; feel.dip = 1; } }
    if (e.k === 'windup' || e.k === 'miss') snd.play(e.k); if (e.k === 'miss') say('flop', 'miss');
    if (e.k === 'slapped') { snd.play('slapped'); if (!e.who) { feel.dip = 1; kick += 15; } }
    if (e.k === 'tink') { snd.play('tink', Math.min(1, e.v / 12)); if (box) say(e.who, 'tink', false, e.b); if (e.box.need) { panes.forEach(m => m.k === e.box && m.hit(e.lamps)); for (let i = 0; i < e.lamps; i++) snd.play('lamp', i); shout = `${['No lamps', 'One lamp', 'Two lamps', 'Three lamps', 'Four lamps'][e.lamps]}. It takes five`; shoutT = 2.4; } }
    if (e.k === 'smash' && e.kind) { const box2 = e.kind === 'boxes'; snd.play(box2 ? 'crunch' : 'rip', v); rip(e.box, e.at, e.dir, e.v, box2 ? [0xc99a5b, 0xb98a4e, 0xd6aa6c] : undefined, box2 ? 2.2 : 1); if (e.who === 'you') { feel.dip = 1; if (e.kind !== 'sheet') { kick += 10; shout = pick(SAY.you.smash); shoutT = 1.6; } } else if (box) say(e.who, 'smash', true, e.b); }
    if (e.k === 'bang') { snd.play('bang', v); snd.play({ board: 'flaps', vend: 'vend', fuse: 'fuse' }[e.box.look]); feel.dip = 1; if (e.who === 'you') kick += 9; if (e.all) { snd.play('door'); wide = true; } poof(e.at, 0xffe9a8, 14); }
    if (e.k === 'half') { snd.play('bang', v * .7); snd.play('flaps'); if (e.who === 'you') { feel.dip = 1; kick += 7; } poof(e.at, 0xffe9a8, 9); }
    if (e.k === 'clunk') { snd.play('clunk', v); if (e.who === 'you') { shout = 'Harder. Take a run at it'; shoutT = 1.8; } } if (e.k === 'out') { poof(e.b.c, 0xfff3dc, 18); say(e.who, 'out', true, e.b); }
    if (e.k === 'smash' && !e.kind) { snd.play('smash'); shatter(e.box, e.at, e.dir, e.v); if (e.who === 'you') { feel.dip = 1; kick += 12; shout = pick(SAY.you.smash); shoutT = 1.8; } else if (box) say(e.who, 'smash', true, e.b); }
    if (e.k === 'slam') { snd.play('slam', Math.min(1, e.v / 18)); rides.forEach(m => m.q.at === e.at && m.hit()); poof(S.add(e.at, [0, .3, 0]), 0xe3cd9f, 12); }
    if (e.k === 'launched') { snd.play('boing', Math.min(1, e.v / 20)); if (!e.who) { feel.dip = 1; kick += 12; } else if (box) say(e.who, 'launched', true, e.b); }
    if (e.k === 'stand' && box) { snd.play('pat', .5); say(e.who, 'stand', false, e.b); }
    if (['creak', 'sprout', 'freeze', 'door2', 'slow', 'fast'].includes(e.k)) snd.play(e.k);
    if (e.k === 'poof') { snd.play('poof'); poof(e.at); }
    if (e.k === 'bump') { snd.play('bump'); feel.dip = 1; kick += 10; }
    if (e.k === 'grunt') snd.play('grunt');
    if (e.k === 'ouch') { snd.play('ouch'); shout = pick(SAY.you.ouch); shoutT = 1.7; for (let i = 0; i < 9 && live.length < 48; i++) live.push({ p: S.add(s.p.e, [(Math.random() - .5) * .6, -1, (Math.random() - .5) * .6]), v: [(Math.random() - .5) * 3, 2 + Math.random() * 5, (Math.random() - .5) * 3], t: 0, d: .6, k: new THREE.Color(i % 2 ? 0x59606a : 0xff8a3a) }); setTimeout(() => $('fade').classList.add('on'), 520); }
    if (e.k === 'back') { $('fade').classList.remove('on'); snd.play('land', .2); }
    if (e.k === 'splat') { snd.play('splat', v); feel.dip = 1; feel.jam = .22; }
    if (e.k === 'grab') { snd.play('grab'); say(e.who, 'grab', false, e.b); }
    if (e.k === 'drop') snd.play('drop');
    if (e.k === 'throw') { snd.play('throw'); say(e.who, 'thrown', true, e.b); }
    if (e.k === 'bonk') { snd.play('bonk'); if (e.b?.it?.small) { feel.dip = .6; shout = pick(SAY.you.bonk[e.b.it.cargo] || SAY.you.bonk.any); shoutT = 1.8; } if (box) say(e.who, 'bonk', true, e.b); }
    if (e.k === 'butt') { snd.play('butt'); feel.dip = 1; kick += 9; }
    if (e.k === 'faint') { snd.play('faint'); }
    if (['bleat', 'meow', 'purr', 'hop', 'nudge', 'twitch'].includes(e.k)) snd.play(e.k, e.n || 0);
    if (e.k === 'jump') snd.play(e.light ? 'float' : 'jump'); if (e.k === 'click') { snd.play('click'); feel.jam = .22; }
    if (e.k === 'kick') { snd.play('kick', e.left); feel.kick[0] = feel.kick[1] = 1; feel.back = 2.3; feel.up = 1.7; feel.spinV = 38; feel.dip = .5; kick = Math.max(kick, 7); blast(muzzle(0), e.d); } // (the ray gun in mid-air: it pushes back)
    if (e.k === 'card') snd.play('card', e.i); if (e.k === 'ding') snd.play('bell');
    if (e.k === 'say') { if (e.who === 'phone') snd.play('pickup'); say(e.who, e.mood, true, e.b, e.n); }
    if (e.k === 'padon') { snd.play('on'); if (e.all) { snd.play('door'); wide = true; } if (e.load === 'block' || e.load === 'fake') say(e.load, 'pad', false, e.b); }
    if (e.k === 'padoff') { snd.play('off'); if (wide) snd.play('door'); wide = false; }
    if (e.k === 'win') { taught(); bankWin(); const at = s, ride = dressed && !hands.calm ? 1900 : 700; snd.play(dressed ? 'depart' : 'win'); if (dressed) setTimeout(() => { if (s === at) snd.play('win'); }, ride - 300); setTimeout(() => { if (s === at) showWin(); }, dressed ? ride : 500); } // at a stop, the train takes you a little way first
    if (s.out) reactOut(e);
  }
  s.events.length = 0;
  if (s.p.ground && s.p.walk - stepped > 1.9) { stepped = s.p.walk; snd.play('step'); }
  const near = S.openPair(s) ? Math.max(...s.portals.map(p => 1 - Math.min(1, S.len(S.sub(p.c, s.p.e)) / 5))) : 0; snd.air(s.on ? 13 + S.len(s.p.v) * .5 : s.p.ground ? 0 : S.len(s.p.v), near); // (on the roof of the train there's always wind)
}

// ---------- flying ----------
// hands.js works out where you'll come down and how fast time runs. This draws the frame that waits for a portal there, and a dotted line to it
const flat = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
function showLanding() {
  const m = hands.mark, p = s.p; spot.visible = !!m; dots.count = 0; if (!m) return;
  const f = flat(p.v), n = [0, 1, 0], u = Math.abs(f[0]) > Math.abs(f[2]) ? [Math.sign(f[0]), 0, 0] : [0, 0, Math.sign(f[2]) || -1], path = m.land.path; ghost.visible = false;
  basis({ c: S.add(m.land.p, [0, .02, 0]), n, u, r: S.cross(u, n) }, 1 + Math.sin(time.value * 11) * .06, spot.matrix);
  let c = 0; for (let i = 3; i < path.length && c < 40; i += 2) if (S.len(S.sub(path[i], p.e)) > m.clear) { M4.makeRotationY(i + time.value * 2).setPosition(...path[i]); dots.setMatrixAt(c++, M4); }
  dots.count = c; dots.instanceMatrix.needsUpdate = true;
}
// embers off the hot floors
function embers(dt) {
  const hot = S.LV.hot; if (!hot.length || S.LV.wide || Math.random() >= dt * 14 || live.length >= 30) return;
  const h = hot[Math.random() * hot.length | 0], q = [0, 1, 2].map(i => i === 1 ? .05 : Math.max(h.min[i], Math.min(h.max[i], s.p.e[i] + (Math.random() - .5) * 14))); if (S.inSolid(S.add(q, [0, .1, 0]))) return;
  live.push({ p: q, v: [(Math.random() - .5) * .6, 3 + Math.random() * 1.6, (Math.random() - .5) * .6], t: 0, d: .7 + Math.random() * .4, k: new THREE.Color(Math.random() < .5 ? 0xffc04a : 0xff7a3a) });
}

// ---------- controls ----------
const inp = { x: 0, y: 0, dyaw: 0, dpitch: 0, jump: false }, keys = new Set(); let playing = false, stick = null, eyeP = null, trial = null; const fingers = new Map(); // everybody who's touching: the one that walks (stick), the one that looks (eyeP) and whoever else is resting on the glass
const rayFrom = (x, y) => { const v = new THREE.Vector3(x / vw * 2 - 1, 1 - y / vh * 2, .5).applyMatrix4(cams[0].projectionMatrixInverse).applyMatrix4(cams[0].matrixWorld).sub(V3(s.p.e)).normalize(); return [v.x, v.y, v.z]; };
// swing the gun to where you tapped
const swing = d => { const l = S.qRot(S.qConj(S.eyeQuat(s)), d); feel.tx = Math.max(-.55, Math.min(.55, Math.atan2(-l[0], -l[2]))); feel.ty = Math.max(-.5, Math.min(.6, Math.asin(l[1]))); feel.aim = .22; };
const fired = () => { feel.idle = 0; feel.twirl = 0; ghostT = 0; };
function fire(which) { if (playing && hands.fire(which) === 'shot') fired(); } // the Yellow and Pink buttons
function tapAt(x, y, p) { // p: the touch
  if (!playing) return; const r = hands.tap(rayFrom(x, y), p && p.trip === s.trips ? p.hit : null); if (r.did === 'shot') { swing(r.d); fired(); }
}
const touch = $('touch'), stickEl = $('stick'), knob = stickEl.firstElementChild;
// Looking around. A slow drag is exact. A quick swipe turns farther and coasts to a stop, so a quarter turn is one flick.
// LOOK: how far you turn for each point your finger moves at 1.0x. FAR: how much more a really quick swipe adds. COAST: seconds it takes to settle
const LOOK = .0056, FAR = 1.1, COAST = .075, owe = [0, 0], glide = [0, 0]; let tuning = false;
function look(e, p) {
  const dx = e.clientX - p.x, dy = e.clientY - p.y, gap = Math.max(1, e.timeStamp - p.at), q = 1 - Math.exp(-gap / 25);
  p.x = e.clientX; p.y = e.clientY; p.at = e.timeStamp; p.moved += Math.abs(dx) + Math.abs(dy); p.v += (Math.hypot(dx, dy) / gap * 1000 - p.v) * q; // finger speed, evened out
  if (p.moved < 3 && !p.button) return;
  const k = LOOK * set.sens * (set.boost ? 1 + FAR * Math.max(0, Math.min(1, (p.v - 300) / 1200)) : 1);
  [-dx * k, -dy * k * .9].forEach((a, i) => { owe[i] += a; p.w[i] += (a / gap * 1000 - p.w[i]) * q; });
}
function flick(p, now) { if (set.boost && now - p.at < 50) for (const i of [0, 1]) glide[i] = Math.max(-7, Math.min(7, p.w[i] * .25)); } // lifted off mid-swipe
const still = () => { owe.fill(0); glide.fill(0); };
// touches don't arrive in step with the picture, so spread each one over a couple of frames
function turnHead(dt) {
  const q = 1 - Math.exp(-dt * 45), c = Math.exp(-dt / COAST);
  for (const i of [0, 1]) { let d = owe[i] * q; owe[i] -= d; if (Math.abs(owe[i]) < 1e-4) { d += owe[i]; owe[i] = 0; } d += glide[i] * COAST * (1 - c); glide[i] *= c; if (Math.abs(glide[i]) < .02) glide[i] = 0; inp[i ? 'dpitch' : 'dyaw'] += d; }
}
function setStick(e) {
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), m = 46; stick.moved = Math.max(stick.moved, l);
  if (l > m) { stick.x += dx * (1 - m / l); stick.y += dy * (1 - m / l); dx *= m / l; dy *= m / l; place(stick.x, stick.y); }
  const g = Math.min(1, l / m), z = g < .16 ? 0 : (g - .16) / .84; inp.x = l ? dx / Math.min(l, m) * z : 0; inp.y = l ? -dy / Math.min(l, m) * z : 0; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
const place = (x, y) => { stickEl.style.left = x - 56 + 'px'; stickEl.style.bottom = 'auto'; stickEl.style.top = y - 56 + 'px'; };
const walkZone = e => !tuning && e.pointerType !== 'mouse' && (set.left ? e.clientX > vw * .55 : e.clientX < vw * .45) && e.clientY > vh * .3, walkWith = f => { stick = f; stickEl.classList.add('live'); place(f.x, f.y); };
function endStick() { stick = null; inp.x = inp.y = 0; stickEl.classList.remove('live'); stickEl.style.cssText = ''; knob.style.transform = ''; }
const finger = (e, button = false) => ({ id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, moved: 0, t: e.timeStamp, at: e.timeStamp, v: 0, w: [0, 0], button, mouse: e.pointerType === 'mouse', walks: !button && walkZone(e), hit: button || tuning ? null : S.look(s, s.p.e, rayFrom(e.clientX, e.clientY))?.p, trip: s.trips });
// One finger looks at a time: the last one that came down or moved. So a thumb resting on the glass, or one the phone forgot about, never holds your head still
const drop = f => { fingers.delete(f.id); if (f === stick) endStick(); if (f === eyeP) eyeP = [...fingers.values()].filter(o => o !== stick).pop() || null; }, handsOff = () => { endPull(); if (stick) endStick(); eyeP = null; fingers.clear(); };
touch.addEventListener('pointerdown', e => {
  wake(); if (dressing) { e.preventDefault(); eyeP = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: e.timeStamp }; return; } if (!playing && !tuning) return; e.preventDefault(); try { touch.setPointerCapture(e.pointerId); } catch {}
  const f = finger(e); fingers.set(f.id, f); if (f.walks && !stick) walkWith(f); else { still(); eyeP = f; }
});
// An iPhone can turn a touch into one of its own gestures and then never say that the finger left. Its list of touches knows better, so whoever isn't on it is gone
function headcount(e) {
  const on = [...e.touches], all = [...fingers.values()].filter(f => !f.mouse).reverse(), taken = new Set(all.map(f => f.touch)), had = stick; // (who is who: the touch closest to where he was last. The newest one picks first)
  for (const f of all) if (f.touch === undefined) { let d = Infinity; for (const t of on) { const q = Math.hypot(f.cx - t.clientX, f.cy - t.clientY); if (q < d && !taken.has(t.identifier)) { d = q; f.touch = t.identifier; } } taken.add(f.touch); }
  for (const f of all) if (!on.some(t => t.identifier === f.touch)) drop(f);
  if (had && !stick) { const f = [...fingers.values()].find(f => f.walks && f.moved < 12); if (f) { if (f === eyeP) eyeP = null; walkWith(f); } } // (he came down while the one before him was still walking)
}
for (const k of ['touchstart', 'touchend', 'touchcancel']) addEventListener(k, headcount, { capture: true, passive: true });
function move(e) { if (dressing) { if (eyeP && e.pointerId === eyeP.id) { const dx = e.clientX - eyeP.x, dy = e.clientY - eyeP.y; eyeP.x = e.clientX; eyeP.y = e.clientY; eyeP.moved += Math.abs(dx) + Math.abs(dy); if (eyeP.moved > 4) { locker.drag(dx, dy); $('gearTip').classList.add('done'); } } return; } const f = fingers.get(e.pointerId); if (!f) return; f.cx = e.clientX; f.cy = e.clientY; if (f === stick) return setStick(e); if (f !== eyeP && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 2) eyeP = f; if (f === eyeP) look(e, f); }
function up(e) {
  if (dressing) { if (eyeP && e.pointerId === eyeP.id) { const p = eyeP; eyeP = null; if (e.type === 'pointerup' && p.moved < 11 && e.timeStamp - p.t < 350) { const w = locker.next, k = locker.tap(); if (k) snd.play(k === 'shot' ? 'launch' : 'jump', w, set.gear.gun); if (k === 'flip') setTimeout(() => dressing && snd.play('land', .3), 830); } } return; }
  wake(); const now = e.timeStamp, quick = p => p && e.type === 'pointerup' && !p.button && now - p.t < 260 && p.moved < 11;
  const f = fingers.get(e.pointerId); if (!f) return; const looked = f === eyeP; drop(f); if (quick(f)) { if (!tuning) tapAt(f.x0, f.y0, f); } else if (looked) flick(f, now);
}
addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
const suction = $('suction');
let pullTimer, pulling, wasAttached;
function beginPull() {
  if (!playing || pulling) return;
  wasAttached = !!s.rope;
  if (!wasAttached && !latch(s)) { snd.play('click'); return; }
  if (!wasAttached) { snd.play('grab'); feel.back = 1; }
  pulling = s.rope;
  pullTimer = setTimeout(() => { if (pulling && s.rope === pulling) pulling.reel = true; }, 210);
}
function endPull(tap = false) {
  clearTimeout(pullTimer);
  if (pulling && s.rope === pulling) {
    if (tap && wasAttached && !pulling.reel) { s.rope = null; snd.play('throw'); }
    pulling.reel = false;
  }
  pulling = null;
}
suction.onpointerdown = e => { e.preventDefault(); wake(); suction.setPointerCapture(e.pointerId); beginPull(); };
suction.onpointerup = () => endPull(true);
suction.onpointercancel = suction.onlostpointercapture = () => endPull();
suction.onclick = e => { if (!e.detail) { beginPull(); endPull(true); } };
// the buttons act on touch-down, and you can keep dragging from them to look
for (const [id, act] of [['ba', () => fire(0)], ['bb', () => fire(1)], ['jump', () => { inp.jump = true; }], ['grab', () => S.grab(s)]]) {
  const b = $(id); b.addEventListener('pointerdown', e => {
    e.preventDefault(); wake(); if (!playing) return; act(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch {}
    const f = finger(e, true); fingers.set(f.id, f); if (!eyeP) { still(); eyeP = f; }
  }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => b.classList.remove('down'));
  b.addEventListener('click', e => { if (e.detail === 0) act(); }); for (const k of ['touchstart', 'touchmove']) b.addEventListener(k, e => e.preventDefault(), { passive: false }); // (or a swipe that starts on a button turns into one of the phone's own)
}
for (const k of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) touch.addEventListener(k, e => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.target.matches?.('input,select')) return; if (e.code === 'Escape') return dressing ? dress(false) : tuning ? tune(false) : playing ? pause() : !$('rooms').hidden || !$('settings').hidden || !$('feats').hidden || !$('daily').hidden || !$('club').hidden || !$('rail').hidden ? show(base) : s.won || $('menu').hidden ? 0 : go();
  if (!playing || e.repeat) return; keys.add(e.code); wake();
  if (e.code === 'Space') { e.preventDefault(); inp.jump = true; } if (e.code === 'KeyE') S.grab(s); if (e.code === 'Digit1' || e.code === 'KeyQ') fire(0); if (e.code === 'Digit2' || e.code === 'KeyR') fire(1);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); handsOff(); });

// ---------- screens ----------
const CARDS = ['start', 'menu', 'win', 'rooms', 'settings', 'feats', 'daily', 'club', 'rail', 'line'], hudEl = document.querySelector('.hud');
const show = id => {
  if (id) { snd.hush(); if (id !== 'win') resetSpeech(); } $('veil').hidden = !id; $('veil').classList.toggle('solid', !!id && id !== 'start' && id !== 'win'); for (const c of CARDS) $(c).hidden = c !== id;
  if (id) aimDoor.visible = false; document.body.classList.toggle('on', !id); playing = !id; hudEl.inert = !!id; still(); if (!id) return;
  handsOff(); keys.clear();
  if (id === 'daily' || id === 'start') refreshTitle();
  if (id === 'rooms') tiles();
  if (id === 'start' || id === 'menu') {
    base = id; sumUp(); roamSigns();
    if (id === 'start') { playSign(); requestAnimationFrame(curtain); }
  }
  if (id === 'settings') { snd.warm(); nameTrack(); }
  for (const w of document.querySelectorAll('.warn')) w.hidden = memory.ok; const h = $(id).querySelector('h1'); $('veil').setAttribute('aria-label', h.textContent); h.tabIndex = -1; h.focus({ preventScroll: true }); $('veil').scrollTop = 0; // a screen reader starts at the top of the card
};
const playSign = () => { $('play').innerHTML = 'Play<small></small>'; $('play').lastChild.textContent = `Stop ${saved.last + 1}, ${NAMES[saved.last]}`; }; // (Play takes you to the last stop you were at)
const sumUp = () => { const n = total(NAMES, saved); $('roomsBtn').innerHTML = 'All stops' + (n ? ` <small>${n} ${star(true)}</small>` : ''); };
let base = 'start'; // the screen that Back goes back to
let below = 0; // the first card shows the stop from where you'd stand, and not the shaft you're about to fall out of
const go = () => { wake(); if (below) { s.p.e[1] += below; below = 0; } show(null); last = 0; hands.resume(); if (!named) nameIt(); }; // (in mid-air, time starts slow)
const route = $('route');
for (const name of Object.keys(routes)) route.add(new Option(name, name));
function travelNote() {
  $('travelNote').textContent = route.value === 'Bloom Depot' ? 'Past Returns. Drop pots on the glowing target.' :
    route.value ? 'Follow the arrow to the next turn or ride.' : 'Choose a place to see its direction and distance.';
}
route.onchange = () => { if (s.out) pin(s,null); travelNote(); };
function setupRail() {
  const hint=$('railHint');
  $('transitBtn').onclick=()=>{
    const racing=s.out.club.race || s.out.run;
    hint.textContent=racing ? 'Taking a train ends your current race.' :
      s.held?.it?.lost || s.held?.name==='kevin' ? 'Your passenger will stay here. Use linked doors to travel together.' :
      s.held ? 'Tap a stop. Your luggage rides free.' : 'Tap a stop to travel instantly.';
    show('rail');
  };
  $('railBack').onclick=()=>show('menu');
  for(const [i,[label,color,stops]] of railLines.entries()){
    const section=document.createElement('section');
    section.style.setProperty('--rail',color);
    section.innerHTML='<h2><i>'+(i+1)+'</i>'+label+'</h2>';
    for(const [name,activity] of stops){
      const b=document.createElement('button');
      b.dataset.stop=name;
      b.innerHTML=name+'<small>'+activity+'</small>';
      b.onclick=()=>{
        if(!takeTrain(s,name)){
          hint.textContent='Platform blocked. Try another stop.';
          return;
        }
        route.value='';
        hands.start(s);
        bank(); save(); go();
        clearPlatform($('title'),bubbles,quiet,talkT);
        snd.play('ring',.6);
      };
      section.append(b);
    }
    $('lines').append(section);
  }
}
setupRail();
$('clubBtn').onclick=()=>{
  board(s,id=>{
    route.value=({flower:'Bloom Depot',luggage:'Baggage Returns',passenger:'Playground',chain:'Train'})[id] || '';
    travelNote();
    go();
  },()=>show('menu'));
  show('club');
};
const pause = () => { $('travel').hidden = room !== OUT; travelNote(); flightNotice(s.p); const out = room === OUT; $('mName').textContent = out ? 'Free roam' : `Stop ${room + 1}: ${LEVELS[room].name}`; goals($('mGoal')); $('again').textContent = out ? 'Take me home' : 'Start over'; $('roamBtn').hidden = out; $('todoBtn').hidden = !out; $('hintList').hidden = out; $('teach').hidden = out || !STEPS[S.LV.name] || !!coach.list; if (out) { bank(); save(); feats(); $('tell').hidden = true; } else tellHint(); show('menu'); };
// what you've done outside, and what's left to do
let folksUp = false; function feats() {
  const o = s.out, box = $('featList'), had = l => l.filter(f => o.feats.has(f[0])).length; box.textContent = ''; $('todoBtn').textContent = `To do: ${had(FEATS)} of ${FEATS.length}`; $('featSum').textContent = folksUp ? 'Twelve goofs live out here. Each of them is up to something' : `${homeCount(s)} of ${lostOnes(s).length} blocks home, ${o.pops.size} of ${WORLD.balloons.length} balloons popped`;
  for (const [id, name, l] of [['todoTab', 'To do', CHORES], ['folksTab', 'Folks', GAGS]]) { const t = $(id); t.textContent = `${name} ${had(l)}/${l.length}`; t.setAttribute('aria-selected', folksUp === (l === GAGS)); t.onclick = () => { folksUp = l === GAGS; feats(); }; }
  for (const [id, name, what] of folksUp ? GAGS : CHORES) { const li = document.createElement('li'), b = document.createElement('b'), i = document.createElement('span'), best = o.best[name]; li.className = o.feats.has(id) ? 'done' : ''; b.textContent = name; i.textContent = best ? `Best ${best.toFixed(1)} seconds` : what; li.append(b, i); box.append(li); }
}
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let told = 0;
const bank = () => { if (trial) return; if (room === OUT && s.out) saved.world = keep(s); }; // put away what's been done outside
const tellHint = () => { const h = LEVELS[room].hints; $('hintList').textContent = ''; h.slice(0, told).forEach(t => { const p = document.createElement('p'); p.textContent = t; $('hintList').append(p); }); $('tell').textContent = told ? 'Another hint' : 'Give me a hint'; $('tell').hidden = told >= h.length; };
const seenAt = {}; // when each place outside last had its name shown
let expressDay = null, split = null, ticks = -1;
function load(n, day = null) {
  expressDay = day;
  ticks = -1;
  $('watch').hidden = day===null;
  split = null;
  resetSpeech(); // walk into a room, or outside
  ticket.start(null); gunGag.reset();
  bank(); below = 0; pinned = Math.max(pinned, 2); room = n; if (n !== OUT && !trial && day===null) saved.last = n; s = n === OUT ? begin(S.newState(WORLD), saved.world) : S.newState(n); save(); s.flips = moves('flip'); s.steer = moves('steer'); s.floaty = set.floaty; s.plunger = set.gear.gun === 'plunger'; s.ray = set.gear.gun === 'zapper'; s.look = set.gear.look; hands.start(s); teach(); doris.start(n === OUT ? null : s); doris.fixed = !!saved.world?.feats?.includes('kevin'); guide = new Guide(); whys = {}; wide = false; shoutT = 0; $('fade').classList.remove('on'); buildRoom(); stock(); crew = null; stepped = 0; told = 0; ghostT = 0; kick = 0; trail.clear(); for (const b of bubbles.splice(0)) b.el.remove(); for (const k in quiet) delete quiet[k]; live = []; fittings(0); rehearse(); develop(); endStick(); hintNow = null; const L = S.LV; snd.far(L.fly || L.wide ? 1 : 0); snd.time(1); hear(); document.body.classList.toggle('out', !!L.wide); toasts.length = 0; toastT = 0; $('toast').classList.remove('on'); chips = ''; chipHome = null; nameIt();
}
// The first time anything gets drawn the phone has to put its shader together, and the picture stops for a moment. So a pair of doors, a shot and some
// flying paint get drawn once as you walk in, before anybody can see it. Fog and lamps change the shaders, so that's once for every kind of place
function develop() { // one good look around, for everything that shines
  if (!S.LV.wide) return dressed?.mirror?.prime(draw); if (!outEnv) { weaving(); air.pick(s.p.e, 0); isles.hide.all(); for (const m of mats) m.stencilRef = 0; for (const o of [trail.mesh, ghost, aimDoor, man, manPool.mesh]) o.visible = false; outEnv = roomLight(R, scene, [S.LV.start[0], S.LV.start[1] + 2.6, S.LV.start[2]], 400); man.visible = manPool.mesh.visible = true; } glowFrom(outEnv);
}
const ready = new Set(); function rehearse() {
  weaving(); film.start(); try { rehearseIn(); } finally { film.drop(); film.warm(); }
}
function rehearseIn() {
  R.compile(scene, lens); // (whatever this place has that nobody can see yet: a billboard behind you, the next door)
  const kind = S.LV.wide ? 'outside' : dressed ? 'stop' : 'room'; if (ready.has(kind)) return; ready.add(kind); R.compile(handScene, handCam); for (const c of cutScene) R.compile(c, lens);
  const up = s.p.e; s.p.e = [up[0], up[1] - (S.LV.drop || 0), up[2]]; // (some stops start you high up in a shaft. This is about the room)
  const f = S.norm(flat(S.forward(s))), n = S.mul(f, -1), u = [0, 1, 0], r = S.cross(u, n), at = (a, b) => S.add(s.p.e, S.add(S.mul(f, b), S.mul(r, a))), was = [s.portals, s.fly, live, depthMax];
  const guest = S.LV.wide && crowd && crowd.build('gil').b.g; if (guest) { guest.position.set(...at(0, 5)); scene.add(guest); } // (a goof has a shader of his own, and this one is partly made of glass)
  s.portals = [-.7, .7].map(a => ({ c: at(a, 2.4), n, u, r, t: 1 })); s.fly = [{ which: 0, t: .1, T: .3, d: f, from: at(0, 1), to: at(0, 3) }]; live = []; puff(at(0, 1), f, 0xffffff); moveBits(0); for (let i = 0; i < 4; i++) doors.live(s, .3); basis(s.portals[0], 1, ghost.matrix); ghost.visible = true;
  depthMax = 0; draw(); depthMax = was[3]; draw(); film.start(); cuts[0].material = noseMat; R.render(cutScene[0], cams[0]); // once with something in the way of both, once looking through them, and once with your nose at one
  if (guest) { scene.remove(guest); guest.position.set(0, 0, 0); } [s.portals, s.fly, live, depthMax] = was; s.p.e = up; ghost.visible = false; trail.clear(); moveBits(0); doors.live(s, 0);
}
const goals = el => { const nm = NAMES[room], got = room === OUT ? null : starsAt(nm, saved); el.hidden = !got?.[0]; if (el.hidden) return; el.innerHTML = goalText(nm).map((t, i) => `<span>${star(got[i + 1])}${t}</span>`).join(''); };
let named = false; function nameIt() { named = true; goals($('rGoal')); $('rName').textContent = S.LV.wide ? 'Free roam' : `${expressDay!==null?'Express · ':''}Stop ${room + 1}`; $('rWhat').textContent = S.LV.name; $('title').classList.toggle('low', !!S.LV.drop); $('title').classList.remove('go'); void $('title').offsetWidth; $('title').classList.add('go'); } // (low: where you fall in she's already talking)
const restart = () => { if (room === OUT) { pin(s,null); s.rope = null; bank(); s.p.e = [WORLD.start[0], WORLD.start[1] + T.eye, WORLD.start[2]]; s.p.v = [0, 0, 0]; s.p.yaw = WORLD.start[3]; s.p.pitch = 0; s.p.h = T.eye; s.p.tilt = [0, 0, 0, 1]; s.p.flip = s.p.safe = null; hands.start(s); } else load(room,expressDay); go(); }, walkOut = e => { wake(); if (whole.locked('roam')) return whole.gate('roam', () => show('start')); if (shut()) return show('rooms'); const b = e.currentTarget; if (isles) { load(OUT); return go(); } b.textContent = 'Opening the door'; b.disabled = true; setTimeout(() => { load(OUT); draw(); go(); b.textContent = 'Free roam'; b.disabled = false; }, 40); }; // the first time takes a moment
// the moment you finish it's stored, before the card comes up. Closing the game right then can't lose it
let had = [], bestT = 0, run = [0, 0]; // the stars and the best time you had before, and this run: seconds and doors. (The clock keeps going while the train leaves)
function bankWin() {
  const nm = LEVELS[room].name;
  bestT = saved.best[nm] ?? 0;
  run = [s.time, s.shots];
  if (expressDay!==null) split = punch(saved,expressDay,room,s.time,NAMES);
  had = bankRun(nm, saved, ...run);
  if (expressDay===null) saved.last = Math.min(LEVELS.length - 1, room + 1);
  save();
}
const open = () => LEVELS.map((l, i) => i).filter(i => !saved.best[LEVELS[i].name]); // rooms you haven't finished
// the three stars on the card. The new ones get sprayed on one at a time
const NAMES = LEVELS.map(l => l.name), star = on => `<svg class="s${on ? ' on' : ''}" viewBox="0 0 48 48" aria-hidden="true"><use href="#star"/></svg>`;
let sprays = []; function stars() {
  const nm = NAMES[room], now = starsAt(nm, saved), texts = card(nm, saved, ...run), box = $('got'); let k = 0; for (const t of sprays.splice(0)) clearTimeout(t); box.textContent = '';
  now.forEach((yes, i) => { const el = document.createElement('div'), old = yes && had[i]; el.innerHTML = star(old) + '<strong></strong><span></span>'; el.children[1].textContent = texts[i][0]; el.children[2].textContent = texts[i][1]; box.append(el); if (yes && !old) sprays.push(setTimeout(() => { el.firstChild.classList.add('on', 'new'); snd.play('star', i); }, 420 + 430 * k++)); });
  box.setAttribute('aria-label', `${count(now)} of 3 stars. ${texts.slice(1).map(t => t.join(', ')).join('. ')}`); $('replay').textContent = again(nm, saved);
}
function showWin() {
  receipt($('receipt'), room);
  const t = run[0], all = total(NAMES, saved), end = room + 1 >= LEVELS.length, left = open(), miss = $('missBtn'); miss.hidden = !end || !left.length; if (left.length) miss.textContent = `Go back to stop ${left[0] + 1}`;
  $('wHead').textContent = end && !left.length ? `All ${LEVELS.length} stops done` : `Stop ${room + 1} done`; stars(); $('wTop').textContent = `Top speed ${Math.round(s.top * 2.237)} mph${bestT && t < bestT ? '. Your best time so far' : ''}`;
  $('wNote').textContent = !end ? `Next stop: ${LEVELS[room + 1].name}${LEVELS[room + 1].who ? '. Good luck.' : ''}` : left.length ? `${LEVELS.length - left.length} of ${LEVELS.length} stops finished. ${left.length === 1 ? 'Only one left' : `${left.length} are still waiting for you`}: ${left.slice(0, 6).map(i => i + 1).join(', ')}${left.length > 6 ? ' and more' : ''}.` : all < LEVELS.length * 3 ? `That was every stop so far. ${LEVELS.length * 3 - all} stars are still out there, and so is a whole world.` : 'Every stop, every star. There is a whole world outside.';
  $('nextBtn').textContent = end ? 'Go outside' : 'Next stop'; $('dailyLink').hidden = !split;
  if (split) stampResult(expressDay,split,NAMES,t);
  show('win');
}
const sideways = () => matchMedia('(orientation:landscape) and (max-height:540px)').matches; // (the same question the styles ask)
function tiles() { const W = sideways() ? 9 : 5; $('sum').innerHTML = `${total(NAMES, saved)} of ${NAMES.length * 3} ${star(true)}`; for (const el of document.querySelectorAll('.tiles')) { el.textContent = ''; el.style.setProperty('--per', W); LEVELS.forEach((l, i) => { const b = document.createElement('button'), t = saved.best[l.name]; const up = Math.floor(i / W), back = up & 1, last = i === LEVELS.length - 1; b.className = 'tile' + (i === room ? ' at' : '') + (t ? ' done' : '') + (i ? '' : ' first') + (last ? back ? ' last back' : ' last' : i % W === W - 1 ? ' turn ' + (back ? 'l' : 'r') : '') + (i && i % W === 0 ? ' from ' + (back ? 'r' : 'l') : ''); b.style.gridArea = `${up + 1}/${back ? W - i % W : i % W + 1}`; const got = starsAt(l.name, saved); b.innerHTML = `<b></b><em>${t ? got.map(star).join('') : ''}</em><i></i>`; b.children[0].textContent = i + 1; b.children[2].textContent = t ? clock(t) : 'new'; b.setAttribute('aria-label', `Stop ${i + 1}, ${l.name}. ${t ? `Best time ${clock(t)}, ${count(got)} of 3 stars` : 'Not finished yet'}`); if (i === room) b.setAttribute('aria-current', 'true'); if (whole.locked(i)) { b.classList.add('paid'); b.children[2].innerHTML = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 7h10v8H3zM5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>'; b.setAttribute('aria-label', `Stop ${i + 1}, ${l.name}. Part of the Whole Line`); } b.onclick = () => whole.gate(i, () => { load(i); go(); }); el.append(b); }); } }
const ride = (n, day) => { load(n, day); go(); };
const refreshTitle = departures(NAMES,saved,ride);
$('dailyBtn').onclick = () => whole.gate('daily', () => show('daily'));
$('dailyLink').onclick = () => show(split?.count===3 || serviceDay()!==expressDay ? 'start' : 'daily');
$('dailyBack').onclick = $('homeBtn').onclick = () => show('start');
$('play').onclick = () => whole.gate(saved.last, () => {
  if (room!==saved.last || expressDay!==null || s.won) load(saved.last);
  go();
});
$('resume').onclick = go; $('again').onclick = restart; $('replay').onclick = restart; $('menuBtn').onclick = pause; $('missBtn').onclick = () => { const left = open(), to = left.find(i => !whole.locked(i)) ?? left[0] ?? 0; whole.gate(to, () => { load(to); go(); }); };
$('nextBtn').onclick = e => {
  if (split) {
    const next = split.times.indexOf(0);
    if (next===-1 || serviceDay()!==expressDay) return show('daily');
    return ride(split.stops[next],expressDay);
  }
  if (room + 1 >= LEVELS.length) return walkOut(e);
  const to = room + 1; whole.gate(to, () => { load(to); go(); });
};
$('roamBtn').onclick = $('roamBtn2').onclick = walkOut; $('callBtn').onclick = () => { wake(); if (playing && s.out) call(s); };
$('tell').onclick = () => { told++; tellHint(); }; $('teach').onclick = () => { teach(true); go(); };
for (const [id, to] of [['roomsBtn', 'rooms'], ['roomsBtn2', 'rooms'], ['setBtn', 'settings'], ['setBtn2', 'settings'], ['todoBtn', 'feats']]) $(id).onclick = () => { wake(); show(to); }; $('roomsBack').onclick = $('setBack').onclick = $('featsBack').onclick = () => show(base); $('roamBtn').hidden = $('roamBtn2').hidden = false;
// your gear: pick a gun and an outfit, and paint them
let locker = null, dressing = false, rack = 'gun', cameFrom = 'menu';
function dress(on, from) {
  if (on) { cameFrom = from; dressing = true; gunGlow(shine); locker ??= makeLocker(R, shine, film); locker.wear(outfit()); $('veil').hidden = true; $('gearBar').hidden = $('gearTip').hidden = false; $('gearTip').classList.remove('done'); handsOff(); racks(rack); }
  else { dressing = false; gunGlow(roomEnv || shine); $('gearBar').hidden = $('gearTip').hidden = true; handsOff(); wear(); save(); for (const m of mats) m.stencilRef = 0; show(cameFrom); }
}
function racks(which) {
  rack = which; locker.show(which); const G = set.gear, isGun = which === 'gun', list = isGun ? GUNS : LOOKS, at = isGun ? G.gun : G.look; for (const [id, on] of [['tabGun', isGun], ['tabYou', !isGun]]) $(id).ariaSelected = on;
  const pick = f => { f(); locker.wear(outfit()); save(); racks(which); }, own = (box, items, now, paint, put) => { box.textContent = ''; items.forEach((it, i) => { const b = document.createElement('button'); b.className = 'dot'; b.role = 'radio'; b.ariaChecked = i === now; b.ariaLabel = it[0]; b.style.setProperty('--c', '#' + it[1].toString(16).padStart(6, '0')); b.onclick = () => pick(() => put(i)); box.append(b); }); };
  $('gearTip').textContent = at === 'plunger' ? 'Free roam · Tap Stick to swing. Hold to reel.' : 'Drag to turn. Tap to try it';
  const row = $('styles'), had = row.classList.contains('faces') && !isGun; row.classList.toggle('faces', !isGun);
  if (had) for (const b of row.children) { const on = b.dataset.id === at; b.ariaPressed = on; if (on && b.firstChild.ink !== facing(at)) b.firstChild.ink = ''; } // (they stay where you swiped them)
  else { row.textContent = ''; for (const it of list) { const b = document.createElement('button'); if (isGun) { b.className = 'chip'; b.textContent = it.name; } else { b.className = 'face'; b.dataset.id = it.id; b.ariaLabel = it.name; const c = document.createElement('canvas'); c.width = 132; c.height = 160; c.ink = ''; b.append(c); } b.ariaPressed = it.id === at; b.onclick = () => pick(() => { if (isGun) G.gun = it.id; else G.look = it.id; }); row.append(b); } }
  const w = $('who'), me = worn(); w.hidden = isGun; if (!isGun) { w.children[0].textContent = me.name; w.children[1].textContent = me.say || ''; w.children[2].textContent = me.does || ''; const b = row.querySelector('[aria-pressed=true]'); if (b) { const x = b.offsetLeft - row.offsetLeft, W = row.clientWidth; if (!had || x < row.scrollLeft + 10 || x + 76 > row.scrollLeft + W) row.scrollTo({ left: x - (W - 66) / 2, behavior: had && !calm.matches ? 'smooth' : 'auto' }); } }
  const palette = PAINT.slice(0,regularPaint.length + prizes.filter(p=>p.tickets<=earned(saved)).length);
  if (saved.world?.album?.stamps?.secret) palette.push(souvenir);
  const inkId = i=>PAINT.indexOf(palette[i]);
  const roll = n => Math.random() * n | 0; $('any').onclick = () => pick(() => { if (isGun) { G.gun = GUNS[roll(GUNS.length)].id; G.paint[G.gun] = inkId(roll(palette.length)); } else { G.look = LOOKS[roll(LOOKS.length)].id; if (worn().hex && Math.random() < .5) delete G.suit[G.look]; else G.suit[G.look] = inkId(roll(palette.length)); } });
  const first = !isGun && me.hex ? [['His own color', me.hex]] : []; own($('colors'), [...first, ...palette], palette.indexOf(PAINT[isGun ? gunInk() : suitInk()]) + first.length, 0, i => { if (isGun) G.paint[G.gun] = inkId(i); else if (first.length && !i) delete G.suit[G.look]; else G.suit[G.look] = inkId(i - first.length); }); own($('skins'), SKIN.map((c, i) => ['Skin tone ' + (i + 1), c]), G.skin, 0, i => { G.skin = i; }); $('skins').hidden = isGun || !me.face;
}
// one face for each picture we draw, until everybody has his. They wear the color you gave them
const facing = id => `${id} ${set.gear.suit[id] ?? 'own'} ${set.gear.skin}`;
function portraits() { if (rack !== 'you') return; for (const b of $('styles').children) { const c = b.firstChild, id = b.dataset.id, ink = facing(id); if (c.ink === ink) continue; c.ink = ink; const l = LOOKS.find(l => l.id === id); locker.portrait(c, id, PAINT[set.gear.suit[id] ?? l.own]?.[1] ?? l.hex, SKIN[set.gear.skin]); return; } }
$('tabGun').onclick = () => racks('gun'); $('tabYou').onclick = () => racks('you'); $('gearDone').onclick = () => dress(false); $('gearBtn').onclick = () => dress(true, 'menu'); $('gearBtn2').onclick = () => dress(true, 'start');

// look speed, set while you look around the room you're in
function tune(on) { tuning = on; $('lookBar').hidden = !on; document.body.classList.toggle('tune', on); handsOff(); still(); hudEl.inert = !on; if (on) { $('veil').hidden = true; ghost.visible = false; $('lookDone').focus({ preventScroll: true }); } else show('settings'); }
function sens(v) { set.sens = Math.round(Math.max(.4, Math.min(3, v)) * 10) / 10; $('sens').value = set.sens; $('sensV').textContent = $('lookV').textContent = set.sens.toFixed(1) + 'x'; }
$('lookBtn').onclick = () => tune(true); $('lookDone').onclick = () => tune(false); $('slower').onclick = () => { sens(set.sens - .1); save(); }; $('faster').onclick = () => { sens(set.sens + .1); save(); };
$('boost').checked = set.boost; $('boost').onchange = e => { set.boost = e.target.checked; save(); }; sens(set.sens);
$('fancy').checked = set.fancy; $('fancy').onchange = e => { set.fancy = e.target.checked; save(); prI = top(); pinned = Math.max(pinned, 2); resize(); }; $('floaty').checked = set.floaty; $('floaty').onchange = e => { set.floaty = s.floaty = e.target.checked; save(); }; $('tapWall').checked = set.tapWall; $('doris').checked = set.doris; $('doris').onchange = e => { set.doris = doris.on = e.target.checked; if (!doris.on) doris.now = doris.next = null; save(); };
// what moves by itself. Until you touch a switch it does what the phone's Reduce Motion setting says
const motion = () => { s.flips = moves('flip'); hands.steer = s.steer = moves('steer'); hands.calm = !moves('sway'); for (const k of MOTION) $(k).checked = moves(k); };
for (const k of MOTION) $(k).onchange = e => { set[k] = e.target.checked; motion(); save(); }; calm.addEventListener?.('change', motion); motion();
const howTo = () => { $('how').textContent = `${set.left ? 'Right thumb walks, left thumb looks.' : 'Left thumb walks, right thumb looks.'}${set.tapWall ? ' A tap on a wall shoots.' : ''}`; };
const side = () => { document.body.classList.toggle('left', set.left); howTo(); if (stick) endStick(); }; $('left').checked = set.left; $('left').onchange = e => { set.left = coach.left = e.target.checked; side(); save(); }; side();
$('sens').oninput = e => { sens(+e.target.value); save(); }; $('tapWall').onchange = e => { set.tapWall = hands.touch = coach.tap = e.target.checked; howTo(); save(); };
$('voice').value = set.voice; $('voice').oninput = e => { set.voice = +e.target.value; speech.stop(); save(); };
$('voice').onchange = () => { wake(); speech.play(sample.split('|')); }; // (let go of the slider and she says something, so you can tell how loud that is)
$('subtitles').checked = set.subtitles; $('subtitles').onchange = e => { set.subtitles = e.target.checked; save(); };
$('vol').value = set.vol; $('vol').oninput = e => { set.vol = +e.target.value; snd.volume(set.vol); speech.stop(); save(); }; $('vol').onchange = () => { wake(); snd.play('launch', 0, set.gear.gun); setTimeout(() => snd.play('shoot', 0), 160); };
$('mus').value = set.music; $('mus').oninput = e => { set.music = +e.target.value; wake(); snd.music(set.music); nameTrack(); save(); };

// what you hear while nothing happens: drips, trains and rats at the stops, music outside and only there.
// Left on shuffle the track changes every time you go out, and every few minutes
const MIX = ['whale', 'drift', 'light', 'choir', 'ice', 'dark']; let song = '', songT = 0;
const hear = () => { snd.scene(room === OUT ? null : Math.floor(room / 5), room !== OUT && S.LV.air.reduce((a, b) => a + (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]), 0) > 5000); dj(room === OUT); };
function dj(next = false) {
  let id = set.track; if (id === 'shuffle') id = MIX.includes(song) && !next ? song : MIX[(MIX.indexOf(song) + 1) % MIX.length];
  if (id !== song) { song = id; songT = 0; snd.track(id); } nameTrack();
}
const nameTrack = () => {
  const n = TRACKS.find(t => t.id === song)?.name || '', o = $('trackV'), soon = room === OUT && set.music > 0 && ac() && !snd.band; o.textContent = set.track === 'shuffle' ? 'Shuffle' : n;
  if (soon || (set.track === 'shuffle' && room === OUT)) { const i = document.createElement('small'); i.textContent = soon ? 'Getting ready' : n; o.append(i); } if (soon && !$('settings').hidden) setTimeout(nameTrack, 250);
};
const ac = () => snd.awake; // has the phone let us make a sound yet?
function flip(k) { const all = ['shuffle', ...TRACKS.map(t => t.id)]; set.track = all[(all.indexOf(set.track) + k + all.length) % all.length]; wake(); dj(); save(); }
$('trackL').onclick = () => flip(-1); $('trackR').onclick = () => flip(1); if (set.track !== 'shuffle' && !TRACKS.some(t => t.id === set.track)) set.track = 'shuffle';

for (let i = 0; i < T.kicks; i++) $("puffs").append(document.createElement("i"));
let hintNow = null, ghostT = 0, heldT = 0, puffs = -1;
function hud(dt) {
  if (expressDay!==null && ticks!==Math.floor(s.time*10)) {
    ticks = Math.floor(s.time*10);
    $('watch').textContent = (ticks/10).toFixed(1)+'s';
  }
  suction.hidden = !s.plunger || !s.out || !!s.out.run || !!s.held;
  const label = s.rope ? (s.rope.reel ? 'Reeling' : 'Let go') : 'Stick';
  if (suction.textContent !== label) suction.textContent = label;
  const can = S.canGrab(s), b = $('grab'); b.classList.toggle('show', !!(s.held || can)); const w = s.held ? 'Drop' : 'Grab'; if (b.textContent !== w) b.textContent = w;
  document.body.classList.toggle('hold', !!s.held); const y = s.held ? 'Throw' : 'Yellow'; if ($('ba').textContent !== y) $('ba').textContent = y;
  $('cross').classList.toggle('k', !!hands.next);
  shoutT -= dt; const L = S.LV; if (L.wide) tally(dt); const i = L.wide ? -1 : !room ? (s.trips ? 3 : s.portals[0] && s.portals[1] ? 2 : s.shots ? 1 : 0) : s.time < 2.4 ? -1 : Math.floor((s.time - 2.4) / 6.5), h = shoutT > 0 ? shout : L.wide ? guide.line(s, hands, dt) : s.held && s.time < 200 && (heldT += dt) < 5 ? (set.tapWall ? 'Tap to throw. Drop sets it down' : 'Drop sets it down. Throw does what it says') : L.say[i] || (s.time > 75 && s.time < 83 && !s.won ? 'Stuck? There are hints in the menu' : '');
  const say2 = coach.list && !(shoutT > 0) ? '' : h; if (say2 !== hintNow) { hintNow = say2; $('hint').textContent = say2; $('hint').style.visibility = say2 ? 'visible' : 'hidden'; layT = 1; } showCoach(dt); showDoris(); const hot = onIt ? coach.which : L.fly && s.flying && hands.mark ? hands.next : -1; $('ba').classList.toggle('now', hot === 0); $('bb').classList.toggle('now', hot === 1); // (this one, now)
  { const n = S.kicking(s) ? s.kicks : -1, el = $('puffs'); if (n !== puffs) { puffs = n; el.hidden = n < 0; [...el.children].forEach((d, i) => d.classList.toggle('off', i >= n)); } } // (how many kicks the ray gun has left)
  if ((ghostT -= dt) <= 0) { // where would a shot at the middle of the screen land?
    ghostT = .09; const a = S.aim(s, hands.next, s.p.e, S.forward(s)); ghost.visible = !!a.spot && a.hit.dist > .6 && !s.held && !spot.visible && !S.kicking(s); if (L.fly && a.hit) hands.next = hands.colorFor(a.hit.n); if (a.spot) { basis(a.spot, 1, ghost.matrix); ghost.material.color.setHex(COLOR[hands.next]); }
  }
}

// the coach: a card with one thing to do, a finger that shows how, and something pointing at where
const aimV = new THREE.Vector4(), aimDoor = new THREE.Mesh(ghost.geometry, ghost.material.clone()); aimDoor.material.onBeforeCompile = ghost.material.onBeforeCompile; st(aimDoor.material); aimDoor.matrixAutoUpdate = false; aimDoor.renderOrder = 8; aimDoor.visible = false; scene.add(aimDoor); let coachAt = '', aimT = 0, layT = 0, onIt = false; // onIt: the shot you're lined up for is the one the coach wants
function onScreen(p) { aimV.set(...p, 1).applyMatrix4(cams[0].matrixWorldInverse); const back = aimV.z > 0; aimV.applyMatrix4(cams[0].projectionMatrix); const w = Math.abs(aimV.w || 1); return { x: aimV.x / w * vw / 2, y: -aimV.y / w * vh / 2, back }; } // from the middle, in points
function showCoach(dt) {
  const n = shoutT > 0 || s.time < 2.2 ? null : coach.now, card = $('coach'), key = n ? n.step + n.text : ''; if (key !== coachAt) { coachAt = key; card.hidden = !n; if (n) { card.firstElementChild.replaceChildren(...n.text.split(/\b(Yellow|Pink)\b/).map(w => { if (w !== 'Yellow' && w !== 'Pink') return w; const i = document.createElement('i'); i.className = i.textContent = w; return i; })); snd.play('pat', .3); } layT = 1; }
  const arrow = $('aim'), hand = $('finger'), side = [vw * (set.left ? .27 : .73), vh * .5], by = !set.tapWall; let show = '', at = null; if (n) { const b = id => { const r = $(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    if (n.do === 'look') { show = 'look'; at = side; } else if (n.do === 'walk') { show = 'walk'; at = b('stick'); } else if (n.do === 'drop' && s.held && (!n.at || Math.hypot(n.at[0] - s.p.e[0], n.at[2] - s.p.e[2]) < 1.9)) { show = 'tap'; at = b('grab'); }
    else if (by && n.do === 'door' && onIt) { show = 'tap'; at = b(n.which ? 'bb' : 'ba'); } else if (by && n.do === 'grab' && S.canGrab(s)) { show = 'tap'; at = b('grab'); } }
  const p = n?.at && !at ? onScreen(n.at) : null, taps = !by && n && (n.do === 'door' || n.do === 'grab'); let off = false; if (p) { const X = vw / 2 - 34, top = vh / 2 - 130, low = vh / 2 - (vh > 500 ? 190 : 60); off = p.back || Math.abs(p.x) > X || -p.y > top || p.y > low; if (p.back) { p.x = -p.x || 1; p.y = -p.y; } if (off) { const k = 1 / Math.max(Math.abs(p.x) / X, p.y < 0 ? -p.y / top : p.y / low, 1e-3); p.x *= k; p.y *= k; } if (taps && !off) { show = 'tap'; at = [vw / 2 + p.x, vh / 2 + p.y]; } if (by && n.do === 'door' && off) { show = 'look'; at = side; } }
  const gone = !p || (taps && !off); if (arrow.hidden !== gone) arrow.hidden = gone; if (!gone) { arrow.classList.toggle('off', off); arrow.style.transform = `translate(${vw / 2 + p.x}px,${vh / 2 + p.y}px) rotate(${off ? Math.atan2(-p.x, p.y) : 0}rad)`; }
  if (hand.dataset.how !== show) { hand.dataset.how = show; hand.toggleAttribute('hidden', !show); hand.setAttribute('class', show); } if (at) hand.style.transform = `translate(${at[0]}px,${at[1]}px)`;
  if ((aimT -= dt) <= 0) { aimT = .15; let spot = null; onIt = false; if (by && n?.do === 'door') { hands.next = n.which; onIt = coach.fits(S.aim(s, n.which, s.p.e, S.forward(s)).spot); } if (n?.do === 'door' && n.at) { const d = S.sub(n.at, s.p.e), a = S.aim(s, hands.next, s.p.e, S.norm(d)); if (a.spot && S.len(S.sub(a.spot.c, n.at)) < 1.4) spot = a.spot; } aimDoor.visible = !!spot; if (spot) { basis(spot, 1, aimDoor.matrix); aimDoor.material.color.setHex(COLOR[hands.next]); } } if (aimDoor.visible) aimDoor.material.opacity = .55 + .4 * Math.sin(time.value * 5);
}
$('skip').onclick = () => { wake(); taught(); aimDoor.visible = false; };
// Hold the current announcement until the audio finishes. If the device
// declines speech, put the original readable timing back immediately.
let dorisAt = '', spoken = null;
function resetSpeech() {
  speech.stop();
  spoken = null;
  dorisAt = '';
  $('pa').classList.remove('on');
}
function showDoris() {
  const line = doris.on && doris.now;
  if (!line) {
    // The bag contradicts the announcement only after the last word.
    if (spoken?.k === 'drop' && spoken.halves.map(h => h.text).join('|') === sample && !trial && !s.won) {
      ticket.react(s, { k: 'baggage' }, hands.calm);
    }
    if (spoken) resetSpeech();
    return;
  }
  if (line !== spoken) {
    spoken = line;
    layT = 1;
    snd.play('pa');
    const H = line.halves;
    line.original ??= { T: line.T, at: H.map(h => h.at) };
    line.t = .001;
    line.T = Infinity;
    H.forEach(h => h.at = Infinity); // (each half shows up with its first word)
    line.captions = set.subtitles;
    speech.play(H.map(h => h.text), {
      chime: true,
      part: i => { H[i].at = line.t; },
      fallback: () => {
        line.captions = true;
        line.t = .001;
        H.forEach((h, i) => h.at = line.original.at[i]);
        line.T = line.original.T;
      },
      done: () => { if (!Number.isFinite(line.T)) line.T = Math.max(line.t,
        ...H.map(h=>h.at+h.text.length/captionSpeed)) + .6; }
    });
  }
  if (!line.captions) { $('pa').classList.remove('on'); dorisAt = ''; return; }
  if (layT && dorisAt) { layT = 0; const under = !$('coach').hidden ? $('coach') : hintNow ? $('hint') : null; $('pa').style.top = Math.max((vh > 500 ? 70 : 14) + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--st')) || 0), under ? under.getBoundingClientRect().bottom + 13 : 0) + 'px'; } // (under whatever else is up there)
  const rows = doris.captionRows, t = rows.join(' ').trimEnd(), el = $('pa');
  if (t === dorisAt) return;
  dorisAt = t;
  el.classList.toggle('on', !!t);
  rows.forEach((row, i) => { el.children[i + 1].textContent = row; });
}
// outside: which way home is, while you're carrying somebody. On the screen if you can see it, at the edge if you can't
const wayV = new THREE.Vector4(), wayOn = {}; let wayAt = '';
function showWay() {
  const kev = s.held?.name === 'kevin', lost = !!s.held?.it?.lost;
  const race=s.out.club.race;
  const el = $('way'), e = s.p.e, name = race ? (race.next===0?'Start':race.next===raceGates.length-1?'Finish':'Gate '+race.next) : kev ? 'Escalator' : lost ? 'Home' : route.value;
  if (!name || (!race && s.crossing)) { el.hidden = true; return; }
  const leg = race ? null : guidance(name,e,wayOn);
  const target = race ? raceGates[race.next] : leg.target;
  const far = leg ? leg.metres : Math.hypot(e[0]-target[0], e[1]-target[1], e[2]-target[2]);
  el.hidden = race ? far < 1.8 : guide.hideArrow(s,far);
  if (el.hidden) return;
  wayV.set(...target, 1).applyMatrix4(cams[0].matrixWorldInverse); const back = wayV.z > 0; wayV.applyMatrix4(cams[0].projectionMatrix);
  // Vector4 still holds clip coordinates. A point behind us must keep its left/right sign.
  const k0 = .5 / Math.max(.001, Math.abs(wayV.w)), x = wayV.x * k0 * vw, y = back ? Math.min(-vh*.1, wayV.y*k0*vh) : wayV.y*k0*vh;
  const {dx,dy,angle}=arrowPosition(vw,vh,!suction.hidden,x,y,back);
  const t = `${name} ${Math.round(far)} m`;
  if (t !== wayAt) { wayAt = t; el.lastElementChild.textContent = t; }
  el.firstElementChild.style.transform = `rotate(${angle}rad)`;
  el.style.transform = `translate(${vw/2+dx}px,${vh/2-dy}px) translate(-50%,-50%)`;
}
let chips = '', toastT = 0, chipHome = null, keepT = 0, kept = ''; const toasts = [];
function tally(dt) {
  if ((keepT += dt) > 10) { keepT = 0; const w = JSON.stringify(keep(s)); if (w !== kept) { kept = w; bank(); save(); } } // every ten seconds, in case the phone shuts us down without a word
  const t = homeCount(s) + '/' + lostOnes(s).length + ' ' + s.out.pops.size + '/' + WORLD.balloons.length; if (t !== chips) { chips = t; const [a, b] = t.split(' '); $('tB').textContent = a; $('tP').textContent = b; }
  const at = homePortal(s); if (at !== chipHome) { chipHome = at; const c = $('tH'); c.setAttribute('aria-label', at < 0 ? 'No door at home' : `${COLORS[at]} door at home`); c.firstElementChild.className = 'io' + (at < 0 ? '' : ' ' + 'ab'[at]); $('tHt').textContent = at < 0 ? 'None at home' : 'At home'; }
  showWay(); $('callBtn').classList.toggle('busy', s.out.call > 0); if ((toastT -= dt) <= 0) { const n = toasts.shift(); $('toast').classList.toggle('on', !!n); if (n) { toastT = 3.6; $('toast').children[0].textContent = n[0]; $('toast').children[1].textContent = n[1]; snd.play(n[2] || 'feat'); } else toastT = 0; }
}

// ---------- the clock ----------
let last = 0, fN = 0, fT = 0, slow = 0, fast = 0, hold = 6;
function tick(dt) {
  const k = c => keys.has(c) ? 1 : 0, kx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), ky = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
  turnHead(dt);
  if (tuning) { s.p.yaw += inp.dyaw; s.p.pitch = Math.max(-1.5, Math.min(1.5, s.p.pitch + inp.dpitch)); moveGun(dt); inp.dyaw = inp.dpitch = 0; return; } // setting the look speed: the room holds still, only your head moves
  hands.frame(dt, { x: stick ? inp.x : kx, y: stick ? inp.y : ky, dyaw: inp.dyaw, dpitch: inp.dpitch, jump: inp.jump }, !!eyeP); snd.time(hands.speed); if (S.LV.wide && (songT += dt) > 380) dj(true);
  coach.frame(dt, Math.abs(inp.dyaw) + Math.abs(inp.dpitch)); doris.tick(dt, { busy: !!coach.now, moving: !!stick || !!eyeP || kx || ky || !s.p.ground }); showLanding(); embers(dt); react(); moveGun(dt); fittings(dt); hud(dt); moveBubbles(dt); inp.dyaw = inp.dpitch = 0; inp.jump = false;
  const sp = S.len(s.p.v), want = hands.speed < .8 ? -5 : Math.max(0, Math.min(12, (sp - 6) * .8)); kick = hands.calm ? 0 : kick + (want - kick) * Math.min(1, dt * 7);
}
let was = 0, useless = 0, pinned = 0, worst = 0, busy = 0, idle = 0, skip = 0; // busy: how long our own work took, out of the 16.7 ms there are for one picture
function pace(ms) { // drop sharpness if the phone can't keep up, and bring it back when it can
  fN++; fT += ms; worst = Math.max(worst, ms); if (fT < 1000) return; const fps = fN * 1000 / fT; $('fps').textContent = `${Math.round(fps)} fps · ${(busy / fN).toFixed(1)} ms` + (worst > 45 ? ' · hitch ' + Math.round(worst) : '') + (prI > 1 ? ' · ' + PR[prI] + 'x' : prI > top() ? ' · no lens' : ''); fN = fT = busy = worst = 0;
  if (pinned > 0) { pinned--; return; }
  if (was) { useless = fps < was * 1.07 ? useless + 1 : 0; was = 0; if (useless >= 2) { useless = 0; prI = top(); depthMax = S.LV.wide ? 3 : 4; pinned = 90; resize(); return; } } // blurrier didn't make it faster, so the picture isn't what's slow
  if (fps < 50) { fast = 0; if (++slow >= (prI > top() ? 2 : 1)) { slow = 0; if (prI < PR.length - 1) { was = fps; prI = Math.min(PR.length - 1, prI + (fps < 36 ? 2 : 1)); hold = Math.min(60, hold * 2); resize(); } else depthMax = Math.max(2, depthMax - 1); } }
  else { slow = 0; if (fps > 57 && prI > top() && ++fast >= hold) { fast = 0; prI--; resize(); } }
}
// the speed test (speed.js): tap the counter. While it runs nothing gets saved
let speedSecs = 2.5; const ask = (text, yes, no) => { $('speedT').textContent = text; $('speedGo').textContent = yes; $('speedNo').textContent = no; $('speedL').hidden = yes === 'Start'; $('speed').hidden = false; };
$('fps').onclick = () => { if (trial || !playing) return; pause(); ask(room === OUT ? 'Speed test: about 35 seconds, hands off. It turns parts of the game off, one at a time, to see what slows your phone down.' : 'Speed test: about 25 seconds, hands off. It looks around in all five stops of this line and writes down how fast each one is.', 'Start', 'Not now'); };
$('speedNo').onclick = () => { $('speed').hidden = true; };
$('speedGo').onclick = async () => {
  wake(); const { speedTest, table, tour } = await import('./speed.js'), was = [prI, pinned], note = $('speedN'), back = room, day = expressDay; if (back === OUT) load(OUT); $('title').classList.remove('go'); named = true; show(null); playing = false; hudEl.inert = true; $('speed').hidden = true; note.hidden = false;
  const G = { get s() { return s; }, get start() { return S.LV.start; }, load, gl, scene, sky: sky?.g, hud: hudEl, snd, tick, draw, time, film, air: air.AIR, sharp: v => { const k = v ? top() : PR.length - 1; if (k !== prI) { prI = k; resize(); } } };
  trial = speedTest(G, { ...(back !== OUT && { steps: tour(LEVELS, back) }), secs: speedSecs, tell: (i, n) => { note.textContent = `Speed test, ${i + 1} of ${n}. Hands off`; }, done: rows => {
    load(back,day); trial = null; note.hidden = true; [prI, pinned] = was; resize(); pause(); if (!rows) return; // (you went to another app in the middle of it)
    $('speedL').replaceChildren(...table(rows).map(r => { const l = document.createElement('tr'); l.append(...r.map(c => { const d = document.createElement(r[0] ? 'td' : 'th'); d.textContent = c; return d; })); return l; }));
    ask(`Take a screenshot of this. (${vw} x ${vh}, sharp is ${PR[0]}x, open for ${Math.round(performance.now() / 60000)} min)`, 'Again', 'Done'); } });
};
function loop(now) {
  requestAnimationFrame(loop); if (trial) return trial.step(now); const ms = last ? now - last : 16, t0 = performance.now(); last = now;
  if (dressing) { const b = $('gearBar').getBoundingClientRect(), side = b.height > vh * .8; locker.tick(Math.min(.05, ms / 1000)); portraits(); locker.draw(vw, vh, side ? { right: b.width, bottom: 0 } : { right: 0, bottom: b.height }); return; }
  if (!playing && !tuning && !$('start').hidden) return parade?.frame(ms / 1000);
  if (!playing && !tuning && !$('daily').hidden) return;
  if (tuning) tick(Math.min(.05, ms / 1000));
  if (playing || tuning) idle = 0; else if ((idle += ms) > 2500 && ++skip % 3) return; // (behind a menu a third of the pictures is plenty, and your phone stays cool)
  if (playing) { tick(Math.min(.05, ms / 1000)); if (ms < 400) pace(ms); time.value += ms / 1000; moveBits(Math.min(.05, ms / 1000)); moveJelly(Math.min(.05, ms / 1000)); } else time.value += idle > 2500 ? .048 : .016;
  draw(); busy += performance.now() - t0;
}
teach(); doris.start(s); doris.fixed = !!saved.world?.feats?.includes('kevin'); wear(); buildRoom(); stock(); hear(); resize(); moveGun(.016); sumUp(); roamSigns(); addEventListener('resize', resize); fittings(0); rehearse(); develop(); below = S.LV.drop || 0; s.p.e[1] -= below; draw();
awake = true; try { sessionStorage.removeItem('tries'); } catch {}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); bank(); save(); show('menu'); $('hint').textContent = ''; setTimeout(() => location.reload(), 300); });
save(); // mended saves get written back right away, both copies. It also tells us if this phone lets us save at all
refreshTitle();
$('dailyBtn').disabled = $('whistle').disabled = false;
$('play').disabled = false; playSign(); curtain(); if (parade) { parade.tick(0); parade.cheer(); if (!window.__roomTest) parade.draw(); }
const test = window.__roomTest; // the automatic tests step the clock themselves
if (test) Object.assign(Object.defineProperty(test, 's', { get: () => s }), { S, R, scene, film, peek: k => film.peek(k), TINY, faces: portraits, levels: LEVELS, guide: () => guide, hands, coach, doris, teach, saved, memory, set, snd, wear, dress, racks, locker: () => locker, folks: () => crowd, load, tick, draw, moveBits, moveJelly, time, go, inp, fire, tapAt, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, passes }), depth: v => { depthMax = v; }, touched: () => eyeP?.hit, fingers, parade, curtain, trial: () => trial, speed: v => { speedSecs = v; }, flight: () => { let at = null; const land = hands.land; if (land && spot.visible) { const v = new THREE.Vector3(...land.p).applyMatrix4(cams[0].matrixWorldInverse); if (v.z < 0) { v.applyMatrix4(cams[0].projectionMatrix); at = [Math.round((v.x * .5 + .5) * vw), Math.round((.5 - v.y * .5) * vh)]; } } return { speed: +hands.speed.toFixed(2), want: !!land?.hot && land.portal < 0, at, wait: (S.LV.turn ? 6 : 2.8) - hands.slowLeft }; } });
else requestAnimationFrame(loop);

function flightNotice(player) {
  const tag = $('suspended');
  tag.hidden = !!player.ground || Math.abs(player.v[1]) < 1;
  if (!tag.hidden) {
    tag.style.rotate = player.v[1] > 0 ? '-6deg' : '6deg';
    tag.innerHTML = passenger(true) + 'Service suspended';
  }
}
