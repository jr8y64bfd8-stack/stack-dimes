// Do the tests notice when a rule breaks? This breaks them on purpose, one at a time, in a copy, and runs the tests on it.
// A break that nobody notices is a FAIL: it means that rule isn't really tested.
//   node test/breaks.mjs              all of them (about 6 minutes)
//   node test/breaks.mjs glass        only the ones with that word in them
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const home = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), want = (process.argv[2] || '').toLowerCase();

// what breaks, the file, the text that gets swapped, and which suites should notice
const BREAKS = [
  // moving
  ['gravity is half as strong', 'sim.js', 'gravity: 16,', 'gravity: 8,', 'fly rooms'],
  ['you walk twice as fast', 'sim.js', 'walk: 4.6,', 'walk: 9.2,', 'blocks'],
  ['you jump twice as high', 'sim.js', 'jump: 5.8,', 'jump: 8.6,', 'blocks'],
  ['jelly does not bounce', 'sim.js', 'p.v[1] = clamp(v * 0.91, 5.2, 24)', 'p.v[1] = 2', 'rooms'],
  ['the hot floor is just a floor', 'sim.js', 'LV.hot.length && LV.hot.some(', 'false && LV.hot.some(', 'fly'],
  ['you can walk along the rails', 'sim.js', 'p.v[1] < 0 && r.box.slip', 'false && r.box.slip', 'fly'],
  // portals
  ['you come out of a portal with a tenth of your speed', 'sim.js', 'p.v = mapDir(a, b, p.v); teleportView', 'p.v = mul(mapDir(a, b, p.v), .1); teleportView', 'fly rooms'],
  ['blocks come out with half their speed', 'sim.js', 'b.v = mapDir(a, k, b.v);', 'b.v = mul(mapDir(a, k, b.v), .5);', 'blocks'],
  ['portals fit anywhere, strips and rails or not', 'sim.js', 'b.min[j] < b1 && b.max[j] > b0) return false; // something is in the way', 'b.min[j] < b1 && b.max[j] > b0) continue;', 'rooms fly'],
  ['a portal slides through glass and walls', 'sim.js', '&& sameSide(q, h.p, TRY)', '', 'spots'],
  ['a portal can open inside a wall', 'sim.js', 'b.min[ax] < z && b.max[ax] > a && close(b)', 'b.min[ax] < (up ? z : a) - 1e-9 && b.max[ax] > (up ? z : a) + 1e-9 && close(b)', 'spots'],
  ['a block falls out of a loop', 'sim.js', 'if (b.v[1] < -5) for (const p of s.portals)', 'if (false) for (const p of s.portals)', 'blocks'],
  ['the marker is two meters off', 'sim.js', "return { p, n: best.n, t: t + q * best.t / l, path,", "return { p: add(p, [0, 0, -2]), n: best.n, t: t + q * best.t / l, path,", 'fly hands'],
  // throwing and holding
  ['you throw harder', 'sim.js', 'throwSpeed: 9.5,', 'throwSpeed: 14,', 'blocks'],
  ['a throw forgets how fast you were running', 'sim.js', 'b.v = add(s.p.v, [dir[0] * power,', 'b.v = add([0, 0, 0], [dir[0] * power,', 'blocks'],
  ['you can shoot with your hands full', 'hands.js', "if (s.held) { this.toss(d); return 'throw'; }", '', 'hands blocks'],
  ['you can pick things up from across the room', 'sim.js', 'reach: 2.9,', 'reach: 7,', 'hands'],
  // glass
  ['thick glass is thin', 'levels.js', 'export const THICK = 21;', 'export const THICK = 13;', 'blocks'],
  ['glass counts sideways speed too', 'sim.js', 'const hard = Math.abs(v[k.ax]);', 'const hard = sp;', 'blocks'],
  ['glass never breaks', 'sim.js', 'if (hard < (k.need || SMASH)) {', 'if (true) {', 'rooms'],
  ['the cage in 25 has no bars', 'levels.js', 'bars: [box(-3.11', 'gone: [box(-3.11', 'blocks'],
  ['shots stop at bars', 'sim.js', 'if (!b.thin) meet(o, d, b, max)', 'meet(o, d, b, max)', 'blocks'],
  ['the impostor walks into holes in the floor', 'actors.js', 'skirt(s, b, goal)', 'goal', 'blocks'],
  // pads and doors
  ['every pad is always down', 'sim.js', 'down = w >= (P.need || NEED);', 'down = true;', 'blocks'],
  ['one pad is enough for a door that wants two', 'sim.js', 's.padOn = s.pads.every(o => o.on)', 's.padOn = s.pads.some(o => o.on)', 'blocks'],
  ['anything is heavy enough for a pad', 'sim.js', 'down = w >= (P.need || NEED);', 'down = w > 0;', 'blocks'],
  ['a door never shuts again', 'sim.js', 's.door = Math.max(0, s.door - dt * 1.6);', '{}', 'blocks'],
  ['the seesaw only gives a little push', 'sim.js', '7, q.cap); q.goal = side;', '7, 7); q.goal = side;', 'rooms'],
  // everybody else
  ['Gertie never faints', 'actors.js', 'SCARE = 3.5;', 'SCARE = 0;', 'rooms'],
  ['Gertie gets right back up', 'actors.js', 'FAINT = 10,', 'FAINT = 1,', 'rooms'],
  ['Duchess weighs nothing in her box', 'actors.js', 'box.m = 1.2;', 'box.m = .3;', 'rooms'],
  ['Duchess leaves the block alone', 'actors.js', 'const tempt = block &&', 'const tempt = false && block &&', 'rooms'],
  ['Flop barely touches you', 'actors.js', 'T.speed : 16.5;', 'T.speed : 7;', 'rooms fly'],
  ['the red mat does nothing', 'actors.js', 'onTee = b => !!LV.tee && inside(b.c, LV.tee.at);', 'onTee = b => false;', 'rooms blocks'],
  ['Tiny gets out of your way', 'actors.js', "s.p.v = [d[0] * 11.5, 5, d[2] * 11.5];", '', 'rooms'],
  ['the impostor never walks off', 'actors.js', 'NERVE = .55;', 'NERVE = 999;', 'blocks'],
  ['the impostor walks off while you watch', 'actors.js', 'a.seen = b.held || watched(s, b.c);', 'a.seen = b.held;', 'rooms'],
  // flying and thumbs
  ['no slow motion in the flying rooms', 'hands.js', 'want = open ? .27 : .17;', 'want = 1;', 'fly'],
  ['the view turns by itself even when that is off', 'hands.js', 'if (this.steer && this.looked >', 'if (this.looked >', 'hands'],
  ['calm mode still rolls the view', 'hands.js', 'hurry: this.calm ? 99 : 1 / this.rate', 'hurry: 1 / this.rate', 'hands'],
  ['taps move the portal you left at home', 'hands.js', 'return i < 0 ? which : 1 - i;', 'return which;', 'guide hands'],
  ['time does not ease back in after a menu', 'hands.js', 'if (!this.s.p.ground) this.ease = 1;', '', 'hands'],
  // outside
  ['fall off the world and keep falling', 'sim.js', 'if (p.e[1] < LV.void) {', 'if (false) {', 'world'],
  ['nobody ever hops to a seat', 'world.js', "b.stay > 1.2)) {", 'b.stay > 1.2) && false) {', 'world guide'],
  ['hoops do not count', 'world.js', 'export const RING = 2.1;', 'export const RING = -1;', 'world'],
  ['shots go right through balloons', 'world.js', 'miss < .85 + t * .012', 'miss < 0', 'world'],
  ['the tip about a portal at home never comes', 'guide.js', 'if (n === 0 && at < 0 && this.fired', 'if (false && this.fired', 'guide'],
  ['tips are timed by pictures, not seconds', 'guide.js', 'this.shown[key] = t + dt; return text;', 'this.shown[key] = t + 1 / 60; return text;', 'guide'],
  // saves
  ['broken settings take progress down with them', 'saves.js', [['const a = progress(KEYS.save), b = progress(KEYS.twin);', 'const hurt = read(get(KEYS.set)) === undefined, a = hurt ? null : progress(KEYS.save), b = hurt ? null : progress(KEYS.twin);'], ['if (now) Object.assign(api.saved, merge(api.saved, now));', 'if (now && !hurt) Object.assign(api.saved, merge(api.saved, now));']], '', 'saves'], // (it's guarded twice, so it takes two)
  ['a save from an old tab wins', 'saves.js', 'if (now) Object.assign(api.saved, merge(api.saved, now));', '', 'saves'],
  ['nothing gets checked when a save is read', 'saves.js', 'if (isName(k) && inside(t, .01, 1e6)) out[k] = t; else bad();', 'out[k] = t;', 'saves'],
  ['the second copy is never written', 'saves.js', 'put(KEYS.twin, text);', '', 'saves'],
  ['where you left a block is forgotten', 'world.js', 'export const keep = s => ({ moved: spots(s),', 'export const keep = s => ({', 'saves'],
  // memory
  ['the block physics makes garbage again', 'bodies.js', 'function push(c, n, j) {', 'globalThis.trash = []; function push(c, n, j) { trash = [[n[0], n[1], n[2]], [j, j + .5, j + .1], [c.d, c.d + .5, .1]];', 'perf']
];

