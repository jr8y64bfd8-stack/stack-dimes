// Do the tests notice when a rule breaks? This breaks them on purpose, one at a time, in a copy, and runs the tests on it.
// A break that nobody notices is a FAIL: it means that rule isn't really tested.
//   node test/breaks.mjs              all of them (about 7 minutes)
//   node test/breaks.mjs glass        only the ones with that word in them, or all the ones a suite should catch: blocks, station, ...
//   FIND=1 node test/breaks.mjs       runs nothing, only checks that every break still finds the text it wants to break (one second)
//   COVER=1 node test/breaks.mjs      also lists every test that none of these ever trips. Such a test might not be able to fail at all
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const home = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), want = (process.argv[2] || '').toLowerCase();

// what breaks, the file, the text that gets swapped, which suites should notice, and (if it's about one test) which test in there
const BREAKS = [
  // moving
  ['gravity is half as strong', 'sim.js', 'gravity: 16,', 'gravity: 8,', 'fly rooms'],
  ['you walk twice as fast', 'sim.js', 'walk: 4.6,', 'walk: 9.2,', 'blocks'],
  ['you jump twice as high', 'sim.js', 'jump: 5.8,', 'jump: 8.6,', 'blocks'],
  ['jelly does not bounce', 'sim.js', 'p.v[1] = clamp(v * 0.91, 5.2, r.box.most || 24)', 'p.v[1] = 2', 'rooms'],
  ['jelly gives back more than it gets', 'sim.js', 'p.v[1] = clamp(v * 0.91, 5.2, r.box.most || 24)', 'p.v[1] = clamp(v * 1.1, 5.2, r.box.most || 24)', 'rooms', '5 plain'],
  ['the hot floor is just a floor', 'sim.js', 'LV.hot.length && LV.hot.some(', 'false && LV.hot.some(', 'fly'],
  ['you can walk along the rails', 'sim.js', 'p.v[1] < 0 && r.box.slip', 'false && r.box.slip', 'fly'],
  // portals
  ['you can not go through portals', 'sim.js', 'const i = s.burn > 0 ? -1 : crossing(s, start, p.e);', 'const i = -1;', 'rooms'],
  ['blocks can not go through portals', 'sim.js', 'const i = crossing(s, was, b.c); if (i < 0) return;', 'const i = -1; if (i < 0) return;', 'rooms'],
  ['you come out of a portal with a tenth of your speed', 'sim.js', 'p.v = mapDir(a, b, p.v); teleportView', 'p.v = mul(mapDir(a, b, p.v), .1); teleportView', 'fly rooms'],
  ['blocks come out with half their speed', 'sim.js', 'b.v = mapDir(a, k, b.v);', 'b.v = mul(mapDir(a, k, b.v), .5);', 'blocks'],
  ['portals fit anywhere, strips and rails or not', 'sim.js', 'b.min[j] < b1 && b.max[j] > b0) return false; // something is in the way', 'b.min[j] < b1 && b.max[j] > b0) continue;', 'rooms fly'],
  ['a portal slides through glass and walls', 'sim.js', '&& sameSide(q, h.p, TRY)', '', 'spots'],
  ['a portal can open inside a wall', 'sim.js', 'b.min[ax] < z && b.max[ax] > a && close(b)', 'b.min[ax] < (up ? z : a) - 1e-9 && b.max[ax] > (up ? z : a) + 1e-9 && close(b)', 'spots'],
  ['outside, a portal slides through walls', 'sim.js', [['&& sameSide(q, h.p, TRY)', ''], ['fits(q, c, r, up, n, other) && sameSide(q, h.p, c)) best = c;\n', 'fits(q, c, r, up, n, other)) best = c;\n'], ['fits(q, c, r, up, n, other) && sameSide(q, h.p, c)) best = c; }', 'fits(q, c, r, up, n, other)) best = c; }']], '', 'spots', 'outside it never'],
  ['a portal does not even slide past a rail', 'sim.js', 'fence: 0.6', 'fence: 0', 'spots', 'past a rail'],
  ['a block falls out of a loop', 'sim.js', 'if (b.v[1] < -5) for (const p of s.portals)', 'if (false) for (const p of s.portals)', 'blocks'],
  ['a tap on a wall leaves a loop alone', 'hands.js', 'const i = this.looping(d);', 'const i = -1;', 'hands'],
  ['the marker is two meters off', 'sim.js', "return { p, n: best.n, t: t + q * best.t / l, path,", "return { p: add(p, [0, 0, -2]), n: best.n, t: t + q * best.t / l, path,", 'fly hands'],
  // throwing and holding
  ['you throw harder', 'sim.js', 'throwSpeed: 9.5,', 'throwSpeed: 14,', 'blocks'],
  ['a throw forgets how fast you were running', 'sim.js', 'LV.pace(s)) : s.p.v, [dir[0] * power,', 'LV.pace(s)) : [0, 0, 0], [dir[0] * power,', 'blocks'],
  ['you can shoot with your hands full', 'hands.js', "if (s.held) { this.toss(d); return 'throw'; }", '', 'hands blocks'],
  ['you can pick things up from across the room', 'sim.js', 'reach: 2.9,', 'reach: 7,', 'hands'],
  ['you can grab through glass', 'sim.js', 'if (i ? crossing(s, e, q, 0) !== i - 1 : h) return;', '', 'hands', 'through glass'],
  // glass
  ['thick glass is thin', 'levels.js', 'export const THICK = 21;', 'export const THICK = 13;', 'blocks'],
  ['glass counts sideways speed too', 'sim.js', 'const hard = Math.abs(v[k.ax]);', 'const hard = sp;', 'blocks'],
  ['glass never breaks', 'sim.js', 'if (hard < (k.need || SMASH)) {', 'if (true) {', 'rooms'],
  ['you bounce off glass, however fast you are', 'sim.js', "crash(s, mid, half, p.v, dt, 'you')", "crash(s, mid, half, [0, 0, 0], dt, 'you')", 'blocks', '23 stand on the mat'],
  ['the cage in 25 has no bars', 'levels.js', 'bars: [box(-3.11', 'gone: [box(-3.11', 'blocks'],
  ['shots stop at bars', 'sim.js', 'if (!b.thin) meet(o, d, b, max)', 'meet(o, d, b, max)', 'blocks'],
  ['the impostor walks into holes in the floor', 'actors.js', 'skirt(s, b, goal)', 'goal', 'blocks'],
  // pads and doors
  ['every pad is always down', 'sim.js', 'down = w >= (P.need || NEED);', 'down = true;', 'blocks'],
  ['one pad is enough for a door that wants two', 'sim.js', 's.pads.every(q => q.on) &&', 's.pads.some(q => q.on) &&', 'blocks'],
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
  ['Tiny never falls over', 'actors.js', "if (knocked) { a.mode = 'down';", "if (false) { a.mode = 'down';", 'world rooms', 'Tiny'],
  ['the impostor never walks off', 'actors.js', 'NERVE = .55;', 'NERVE = 999;', 'blocks'],
  ['the impostor walks off while you watch', 'actors.js', 'a.seen = b.held || watched(s, b.c);', 'a.seen = b.held;', 'rooms'],
  // flying and thumbs
  ['no slow motion in the flying rooms', 'hands.js', 'want = open ? .27 : .17;', 'want = 1;', 'fly'],
  ['the view turns by itself even when that is off', 'hands.js', 'if (this.steer && this.looked >', 'if (this.looked >', 'hands'],
  ['calm mode still rolls the view', 'hands.js', 'hurry: this.calm ? 99 : 1 / this.rate', 'hurry: 1 / this.rate', 'hands'],
  ['taps move the portal you left at home', 'hands.js', 'return i < 0 ? which : 1 - i;', 'return which;', 'guide hands'],
  ['time does not ease back in after a menu', 'hands.js', 'if (!this.s.p.ground) this.ease = 1;', '', 'hands'],
  ['every tap is the same color', 'hands.js', 'after(which) { return this.free(1 - which); }', 'after(which) { return this.free(which); }', 'hands', 'taps take turns'],
  ['touching a wall shoots, asked for or not', 'hands.js', "if (!this.touch) return { did: 'nothing', d };", '', 'hands', 'only looks around'],
  ['in the air a button only does its own color', 'hands.js', 'if (button && s.flying && (S.LV.fly || this.marked(d))) which = this.pick(d, which);', '', 'hands', 'whichever button'],
  ['outside a button never helps with the marker', 'hands.js', 'if (button && s.flying && (S.LV.fly || this.marked(d)))', 'if (button && s.flying && S.LV.fly)', 'hands', 'outside, too'],
  ['a tap lands where you look when you let go', 'hands.js', 'if (S.len(q) > .3) d = S.norm(q);', '', 'hands', 'finger came down'],
  ['the marker only counts if you hit it dead on', 'hands.js', [['if (miss < 1.5 || miss < far * .08) return true;', 'if (miss < .05) return true;'], ['h.p[2] - land.p[2]) < 2.6;', 'h.p[2] - land.p[2]) < .05;']], '', 'hands', 'on or near the marker'],
  // outside
  ['fall off the world and keep falling', 'sim.js', 'if (p.e[1] < LV.void) {', 'if (false) {', 'world'],
  ['nobody ever hops to a seat', 'world.js', "b.stay > 1.2)) {", 'b.stay > 1.2) && false) {', 'world guide'],
  ['hoops do not count', 'world.js', 'export const RING = 2.1;', 'export const RING = -1;', 'world'],
  ['shots go right through balloons', 'world.js', 'miss < .85 + t * .012', 'miss < 0', 'world'],
  ['the tip about a portal at home never comes', 'guide.js', 'if (n === 0 && at < 0 && this.fired', 'if (false && this.fired', 'guide'],
  ['tips are timed by pictures, not seconds', 'guide.js', 'this.shown[key] = t + dt; return text;', 'this.shown[key] = t + 1 / 60; return text;', 'guide'],
  ['the sign about the portal at home is somewhere else', 'world.js', "sign(-4, .14, 9.4, .1, 'LEAVE A DOOR", "sign(-20, 0, 22, .1, 'LEAVE A DOOR", 'guide', 'the signs'],
  ['nothing at home takes a portal', 'world.js', "box(-9, 0, -4, 9, .14, 14, 'deck')", "no(-9, 0, -4, 9, .14, 14, 'deck')", 'roam'],
  ['the stairs up from home are gone', 'world.js', "stairs(0, 0, -13.2, 'n', 18, 5, 1 / 3, .49);", '', 'roam', 'up the stairs'],
  ['the plaza is out of reach', 'world.js', "box(-9, 0, -4, 9, .14, 14, 'deck');", "box(-9, 0, -4, 9, 1.4, 14, 'deck');", 'roam', 'the map'],
  ['a lost block starts inside the ground', 'world.js', "lost('Mutton', [36, 0, -7]", "lost('Mutton', [36, -.8, -7]", 'world', 'every lost block'],
  ['the Lower Deck is too far for Flop', 'world.js', "isle('The Lower Deck', [[-20, 56, 4, 76]", "isle('The Lower Deck', [[-20, 68, 4, 76]", 'world', 'gate 1'],
  ['the tower on the Needle takes no portals', 'world.js', "box(-20.3, 46, -37.6, -17.7, 62, -35, 'brick')", "no(-20.3, 46, -37.6, -17.7, 62, -35, 'brick')", 'world', 'Needles, up'],
  ['nothing to fall from over the gum', 'world.js', "box(-42, 15, 4, -36, 16, 10, 'stone');", '', 'world', 'Wobble: bounce'],
  ['the hole to the cave is closed', 'world.js', 'dig({ min: [18, -10, 8.5], max: [22, 1, 12.5] }); ', '', 'world', 'Murk: in'],
  ['nothing to loop a block with next to Chip', 'world.js', "box(82, 29, -31, 88, 30, -25, 'stone');", '', 'world', 'Chip: smash'],
  ['glass out there never breaks', 'sim.js', "hard < (k.need || SMASH)) {", "hard < (LV.wide ? 99 : k.need || SMASH)) {", 'world', 'Shard: fly'],
  ["Tiny's walls take portals", 'world.js', 'const lin = (a, b, c, d) => no(a, y + .06,', 'const lin = (a, b, c, d) => box(a, y + .06,', 'world', 'the walls inside'],
  ['the balcony between the Twins is gone', 'world.js', "box(114.4, 19.5, 47, 118, 20, 57, 'stone');", '', 'world', 'Copy: across'],
  ['nothing over the Big Block to fall from', 'world.js', "box(-9, 95, -224, 9, 98, -206, 'turf'); box(-7, 92, -222, 7, 95, -208, 'vault');", '', 'world', 'Little Big: hat'],
  ['the phone never stops ringing', 'world.js', 'o.rang = false; o.phone = 40;', '', 'world', 'the phone rings'],
  ['the bell does not ring', 'world.js', "s.events.push({ k: 'bell', b });", '', 'world', 'ring the bell'],
  // saves
  ['broken settings take progress down with them', 'saves.js', [['const a = progress(KEYS.save), b = progress(KEYS.twin);', 'const hurt = read(get(KEYS.set)) === undefined, a = hurt ? null : progress(KEYS.save), b = hurt ? null : progress(KEYS.twin);'], ['if (now) Object.assign(api.saved, merge(api.saved, now));', 'if (now && !hurt) Object.assign(api.saved, merge(api.saved, now));']], '', 'saves'], // (it's guarded twice, so it takes two)
  ['a save from an old tab wins', 'saves.js', 'if (now) Object.assign(api.saved, merge(api.saved, now));', '', 'saves'],
  ['nothing gets checked when a save is read', 'saves.js', 'if (isName(k) && inside(t, .01, 1e6)) out[k] = t; else bad();', 'out[k] = t;', 'saves'],
  ['the second copy is never written', 'saves.js', 'put(KEYS.twin, text);', '', 'saves'],
  ['where you left a block is forgotten', 'world.js', 'export const keep = s => ({ moved: spots(s),', 'export const keep = s => ({', 'saves'],
  ['a block stays wherever an odd save puts him', 'world.js', 'if (at && !inSolid(at) && castWalls(at, [0, -1, 0], 3)) {', 'if (at) {', 'saves', 'middle of nowhere'],
  ['a block on his way to a seat is forgotten', 'world.js', 'filter(b => b.homed || b.ride).sort(', 'filter(b => b.homed).sort(', 'saves', 'already hopping'],
  ['broken progress takes the settings down with it', 'saves.js', 'set: take(KEYS.set, (d, bad) => mendSet(d, fresh, look, bad)) ||', 'set: (read(get(KEYS.save)) === undefined ? null : take(KEYS.set, (d, bad) => mendSet(d, fresh, look, bad))) ||', 'saves'],
  ["text it can't read is thrown away", 'saves.js', 'if (hurt) aside(k, text);', '', 'saves'],
  ['a phone that stores nothing stops the game', 'saves.js', 'const get = k => { try { return store().getItem(k); } catch { return null; } };', 'const get = k => store().getItem(k);', 'saves'],
  ['a full phone says it saved', 'saves.js', 'store().setItem(k, v); return true; } catch { return false; }', 'store().setItem(k, v); return true; } catch { return true; }', 'saves'],
  ['times from the first version are lost', 'saves.js', 'if (/^\\d+$/.test(k)) {', 'if (/^\\d+$/.test(k)) delete best[k]; if (false) {', 'saves'],
  ['what a newer version stored is dropped', 'saves.js', 'const out = { ...d, v: Math.max', 'const out = { v: Math.max', 'saves'],
  ['every save counts your falls again', 'saves.js', 'falls: Math.max(a.falls, b.falls)', 'falls: a.falls + b.falls', 'saves'],
  ['the switch from before still makes walls shoot', 'saves.js', 'delete out.tap;', 'if (out.tap) out.tapWall = true; delete out.tap;', 'saves', 'touching a wall'],
  ['two tabs, and the fewest doors are lost', 'saves.js', ', few: quicker(mine.few, theirs.few) };', ' };', 'saves stars'],
  ['a slow run gets the star for a quick one', 'stars.js', 't <= sec,', 't > 0,', 'stars'],
  ['only your last run counts for the doors', 'stars.js', '= Math.min(saved.few[name] ?? Infinity, doors);', '= doors;', 'stars'],
  ['your best time gets worse', 'stars.js', 'saved.best[name] = Math.min(saved.best[name] ?? Infinity, time);', 'saved.best[name] = time;', 'stars'],
  ['a star nobody can get', 'stars.js', "'Look up': [15, 2]", "'Look up': [15, 1]", 'stars', 'can be had'],
  ['a time gets rounded your way', 'stars.js', 'Math.ceil(t * 10 - 1e-6)', 'Math.round(t * 10)', 'stars', 'rounded'],
  ['motion switches decide for themselves', 'saves.js', 'bad(); out[k] = null; }', 'bad(); out[k] = false; }', 'saves'],
  // memory
  ['the last game leaks into the next one', 'world.js', '  s.out = { feats: new Set(', '  globalThis.games = (globalThis.games || 0) + 1; if (globalThis.games % 2) Math.random(); s.out = { feats: new Set(', 'perf', 'same luck'],
  ['every step makes copies of all the walls', 'sim.js', 'function stepRoom(s, dt) {', 'function stepRoom(s, dt) { globalThis.trash = Array.from({ length: 90 }, () => SOLIDS.map(b => ({ ...b, min: [...b.min], max: [...b.max] })));', 'perf'],
  ['the block physics makes garbage again', 'bodies.js', 'function push(c, n, j) {', 'globalThis.trash = []; function push(c, n, j) { trash = [[n[0], n[1], n[2]], [j, j + .5, j + .1], [c.d, c.d + .5, .1]];', 'perf'],
  // drawing
  ['two walls get drawn in the same place', 'walls.js', 'if (!open(probe) || twins.some(', 'if (!open(probe) || false && twins.some(', 'walls'],
  ['a new three.js words its shadows differently', 'vendor/three.module.min.js', 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize', 'getSoftShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize', 'walls'],
  // the station look
  ['dressing for a room that does not exist', 'stops.js', "'Mind the gap': {", "'Mind the gab': {", 'station', 'a real room'],
  ['tile everywhere, whether a door fits or not', 'station.js', "if (!fit && !ghosts.some(b => t.mid.every((v, i) => v > b.min[i] - 1.3 && v < b.max[i] + 1.3))) return 'steel';", '', 'station', 'a door fits wherever'],
  ['steel where a door would fit', 'station.js', "if (!fit && !ghosts.some(", "if (t.mid[0] > 2) return 'steel'; if (!fit && !ghosts.some(", 'station', 'a door fits wherever'],
  ['the steel is decided from a search with a blind corner', 'sim.js', 'const TA = touch(r, W), TB = touch(u, H);', 'const TA = [], TB = [];', 'spots', 'exactly as wide'],
  ['a door only looks for things halfway up', 'hinge.js', 'const UP = [-.97, -.73, -.49, -.24, 0, .24, .49, .73, .97];', 'const UP = [0];', 'station', 'through a wall'],
  ['a door always opens as wide as it can', 'hinge.js', 'if (l > wide + .01) { open = a * DEG; wide = l; } if (l >= LEAF - .001) break; }', 'open = a * DEG; wide = LEAF; break; }', 'station', 'through a wall'],
  ['a hatch lies down without looking at the floor', 'hinge.js', 'if (d > .4 || d < .27) flat = false; }', '}', 'station', 'on real floor'],
  ['a hatch lies down over the other one', 'hinge.js', 'if (flat && other && S.dot(', 'if (false && other && S.dot(', 'station', 'on real floor'],
  ['a single door stands open', 'doors.js', 'd.t = pair ? Math.min(', 'd.t = true ? Math.min(', 'station', 'only paint until'],
  ['a new door never tells the wet floor', 'doors.js', [['d.fresh = true; news = true; put(', 'd.fresh = true; put('], ['d.fresh = false; news = true; }', 'd.fresh = false; }']], '', 'station', 'only paint until'],
  ['paint hangs over an edge', 'doors.js', 'ok = !S.inSolid(at(a, b, .03)) && S.inSolid(at(a, b, -.03));', 'ok = !S.inSolid(at(a, b, .03));', 'station', 'paint stops'],
  ['paint goes right through a step', 'doors.js', 'ok = !S.inSolid(at(a, b, .03)) && S.inSolid(at(a, b, -.03));', 'ok = S.inSolid(at(a, b, -.03));', 'station', 'paint stops'],
  ['a sign floats next to its wall', 'stops.js', "r.frame('map', [.1, 1.86, 6], B,", "r.frame('map', [.1, 1.86, 5.6], B,", 'station', 'hang on something'],
  ['a lamp hangs in the middle of a sign', 'stops.js', 'r.bulb([3.3, -.7, -6], N,', 'r.bulb([2, -3, -6], N,', 'station', 'hang on something'],
  ['a poster goes around the corner', 'stops.js', "r.tag('fly', [-4, 1.72, 4.7], E,", "r.tag('fly', [-4, 1.72, 5.8], E,", 'station', 'written on a wall'],
  ['two posters in the same place', 'stops.js', "r.tag('lost', [2.4, 1.72, 6], B,", "r.tag('lost', [-2.2, 1.72, 6], B,", 'station', 'written on a wall'],
  ['two signs share a spot on the sheet', 'paint.js', 'AT[k] = [x, y]; TALL', 'AT[k] = [x, Math.max(0, y - 40)]; TALL', 'station', 'its place on the sheet'],
  ['a stop with the lights out', 'stops.js', 'air: [.27, .295, .285]', 'air: [.02, .02, .02]', 'station', 'see where you are going'],
  ['a piece of the wall missing at the edge of the picture', 'cull.js', 'c * z + d < -h.r ||', 'c * z + d < -h.r * .5 ||', 'station', 'what gets left out'],
  ['a steel beam across a door', 'cull.js', 'r = h.r + 1.7', 'r = h.r * .6', 'station', 'what gets left out'],
  ['nothing ever left out', 'cull.js', 'h.m.visible = ok;', 'h.m.visible = true;', 'station', 'what gets left out'],
  ['a stretch starts in the middle of four bytes', 'cull.js', 'even = n => n + n % 2 * 3', 'even = n => n', 'station', 'what gets left out'],
  ['soft shadows look somewhere else', 'cull.js', 'a = i * 2.399963229728653;', 'a = i * 2;', 'walls', 'soft shadows'],
  ['half of what is made of the same stuff goes missing', 'cull.js', 'q.counts[k] += h.many; else', 'q.counts[k] += 0; else', 'station land'],
  ['a pack keeps drawing what you saw a moment ago', 'cull.js', 'for (const p of this.packs) none(p.now);\n    for (const h of this.list) {', 'for (const h of this.list) {', 'station land'],
  ['the train never opens', 'station.js', '(1 - shut) * (D - .035)', '0 * (D - .035)', 'station', 'the train opens'],
  ['the train leaves with its doors open', 'station.js', 'const want = s.won ? 1 : gate', 'const want = gate', 'station', 'the train opens'],
  ['a stop uses the old words', 'levels.js', "'Paint one door on a wall on the far side.", "'Paint one portal on a wall on the far side.", 'station', 'talks about doors'],
  ['nobody says why a sign is there', 'stops.js', "r.tag('tee', [6, 4.15, 2], W, 1.9, { bright: .5 });", '', 'station', 'only one stop has'],
  ['the hot floor takes a door in some places', 'levels.js', "...EIGHT.map(x => box(x, 0, -16.8, x + .25, .25, -5)),", "...EIGHT.slice(0, 3).map(x => box(x, 0, -16.8, x + .25, .25, -5)),", 'station', 'a door fits wherever'],
  ['the words in the shaft are upside down', 'fixtures.js', '[-Math.round(Math.sin(L.start[3])), 0, -Math.round(Math.cos(L.start[3]))]', '[0, 0, -1]', 'station', 'can read it'],
  // the look outside
  ['a lamp hangs in the air', 'world.js', 'lamp(-72, -4, -46, 3.8', 'lamp(-72, -3, -46, 3.8', 'land', 'stands on something'],
  ['you walk right through the benches', 'world.js', "const crate = (kind, x, y, z, w, h, d, o = {}) => { no(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, null);", "const crate = (kind, x, y, z, w, h, d, o = {}) => {", 'land', 'looks solid'],
  ['paint sticks to the shutters', 'world.js', "no(x - 1.7, 0, -22, x + 1.7, 3.1, -21.92, null); put('arch'", "put('arch'", 'land', 'no door goes on'],
  ['paint sticks to a window with a light on', 'world.js', 'no(...c.map((v, i) => v - e[i]), ...c.map((v, i) => v + e[i]), null); lit.push(', 'lit.push(', 'land', 'no door goes on'],
  ['a door on the carpet looks like the street', 'land.js', 'p.c.map((v, i) => v - p.n[i] * .02), ax', 'p.c.map((v, i) => v - p.n[i] * .3), ax', 'land', 'looks like the wall'],
  ['the street goes missing when you look at it', 'land.js', 'face: [ax, sg]', 'face: [ax, -sg]', 'land', 'what gets left out'],
  ['every little thing gets drawn from a mile away', 'land.js', ['shop(80)', 'shop(52)', 'shop(92,'].map(t => [t, t.replace(/\d+/, '1e9')]), '', 'land', 'what gets left out'],
  ['a sign nobody hung up', 'world.js', " put('last', -5.7, 0, 33.56);", '', 'land', 'every sign'],
  ['a sheet of signs too tall for a phone', 'paint.js', 'if (fit.TALL > 3000 && W < 2048)', 'if (false)', 'land', 'every sign'],
  // gum, paper, machines and drops
  ['gum forgets where it was aimed', 'sim.js', 'p.v[1] = clamp(v * 0.91, 5.2, r.box.most || 24); fling(p, r.box);', 'p.v[1] = clamp(v * 0.91, 5.2, r.box.most || 24);', 'rooms', '13 every wad'],
  ['gum on a wall is just a wall', 'sim.js', 'else if (r.box.jelly && Math.abs(p.v[ax]) > 3)', 'else if (false)', 'fly', '13 the gum'],
  ['gum lets go of your eyes', 'hands.js', 'if (this.steer && s.ride && !finger', 'if (false && s.ride && !finger', 'hands', 'your eyes follow'],
  ['a billboard comes down in one piece', 'sim.js', "if (k.kind === 'paper') leaveHole(s, k, c, who);", '', 'rooms', 'a hole in your shape'],
  ['a machine works again if you lean on it', 'sim.js', 'if (k.on || hard < (k.need || 3.2)) {', 'if (k.on) {', 'rooms', 'a machine wants'],
  ['one hit is enough for the board that wants two', 'sim.js', 'if (++k.hit < (k.hits || 1))', 'if (++k.hit < 1)', 'rooms', '5 the board takes two'],
  ['the board gives way and you just stand there', 'sim.js', 'v[k.ax] = k.n[k.ax] * 7; v[1] = 3.4;', '', 'rooms', '5 the board takes two'],
  ['the train leaves without the machine', 'sim.js', '&& LV.bangs.every(k => k.on)', '', 'blocks', 'needs the lights'],
  ['whoever is stuck in the machine stays there', 'sim.js', 'if (k.gives) for (const o of s.bodies)', 'if (false) for (const o of s.bodies)', 'rooms', 'a machine wants'],
  ['doors go in the corridor and up the shaft', 'sim.js', 'LV.shy = [LV.hall, LV.lobby, LV.chute].filter(Boolean)', 'LV.shy = [LV.hall]', 'spots', 'no doors in'],
  ['the bottom of a pit counts as falling out', 'sim.js', 'LV.low ??= LV.air ? Math.min(...LV.air.map(a => a.min[1])) - 4 : -14', 'LV.low ??= -14', 'rooms', '3 there is a way back'],
  ['you start on the floor and not up in the shaft', 'sim.js', 'y + T.eye + (LV.drop || 0)', 'y + T.eye', 'rooms', '5 push forward'],
  // the coach and the loudspeaker
  ['the coach points at the wrong end of the ceiling', 'coach.js', "at: () => [0, 8, -4.2]", "at: () => [0, 8, 2]", 'coach', 'Look up'],
  ['the coach skips a step', 'coach.js', "{ do: 'grab', text: c => (c.tap ? 'Now tap him", "{ do: 'none', text: c => (c.tap ? 'Now tap him", 'coach', 'Heavy lifting'],
  ['the coach names the wrong color', 'coach.js', 'return i < 0 ? 0 : 1 - i; }', 'return i < 0 ? 0 : i; }', 'coach', 'Mind the gap'],
  ['the coach always thinks you are lined up', 'coach.js', 's.portals = was; return !!ok; }', 's.portals = was; return true; }', 'coach', 'lined up right'],
  ['the coach does not care whether you can see it', 'coach.js', 'if (k?.from && (this.peek -= dt) <= 0) {', 'if (false) {', 'coach', 'when it goes wrong'],
  ['nobody helps you out of the gap', 'coach.js', 'const fell = s => feet(s) < -2,', 'const fell = s => feet(s) < -200,', 'coach', 'when it goes wrong'],
  ['the coach thinks he is still on the scale', 'coach.js', 'this.down = s.pads[0]?.on ? .8 : Math.max(0, this.down - dt);', 'if (s.pads[0]?.on || s.bodies[0]?.c[0] > 2.4) this.down = 1;', 'coach', 'when it goes wrong'],
  ['the coach never leaves', 'coach.js', '(on && STEPS[S.LV.name]) || null', "(on && (STEPS[S.LV.name] || STEPS['Mind the gap'])) || null", 'coach', 'only teaches the first five'],
  ['the coach mixes up left and right', 'coach.js', "c.left ? 'left' : 'right'} thumb to look", "c.left ? 'right' : 'left'} thumb to look", 'coach', 'left-handed'],
  ['Doris never stops talking', 'pa.js', 'const REST = 11,', 'const REST = 0,', 'coach', 'never talks all the time'],
  ['Doris talks over the coach', 'pa.js', "if (busy && this.next.k !== 'enter' && !LOUD.has(this.next.k)) { this.next = null; return; }", '', 'coach', 'she waits'],
  ['Doris keeps the hints to herself', 'pa.js', "this.say('stuck', hints[this.told++]); return;", 'this.told++; return;', 'coach', 'own hints'],
  ['you get taught the same stop again', 'saves.js', 'if (mine.taught || theirs.taught) out.taught = union(mine.taught || [], theirs.taught || []);', '', 'saves', 'teach it again'],
  // floating outside, and the ray gun
  ['a jump outside is over in no time', 'sim.js', 'p.light = !!(LV.wide && s.floaty);', 'p.light = false;', 'float'],
  ['you float in the stops, too', 'sim.js', 'p.light = !!(LV.wide && s.floaty);', 'p.light = !!s.floaty;', 'float'],
  ['jump off a tower and you float all the way down', 'sim.js', [['if (!p.light || (v < 0 && y < p.from - F.below)) return T.gravity;', 'if (!p.light) return T.gravity;'], ['if (p.light && p.v[1] < 0 && p.e[1] < p.from - T.float.below) p.light = false;', '']], '', 'float'],
  ['the marker forgets that you float', 'sim.js', 'G = pull(s.p, e[1] + low + (v[1] - G0 * q / 4) * q / 2, v[1] - G0 * q / 2),', 'G = T.gravity,', 'float'],
  ['the ray gun never runs out', 'sim.js', "if (!(s.kicks > 0)) { s.events.push({ k: 'click' }); return false; }", '', 'float'],
  ['the ray gun kicks in the stops', 'sim.js', '!!(LV.wide && s.ray && s.p.own', '!!(s.ray && s.p.own', 'float'],
  ['a kick makes a door as well', 'hands.js', "if (S.kicking(s)) return S.kick(s, d) ? 'kick' : 'click';", 'if (S.kicking(s)) S.kick(s, d);', 'float'],
  ['thrown by a door, the ray gun kicks instead of making the next one', 'sim.js', 'p.ground = false; p.air = 1; thrown(p); s.trips++;', 'p.ground = false; p.air = 1; s.trips++;', 'float'],
  ['hammer on the ray gun and you are a rocket', 'sim.js', 'Math.max(0, away) * 0.35 + T.kick', 'Math.max(0, away) + T.kick', 'float'],
  ['a shot at the ground pushes you under the island', 'sim.js', 'const f = clamp((d[1] + 0.92) / 0.25, 0, 1); d = norm([d[0] * f, d[1], d[2] * f]);', '', 'float'],
  // the newer places outside
  ['the train leaves without you', 'express.js', 'p.e = add(there(B, l), [0, p.h, 0]);', 'p.e = add(there(A, l), [0, p.h, 0]);', 'places', 'get on at Track 2'],
  ['you keep looking one way while the train turns', 'express.js', 'p.yaw += eye;', '', 'places', 'get on at Track 2'],
  ['the train turns your view even when that is off', 'express.js', 's.steer === false ? 0 : da', 'da', 'places', 'it turns your view'],
  ['the roof of the train is not there', 'sim.js', 'if (s.deck) CLOSE[n++] = s.deck;', '', 'places', 'get on at Track 2'],
  ['step off the train and you stop dead', 'express.js', 's.on = null; p.v = add(p.v, speedOf(i, t));', 's.on = null;', 'places', 'on the roof you walk'],
  ['the train goes right through you', 'express.js', 'if (s.time - (s.hitAt ?? -9) < 1.5) return null;', 'return null;', 'places', 'stand in its way'],
  ['the train goes right through a block', 'places.js', 'b.v = add(mul(q.f, SPEED * 1.1), [0, 8, 0]);', '', 'places', 'whatever lies on the track'],
  ['what you carry stays behind', 'express.js', 'h.c = add(p.e, turn(sub(h.c, was), eye));', '', 'places', 'carrying somebody'],
  ['let go on the train and it drops straight down', 'sim.js', 'add(s.on ? add(s.p.v, LV.pace(s)) : s.p.v,', 'add(s.p.v,', 'places', 'carrying somebody'],
  ['the tour names two places at once', 'places.js', 'o.guide = 4.8;', 'o.guide = 0;', 'places', 'she has something to say'],
  ['the ducks are never happy', 'places.js', 'if (v >= 34) return [10, 10, 10];', '', 'places', 'the harder you land'],
  ['shoot a duck and nothing happens', 'world.js', 'duckShot(s, o, d, far);', '', 'places', 'shoot a duck'],
  ['a hop off the edge gets perfect tens', 'places.js', 'if (v >= 34) return', 'if (v >= 12) return', 'places', 'three boards'],
  ["a block's tens count as yours", 'places.js', "if (sum === 30 && d.who === 'you')", 'if (sum === 30)', 'places', 'a block gets marks'],
  ['up through the hoop counts', 'places.js', 'if (a[1] < c[1] || b[1] >= c[1] || a[1] - b[1] > 3) return false;', 'if (a[1] < c[1] === b[1] < c[1]) return false;', 'places', 'only from above'],
  ['one dunk counts twice', 'places.js', ' && s.time > (b.swish || 0)', '', 'places', 'slam dunk'],
  ['a door up the Car Wash counts as climbing', 'places.js', 's.trips === o.climb.trips && ', '', 'places', 'taking a door on the way up'],
  ['Kevin gets to work wherever you put him', 'places.js', 'inside(b.c, FOOT)', 'true', 'places', 'put him down anywhere else'],
  ['the escalator runs before Kevin was there', 'places.js', "if (o.kevin !== 'done') return;", '', 'places', 'before that'],
  ['the next day Kevin has to start over', 'places.js', "if (b && s.out.feats.has('kevin'))", 'if (false)', 'places', 'carry Kevin'],
  ['a seat short', 'world.js', '[5, 5, 6].forEach(', '[5, 5, 5].forEach(', 'places', 'sixteen lost blocks'],
  // what you hear
  ['music plays down in the stops', 'sound.js', 'if (line !== null) { if (band)', 'if (false) { if (band)', 'under'],
  ['it drips outside, too', 'sound.js', 'under?.stop(2.4);', '', 'under'],
  ['the trains stopped running', 'under.js', 'const KINDS = { train, rats, pipe, lamp };', 'const KINDS = { rats, pipe, lamp };', 'under'],
  ['a rat every second', 'under.js', 'next[k] += rnd(...mix[k]);', 'next[k] += 1;', 'under'],
  ['everything the phone slept through comes at once', 'under.js', 'if (next[k] < now) next[k] = now + dice();', '', 'under'],
  ['the music slider switches the drips off', 'sound.js', 'if (!(vol > 0)) {', 'if (!(vol > 0 && loud > 0)) {', 'under'],
  ['a comment swallows a line of code', 'game.js', "\n    if (e.k === 'card')", " if (e.k === 'card')", 'under', 'somebody noticing'],
  // the goofs
  ['a goof floats above the floor', 'goofs.js', 'all.scale.setScalar(big);', 'all.scale.setScalar(big); all.position.y = .2;', 'goofs', 'stands on the floor'],
  ['his hands stay where they are when he walks off', 'goofs.js', 'if (n < 0) n = bones.push(all[at]) - 1;', 'if (n < 0) n = bones.push(all[at]) - 1; n = 0;', 'goofs', 'nothing falls off'],
  ['he blinks out at the edge of the screen', 'goofs.js', 'new THREE.Vector3(0, .62, 0), 1.15', 'new THREE.Vector3(0, .62, 0), .7', 'goofs', 'always fits'],
  ['Repeat does not wait for Pete', 'goofs.js', 'act(s.t - .5, s.go, s.air)', 'act(s.t, s.go, s.air)', 'goofs', 'Repeat does'],
  ['a goof is as heavy as a whole stop', 'goofs.js', 'fine = smooth;', 'fine = 1.2;', 'goofs', 'light enough'],
  ['every goof does what the last one does', 'goofs.js', 'coat = makeCoat(), seed', 'coat = (makeGoof.all ||= makeCoat()), seed', 'goofs', 'move by themselves'],
  ['Gil has no arms', 'gear.js', '  gil: () => ({ glove', '  gill: () => ({ glove', 'goofs', 'arms for every tool'],
  // the tests
  ['a room that no test player knows', 'levels.js', "name: 'Moving day'", "name: 'Moving night'", 'rooms', 'all 25 have']
];

const run = (dir, suite, only) => new Promise(done => { const p = spawn(process.execPath, [path.join('test', suite + '.test.mjs')], { cwd: dir, env: { ...process.env, QUICK: '1', ONLY: only || '' } }); let out = ''; const t = setTimeout(() => { out += '\nFAIL it never finished'; p.kill('SIGKILL'); }, 240000); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { clearTimeout(t); done({ code, out }); }); });
const copy = dir => fs.cpSync(home, dir, { recursive: true, filter: f => !/\/(shots|node_modules)(\/|$)/.test(f) || f === home });
const todo = BREAKS.filter(b => b[0].toLowerCase().includes(want) || b[4].split(' ').includes(want)), box = fs.mkdtempSync(path.join(os.tmpdir(), 'rft-breaks-')); let missed = 0, n = 0; const COVER = !!process.env.COVER, all = new Set(), tripped = new Set();
if (process.env.FIND) { for (const [what, file, a, b] of todo) { let text = fs.readFileSync(path.join(home, file), 'utf8'); for (const [from, to] of Array.isArray(a) ? a : [[a, b]]) { if (text.split(from).length !== 2) { missed++; console.log(`FAIL ${what}: ${text.split(from).length - 1} times in ${file}: ${from.slice(0, 90)}`); } text = text.replace(from, () => to); } } console.log(missed ? missed + ' to fix' : `all ${todo.length} still know what to break`); process.exit(missed ? 1 : 0); }
async function worker(id) {
  while (n < todo.length) {
    const [what, file, a, b, suites, only] = todo[n++], dir = path.join(box, 'w' + id); fs.rmSync(dir, { recursive: true, force: true }); copy(dir); const f = path.join(dir, file); let text = fs.readFileSync(f, 'utf8'), by = '', lost = 0;
    for (const [from, to] of Array.isArray(a) ? a : [[a, b]]) { if (text.split(from).length !== 2) lost++; text = text.replace(from, () => to); } if (lost) { missed++; console.log('FAIL', what + `: can't find what to break in ${file}, fix this list`); continue; } fs.writeFileSync(f, text);
    for (const s of suites.split(' ')) { const r = await run(dir, s, only); if (/nothing ran/.test(r.out)) continue; if (r.code !== 0) { by = s + ': ' + (r.out.split('\n').find(l => l.startsWith('FAIL')) || r.out.trim().split('\n')[0] || 'crashed').slice(0, 90); if (!COVER) break; } for (const l of COVER ? r.out.split('\n') : []) if (/^(ok {3}|FAIL )/.test(l)) { const t = s + ': ' + l.slice(5).split('  (')[0].replace(/ \d+ s$/, '').trim(); all.add(t); if (l[0] === 'F') tripped.add(t); } }
    if (!by) missed++; console.log(by ? 'ok  ' : 'FAIL', what + (by ? `  (caught by ${by})` : `: nobody noticed (${suites})`));
  }
}
// a test that fails anyway would "notice" everything, so first they all have to pass with nothing broken
{ const pairs = [...new Set(todo.flatMap(([, , , , suites, only]) => suites.split(' ').map(s => s + '|' + (only || ''))))].filter(p => p.endsWith('|') || !todo.some(b => b[4].split(' ').includes(p.split('|')[0]) && !b[5])); let i = 0; const dir = path.join(box, 'whole'); copy(dir);
  await Promise.all([0, 1].map(async () => { while (i < pairs.length) { const [s, only] = pairs[i++].split('|'), r = await run(dir, s, only); if (r.code !== 0 && !/nothing ran/.test(r.out)) { missed++; console.log(`FAIL ${s}${only ? ', ' + only : ''} fails with nothing broken: ${(r.out.split('\n').find(l => l.startsWith('FAIL')) || '').slice(0, 90)}`); } } })); if (missed) { fs.rmSync(box, { recursive: true, force: true }); process.exit(1); } }
await Promise.all([...Array(Math.max(1, Math.min(4, os.cpus().length))).keys()].map(worker)); fs.rmSync(box, { recursive: true, force: true });
console.log(missed ? `${missed} of ${todo.length} broken rules went unnoticed` : `all ${todo.length} broken rules got caught`); process.exitCode = missed || !todo.length ? 1 : 0;
if (COVER) { const never = [...all].filter(t => !tripped.has(t)).sort(); console.log(never.length ? `${never.length} of ${all.size} tests were never tripped:\n  ` + never.join('\n  ') : `every one of the ${all.size} tests got tripped at least once`); }
