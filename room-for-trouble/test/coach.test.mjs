// The tutorial (coach.js) and the announcer (pa.js). Somebody who has never seen the game does exactly what the coach says, and nothing else,
// and has to get out of the first five stops that way.
import assert from 'node:assert/strict'; import * as S from '../sim.js'; import { LEVELS, airOf } from '../levels.js'; import { Coach, STEPS } from '../coach.js'; import { Announcer, LINES, NOSY } from '../pa.js'; import { Player, FRAME, f1 } from './player.mjs'; import { suite, dice, SEED, QUICK } from './kit.mjs';
const { test, end } = suite();

// a spot right in front of the train, and whether you're lined up with it
const front = () => { const H = S.LV.hall; return [(H.min[0] + H.max[0]) / 2, H.max[2] + 1.3]; }, lined = g => { const [x, z] = front(); return Math.abs(g.at[0] - x) < .5 && g.at[2] < z + .6; };
// does what it's told. slow: how long it takes to read, in seconds. wrong: how often it shoots somewhere else first. touch: "Touching a wall shoots" is on
// begin: gets the room into some state first
function pupil(room, seed, { slow = .5, wrong = 0, touch = false, watch, begin } = {}) {
  dice(seed); const g = new Player(room, { touch }); if (begin) { g.settle(); begin(g.s, g); g.sign(); } const c = new Coach({ tap: touch }), told = []; c.start(g.s); let yaw = g.p.yaw, pitch = g.p.pitch, last = ''; g.watch = () => { c.frame(FRAME, Math.abs(g.p.yaw - yaw) + Math.abs(g.p.pitch - pitch)); yaw = g.p.yaw; pitch = g.p.pitch; watch?.(g, c); };
  const near = (at, d) => Math.hypot(g.at[0] - at[0], g.at[2] - at[2]) < d;
  let spotted = [0, 0], since = 0; const stuck = () => { const [x, , z] = g.at; if (Math.hypot(x - spotted[0], z - spotted[1]) > .5) { spotted = [x, z]; since = g.s.time; } return g.p.ground && g.s.time - since > 2; }; // (something in the way: anybody would walk around it)
  while (!g.won) {
    if (g.s.time > 90) g.fail(`still at it. The coach says: ${c.now?.text}. Doors: ${g.s.portals.map(p => (p ? f1(p.c) : 'none')).join(' and ')}`); const n = c.now; if (!n) { g.frame(); continue; } if (n.text !== last) { last = n.text; told.push(n.text); g.note(n.text); if (n.do !== 'fly') g.wait(slow * (.6 + Math.random() * .8)); continue; }
    if (n.do === 'look') g.frame({ dyaw: .03 }); else if (n.do === 'walk') g.frame({ y: .7 }); else if (!n.spot && n.do !== 'drop') g.frame();
    else if (n.do === 'door') { if (Math.random() < wrong) { g.look(S.add(g.at, S.norm([Math.random() - .5, Math.random() - .5, Math.random() - .5])), .3); g.press(Math.random() < .5 ? 0 : 1); g.wait(.5); continue; } if (!g.p.ground) g.frame(); else if (touch) { g.tap(n.spot); g.wait(.45); } else { g.look(n.spot, .02); g.need(/Yellow|Pink/.test(n.text) ? n.text.includes(['Yellow', 'Pink'][n.which]) : true, `it says "${n.text}" and points at ${['Yellow', 'Pink'][n.which]}`); g.press(n.which); g.wait(.45); } }
    else if (n.do === 'grab') { if (g.s.canGrab) g.grabButton(); else if (near(n.spot, 1.75)) { g.look(n.spot, .06); g.grabButton(); g.wait(.3); } else g.frame({ ...g.toward(n.spot[0], n.spot[2]), ...g.swipe(n.spot) }); }
    else if (n.do === 'drop') { if (!n.spot) { g.grabButton(); g.wait(.4); continue; } const k = n.spot, dx = g.at[0] - k[0], dz = g.at[2] - k[2], l = Math.hypot(dx, dz) || 1; if (!g.walk(k[0] + dx / l * 1.35, k[2] + dz / l * 1.35, { near: .12, slow: true, max: 4 })) continue; g.look([k[0], k[1] + .1, k[2]], .03); g.wait(.3); if (g.s.held) g.grabButton(); g.wait(1.6); }
    else if (n.do === 'go' && g.p.ground && !lined(g)) { const [x, z] = front(); g.frame({ ...g.toward(x, z), ...g.swipe([x, g.at[1], z]) }); }
    else if (/into|back|go|ram|edge/.test(n.do) && stuck()) { const way = Math.random() < .5 ? -1 : 1; g.wait(.5, { x: way * .9, y: -.3 }); g.wait(.5, { x: way * .4, y: .9 }); since = g.s.time; }
    else { const spot = n.do === 'into' && Math.abs((g.s.portals.find(p => p && S.len(S.sub(p.c, n.spot)) < .01) || { n: [0, 1, 0] }).n[1]) < .5 ? S.add(n.spot, S.mul(g.s.portals.find(p => p && S.len(S.sub(p.c, n.spot)) < .01).n, -.6)) : n.spot; g.frame({ ...(n.do === 'jump' && !g.p.ground ? g.toward(spot[0], spot[2], .2) : g.toward(spot[0], spot[2])), ...g.swipe([spot[0], n.do === 'go' || n.do === 'ram' ? g.at[1] : spot[1], spot[2]]) }); }
  } return { g, c, told };
}
const RUNS = QUICK ? 2 : 8;
for (const name of Object.keys(STEPS)) test(`${name}: doing what the coach says gets you out`, () => { const t = []; let most = 0; for (let r = 0; r < RUNS; r++) { const { g, told } = pupil(name, SEED * 700 + r); t.push(g.s.time); most = Math.max(most, new Set(told).size); } assert(most >= 3, 'it hardly said anything'); return `${RUNS} of ${RUNS}, ${Math.min(...t).toFixed(0)} to ${Math.max(...t).toFixed(0)} s, up to ${most} things to say`; });
test('it works for somebody who switched touching a wall on, too', () => { for (const name of Object.keys(STEPS)) for (let r = 0; r < (QUICK ? 1 : 3); r++) { const { told } = pupil(name, SEED * 900 + r, { touch: true }); assert(!told.some(t => /press (Yellow|Pink)/i.test(t)), 'it still talks about the buttons'); } });
test('the exit shelf stays solved after repainting, until you fall off', () => {
  const g = new Player('Look up'), c = new Coach();
  c.start(g.s);
  g.watch = () => c.frame(FRAME);
  g.wait(2.5).portal(0, [0, 8, -4.6]).portal(1, [0, 0, 9.8]).into(1).settle();
  assert.equal(c.now.do, 'go');
  // Replace the ceiling door. Both doors are floors now, but the train is right here.
  g.portal(0, [4, 4.5, -4]).wait(.2);
  assert.equal(c.now.do, 'go', c.now.text);
  g.go(0, -1.3).settle();
  assert(g.p.ground && g.feet < .1);
  assert.equal(c.now.do, 'door');
  assert.match(c.now.text, /ceilings/);
});
test('lined up right: the coach can tell', () => { const g = new Player('Mind the gap'), c = new Coach(); c.start(g.s); g.settle(); for (let i = 0; i < 90; i++) { g.frame({ dyaw: .02, y: .6 }); c.frame(FRAME, .02); } assert.equal(c.now.do, 'door'); const see = at => { g.look(at, .03); return c.fits(S.aim(g.s, c.which, g.at, S.forward(g.s)).spot); }; assert(see([-2.5, 1.07, -11]), 'over there is right'); assert(!see([-4, 1.07, 2]), 'over here is wrong'); assert.equal(c.which, 0); g.look([-2.5, 1.07, -11], .03); g.press(1); g.until(() => !g.s.fly.length, 1); c.frame(FRAME); assert.equal(c.which, 0, 'Pink is over there, so now it is Yellow'); assert(c.now.text.includes('Yellow'), c.now.text); assert(see([-4, 1.07, 2])); });
// things that go wrong for real people, and what it says then
const free = s => { S.LV.bangs[0].on = true; const b = s.bodies[0]; b.off = b.hid = false; b.v = [0, 0, 0]; return b; }, stand = (s, e) => { s.p.e = e; s.p.v = [0, 0, 0]; }, TROUBLE = [
  ['Mind the gap', 'you fell in the gap', /That was the gap/, s => stand(s, [1, -2.4, -3])],
  ['Mind the gap', 'you fell in the gap and stand right under the edge', /That was the gap/, s => stand(s, [1, -2.4, -5.6])],
  ['Mind the gap', 'you fell in right by a column', /That was the gap/, s => stand(s, [5.6, -2.4, -3])],
  ['Mind the gap', 'you fell in at the far end', /That was the gap/, s => stand(s, [19.4, -2.4, -5.5])],
  ['Mind the gap', 'you walked into the tunnel', /Step over here first/, s => stand(s, [-27, -2.4, -3])],
  ['Fall fast', 'you are at the bottom, under the edge', /so you can see the ceiling/, s => stand(s, [-.9, -14.4, 1.6])],
  ['Heavy lifting', 'you stand right by the glass', /Something is in the way/, s => { free(s).c = [-3, .31, 2]; stand(s, [1.6, 1.6, -3.2]); }],
  ['Heavy lifting', 'he missed the scale', /He missed the scale/, s => { free(s).c = [3, .31, -5.2]; stand(s, [0, 1.6, 2]); }],
  ['Heavy lifting', 'you are behind the glass, and he is not', /Now you are in there/, s => { free(s).c = [-3, .31, 2]; stand(s, [4.6, 1.6, -1.9]); }],
  ['Heavy lifting', 'you are both behind the glass', /both in there/, s => { free(s).c = [3, .31, -5.2]; stand(s, [4.6, 1.6, -1.9]); }]];
