// The first minutes outside, read along: does the game say the right thing before you need it? With the pretend player.
import assert from 'node:assert/strict'; import * as S from '../sim.js'; import { WORLD, homeCount } from '../world.js'; import { Guide, homePortal } from '../guide.js'; import { Player, f1 } from './player.mjs'; import { suite, dice, SEED } from './kit.mjs';
import { pin } from '../stunts.js';
const { test, end } = suite();
// a player who reads. g.says: what's on the screen, g.read: every line so far and when it came up
const reader = () => { dice(SEED); const g = new Player('out'), guide = new Guide(); g.guide = guide; g.read = []; g.says = ''; g.watch = () => { const t = guide.line(g.s, g.hands, 1 / 60); if (t !== g.says) { g.says = t; if (t) g.read.push([+g.s.time.toFixed(1), t]); } }; return g; };
const when = (g, word) => g.read.find(([, t]) => t.includes(word))?.[0] ?? Infinity, all = g => g.read.map(([t, x]) => `${t}: ${x}`).join(' / ');

test('somebody new brings Pip home by doing what it says', () => {
  const g = reader(), pip = g.body('Pip'); g.wait(1); assert(/lost/.test(g.says), g.says); g.wait(5); assert(/Walk over/.test(g.says), g.says);
  g.go(pip.c[0], pip.c[2] + 2, { near: .6 }); g.frame(); assert(/pick Pip up/.test(g.says), g.says); g.take(pip); g.frame(); assert(/Carry Pip to the light/.test(g.says), g.says);
  g.go(0, 20, { near: .5 });
  assert(!g.guide.hideArrow(g.s,11),'still outside the plaza');
  g.go(0, 8, { near: 1, stop: () => /Set him down/.test(g.says) }); g.frame(); assert(/Set him down/.test(g.says), g.says); assert(g.guide.hideArrow(g.s,6)); g.grabButton(); assert(g.until(() => pip.homed, 6), 'he never took his seat'); assert(g.s.time < 25, 'took ' + g.s.time.toFixed(0) + ' s'); g.wait(1);
  assert(/leave that door behind/.test(g.says), 'and then it says: ' + g.says); return 'home after ' + g.s.time.toFixed(0) + ' s, ' + g.read.length + ' lines';
});
test('then it teaches leaving a portal at home, before you need it', () => {
  const g = reader(); g.wait(1); g.look([5, 6, 0]); g.press(0); g.wait(3.4); assert(when(g, 'Leave one door on the plaza') < 4.5, 'first shot, nothing said: ' + all(g)); g.go(0, 16, { near: .5, max: 12 }); g.portal(0, [-4, .14, 11.4], 1.6); g.frame(); assert.equal(homePortal(g.s), 0); g.wait(.5); assert(/^Yellow stays here\. Shoot Pink/.test(g.says), g.says);
  // taps never move the one at home, however many there are
  const home = [...g.s.portals[0].c]; for (const at of [[4, 0, 18], [-6, 0, 22], [3, 0, 24], [6, 0, 17]]) { g.look(at, .2); g.tap(at); g.until(() => !g.s.fly.length, 1); } assert.deepEqual(g.s.portals[0].c, home, 'a tap moved the home portal'); assert(g.s.portals[1]); return 'says so ' + when(g, 'Leave one') + ' s in';
});
test('carrying somebody far away: the quick way home, step by step', () => {
  const g = reader(); g.go(0, 16, { near: .5, max: 12 }); g.portal(0, [-4, .14, 11.4], 1.6); g.go(4, 24, { near: .6 }); const pip = g.body('Pip'); g.take(pip); g.go(10, 30, { near: .8 }); g.wait(.3); assert(/^Set Pip down, shoot Pink next to you/.test(g.says), g.says);
  g.look([10, .3, 26]); g.wait(.2); g.grabButton(); g.portal(1, [7, 0, 30], 2); g.take(pip); g.frame(); assert(/^Walk Pip through Pink\. The other side is home/.test(g.says), g.says); g.into(1); assert(g.at[2] < 15, 'came out at ' + f1(g.at)); g.settle(); if (g.s.held) g.grabButton(); assert(g.until(() => homeCount(g.s) === 1, 6), 'not home: ' + f1(pip.c)); return 'done in ' + g.s.time.toFixed(0) + ' s';
});
test('it goes by seconds, not by pictures', () => { // a phone at 30 pictures a second has to get the same help at the same time
  const out = [60, 30, 20].map(fps => { dice(SEED); const g = new Player('out'), s = g.s, guide = new Guide(), log = []; let was = ''; for (let i = 0; i < 40 * fps; i++) { g.hands.frame(1 / fps, {}, false); s.events.length = 0; const t = guide.line(s, g.hands, 1 / fps); if (t !== was) { was = t; log.push([t, i / fps]); } } return log; });
  for (const o of out) { assert.deepEqual(o.map(x => x[0]), out[0].map(x => x[0])); o.forEach(([t, at], i) => assert(Math.abs(at - out[0][i][1]) < .2, `"${t}" at ${at.toFixed(1)} s instead of ${out[0][i][1].toFixed(1)}`)); } return out[0].map(([t, at]) => `${at.toFixed(0)} s "${t.slice(0, 22)}"`).join(', ');
});
test('the first goof you meet: where the list is. And a sock that belongs to somebody', () => {
  const g = reader(), nub = g.body('nub'); g.p.e = [nub.c[0] - 2.4, nub.c[1] - .74 + 1.66, nub.c[2] + 1]; g.p.v = [0, 0, 0]; g.sign(); g.until(() => g.s.time > 27.5, 30); assert(/menu, under To do/.test(g.says), g.says); g.wait(10); assert(!/under To do/.test(g.says)); assert(when(g, 'under To do') > 25, 'not while Pip is waiting');
  const h = reader(), r = h.body('righty'), p = h.p; r.pin = false; h.s.time = 60; p.e = [r.home[0], r.home[1] + 1.2, r.home[2] + 1.3]; p.v = [0, 0, 0]; h.s.held = r; r.held = true; h.sign(); h.frame(); assert(/Lefty misses him/.test(h.says), h.says); const l = h.body('lefty'); p.e = [l.c[0] + 5, l.c[1] + 1, l.c[2] + 5]; h.sign(); h.frame(); assert(/together/.test(h.says), h.says);
});
test('the signs and the painted spot are where they say', () => { const near = (re, at) => { const q = WORLD.signs.find(s => re.test(s.text)); assert(q, 'no sign ' + re); assert(Math.hypot(q.at[0] - at[0], q.at[2] - at[2]) < 9, `${q.text} is at ${f1(q.at)}`); assert(q.k > 1.5, q.text + ' is small'); }; near(/LEAVE A DOOR/, [-4, 0, 11]); near(/BLOCKS GO HERE/, [0, 0, 10]); near(/LOST/, [0, 0, 28]); const g = reader(); g.go(0, 16, { near: .5, max: 12 }); g.portal(1, [-4, .14, 11.4], .5); assert.equal(homePortal(g.s), 1, 'the painted spot does not count as home'); });
test('arrival instructions survive nearby rides', () => {
  const g = reader().wait(.5);
  for (const [name, activity] of [["Tiny's Place", 'Get past the guard'], ['Big Block view', 'Aim for the giant']]) {
    g.travel(name).wait(.4);
    assert(g.s.out.dock, name);
    assert.equal(g.says, name+' · '+activity);
  }
});
test('ride back only suggested when facing the return ramp', () => {
  const g = reader().wait(.5).go(9,33).go(15,36);
  g.look([13,1.6,40]);
  assert.match(g.says,/Zip line → Lower Deck/);
  assert(g.until(()=>g.s.crossing,2,()=>g.toward(13,40)));
  assert(g.until(()=>!g.s.crossing && g.p.ground,5));
  assert.match(g.says,/Lower Deck · Find the old train/);
  // Stay until the four-second arrival and six-second onboarding cues expire.
  // The lost block is still on Home, across a gap you cannot walk over.
  const landing=g.read.length;
  g.wait(11);
  assert.equal(g.s.out.dock?.to,'Home');
  assert(!g.read.slice(landing).some(([,tip])=>/Zip line → Home|Walk over to him/.test(tip)),all(g));
  g.look([13,1.6,40]);
  assert.match(g.says,/Zip line → Home/);
});
test('catapult keeps its destination during flight and on landing', () => {
  const g = reader().wait(.5).travel('Goat Field');
  g.go(39,-14).look([41,1.6,-14]);
  assert(g.until(()=>g.s.crossing,1,()=>g.toward(41,-14)));
  g.wait(.7);
  assert(!g.p.ground && !g.s.crossing);
  assert.match(g.says,/Catapult → Goat Rock/);
  assert(g.guide.hideArrow(g.s,20));
  assert(g.until(()=>g.p.ground,4));
  g.wait(1);
  assert.match(g.says,/Goat Rock/);
  assert(!g.guide.hideArrow(g.s,20));
  assert(!/Catapult → Home/.test(g.says));
});
test('race progress stays visible when passing a ramp', () => {
  const g = reader().wait(.5);
  pin(g.s,'lap');
  g.go(9,34).go(15,36).look([13,1.6,40]);
  assert(g.s.out.dock && g.s.out.club.race.next===1);
  assert.match(g.says,/Last train · 1\//);
});
test('bridge directions still work after the Express', () => {
  const g = reader().wait(.5).travel('Gum Garden').wait(5.5);
  g.go(-41,14).go(-51,14);
  assert.match(g.says,/Suspension bridge → Court/);
  g.look([-41,1.6,14]);
  assert.match(g.says,/Suspension bridge → Gum Garden/);
});
end();