const run = (dir, suite) => new Promise(done => { const p = spawn(process.execPath, [path.join('test', suite + '.test.mjs')], { cwd: dir, env: { ...process.env, QUICK: '1', ONLY: '' } }); let out = ''; const t = setTimeout(() => { out += '\nFAIL it never finished'; p.kill('SIGKILL'); }, 240000); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { clearTimeout(t); done({ code, out }); }); });
const copy = dir => fs.cpSync(home, dir, { recursive: true, filter: f => !/\/(shots|node_modules|vendor)(\/|$)/.test(f) || f === home });
const todo = BREAKS.filter(b => b[0].toLowerCase().includes(want)), box = fs.mkdtempSync(path.join(os.tmpdir(), 'rft-breaks-')); let missed = 0, n = 0;
async function worker(id) {
  while (n < todo.length) {
    const [what, file, a, b, suites] = todo[n++], dir = path.join(box, 'w' + id); fs.rmSync(dir, { recursive: true, force: true }); copy(dir); const f = path.join(dir, file); let text = fs.readFileSync(f, 'utf8'), by = '', lost = 0;
    for (const [from, to] of Array.isArray(a) ? a : [[a, b]]) { if (text.split(from).length !== 2) lost++; text = text.replace(from, () => to); } if (lost) { missed++; console.log('FAIL', what + `: can't find what to break in ${file}, fix this list`); continue; } fs.writeFileSync(f, text);
    for (const s of suites.split(' ')) { const r = await run(dir, s); if (r.code !== 0) { by = s + ': ' + (r.out.split('\n').find(l => l.startsWith('FAIL')) || r.out.trim().split('\n')[0] || 'crashed').slice(0, 90); break; } }
    if (!by) missed++; console.log(by ? 'ok  ' : 'FAIL', what + (by ? `  (caught by ${by})` : `: nobody noticed (${suites})`));
  }
}
await Promise.all([...Array(Math.max(1, Math.min(4, os.cpus().length))).keys()].map(worker)); fs.rmSync(box, { recursive: true, force: true });
console.log(missed ? `${missed} of ${todo.length} broken rules went unnoticed` : `all ${todo.length} broken rules got caught`); process.exitCode = missed || !todo.length ? 1 : 0;