test('when it goes wrong: it notices, says so, and gets you out', () => { for (const [room, what, says, begin] of TROUBLE) for (let r = 0; r < (QUICK ? 1 : 3); r++) { let got; try { got = pupil(room, SEED * 1700 + r, { begin }); } catch (e) { throw new Error(`${room}, ${what}: ${e.message}`); } assert(got.told.some(t => says.test(t)), `${room}, ${what}: it only said ${got.told.join(' > ')}`); if (room === 'Mind the gap') assert(!got.told.some(t => /one over here/.test(t)), 'you are across already'); } return TROUBLE.length + ' kinds of trouble'; });
test('it keeps up with somebody who shoots all over the place', () => { let n = 0; for (const name of Object.keys(STEPS)) for (let r = 0; r < (QUICK ? 1 : 4); r++) { try { pupil(name, SEED * 1300 + r * 17, { wrong: .4 }); n++; } catch (e) { throw new Error(`${name}, try ${r + 1}: ${e.message}`); } } return n + ' runs'; });
test('one short thing at a time', () => { for (const [name, list] of Object.entries(STEPS)) for (const k of list) { for (const tap of [false, true]) { const t = typeof k.text === 'function' ? k.text({ left: false, which: 0, tap }) : k.text; assert(t.length <= 82, `${name}: "${t}" is ${t.length} letters`); assert((t.match(/[.!?]/g) || []).length <= 2, `${name}: "${t}" is a speech`); } } });
test('left-handed: the thumbs change sides', () => { const c = new Coach({ left: true }); S.newState(0); const s = S.newState(0); s.p.ground = true; c.start(s); c.frame(FRAME); assert.match(c.now.text, /left thumb/); });
test('it only teaches the first five, and it can be told to go away', () => { for (const [i, l] of LEVELS.entries()) { const s = S.newState(i), c = new Coach(); s.p.ground = true; c.start(s); c.frame(FRAME); assert.equal(!!c.now, i < 5, `stop ${i + 1}, ${l.name}`); c.stop(); c.frame(FRAME); assert(!c.now); } });

// ---------- Doris ----------
const beats = l => l.split('|'), ALL = [...Object.values(LINES.enter).flat(), ...Object.entries(LINES).filter(([k]) => k !== 'enter').flatMap(([, v]) => v), ...Object.values(NOSY).flatMap(o => Object.values(o))];
test('every stop has its own way of being announced', () => { for (const l of LEVELS) assert(LINES.enter[l.name]?.length >= 2, l.name); assert.equal(Object.keys(LINES.enter).length, LEVELS.length); });
test('every line has a pause in it, and both halves fit on the sign', () => { for (const l of ALL) { const b = beats(l); assert(b.length >= 2 && b.length <= 3, l); for (const h of b) assert(h.length <= 62 && h === h.trim(), `"${h}" is ${h.length} letters`); } assert.equal(new Set(ALL).size, ALL.length, 'the same line twice'); return ALL.length + ' lines'; });
const run = (a, sec, o) => { const said = []; let was = null; for (let i = 0; i < sec * 60; i++) { a.tick(1 / 60, o); if (a.now && a.now !== was) said.push(a.now.halves.map(h => h.text).join('|')); was = a.now; } return said; };
test('she never talks all the time, and never says the same thing twice in a row', () => { dice(SEED); const seen = {}, a = new Announcer(seen), s = S.newState(0), said = []; a.start(s); let talking = 0; for (let i = 0; i < 60 * 240; i++) { if (i % 90 === 0) a.hear({ k: 'splat', v: 14 }); s.time += 1 / 60; const was = a.now; a.tick(1 / 60, { moving: true }); if (a.now) talking++; if (a.now && a.now !== was) said.push(a.now.halves[0].text); } assert(said.length > 6, 'she said ' + said.length + ' things'); for (let i = 1; i < said.length; i++) assert(said[i] !== said[i - 1], said[i]); const part = talking / (60 * 240); assert(part < .42, `${Math.round(part * 100)}% of the time`); return `${said.length} things in 4 minutes, talking ${Math.round(part * 100)}% of the time`; });
test('wander off and she has something to say about it, once', () => {
  for (const [name, all] of Object.entries(NOSY)) assert(LEVELS.some(l => l.name === name), name + ' is not a stop'); let n = 0;
  for (const [i, L] of LEVELS.entries()) { if (!L.nosy) { assert(!NOSY[L.name], L.name + ' has lines and no places'); continue; } assert.deepEqual(Object.keys(L.nosy).sort(), Object.keys(NOSY[L.name] || {}).sort(), L.name);
    for (const [k, where] of Object.entries(L.nosy)) for (const b of [where].flat()) { n++; dice(SEED + n); const s = S.newState(i), a = new Announcer(); a.start(s); let at = null; for (let j = 0; j < 4000 && !at; j++) { const e = [0, 1, 2].map(q => b.min[q] + Math.random() * (b.max[q] - b.min[q])), h = S.castWalls(e, [0, -1, 0], 6)?.t; if (h > 1.5 && h < 1.75 && airOf(L).some(q => S.inside(e, q, -.3)) && !S.inSolid(e)) at = e; } assert(at, `${L.name}: nobody can stand in ${k}`);
      run(a, 12, { moving: true }); s.p.e = at; const said = run(a, 9, { moving: true, busy: true }); assert.deepEqual(said, [NOSY[L.name][k]], `${L.name}, ${k}`); s.p.e = [...L.start.slice(0, 3)]; s.p.e[1] += 1.6; run(a, 2, {}); s.p.e = at; assert(!run(a, 9, { moving: true, busy: true }).length, 'she says it again'); } } assert(n >= 20, 'only ' + n); return n + ' places'; });
test('a list runs out before it starts over', () => { dice(SEED); const a = new Announcer(); a.start(S.newState(0)); const got = Array.from({ length: LINES.idle.length }, () => a.pick('idle')); assert.equal(new Set(got).size, LINES.idle.length); });
test('she waits while somebody explains something, but not for a big moment', () => { dice(SEED); const a = new Announcer(); a.start(S.newState(4)); run(a, 9, { busy: true }); a.rest = 0; a.hear({ k: 'splat', v: 15 }); assert.equal(run(a, 3, { busy: true }).length, 0); a.hear({ k: 'bang', v: 9, box: { look: 'board' } }); assert.equal(run(a, 3, { busy: true }).length, 1); });
test('stuck for a while: the stop\'s own hints, one after the other', () => { dice(SEED); const s = S.newState(7), a = new Announcer(); a.start(s); const said = run(a, 400, { moving: true }), h = LEVELS[7].hints; assert(h.every(x => said.some(t => t.endsWith(x))), 'not every hint came up'); assert(said.findIndex(t => t.endsWith(h[0])) < said.findIndex(t => t.endsWith(h[1]))); });
test('switched off she says nothing', () => { const a = new Announcer(); a.on = false; a.start(S.newState(3)); assert.equal(a.next, null); a.hear({ k: 'win' }); assert.equal(run(a, 120, { moving: false }).length, 0); });
test('the last stop keeps both punchlines hidden until their cues', () => {
  const a = new Announcer();
  a.start(S.newState(24));
  a.hear({ k: 'win' });
  a.tick(.5);
  const n = a.now;
  assert.equal(n.halves.length, 3);
  n.t = n.halves[1].at - .01;
  assert.equal(a.captionRows[1], '');
  n.t += .02;
  assert.equal(a.captionRows[1], 'I');
  n.t = n.T;
  assert.equal(a.captionRows[1], 'I do not know what I do now. Hello?');
});
test('the first eligible hard landing sets up the late suitcase once', () => {
  const a = new Announcer(), s = S.newState(2);
  a.start(s); s.time = 10;
  a.next = null;
  a.hear({ k: 'land', v: 15 });
  assert.equal(a.next, null);
  a.hear({ k: 'land', v: 19 });
  a.tick(1.1);
  assert.equal(a.now.halves[1].text, 'Your luggage is still upstairs.');
  assert.notEqual(a.pick('drop'), LINES.drop[0]);
});
end();
