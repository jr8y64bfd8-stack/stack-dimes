// Damaged saves, a phone that won't store anything, and a phone that shuts the game down without a word. In the real page.
import { open, done } from './shots.mjs';
const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n, x); if (!c) process.exitCode = 1; };
const GOOD = JSON.stringify({ best: { Boing: 31.2, 'Mind the gap': 12.5 }, last: 11, world: { feats: ['first'], pops: [0, 4], best: {}, seen: ['Home'], falls: 3, home: ['Pip'], plus: false } });
const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('rft-save'))), card = p => p.evaluate(() => [...document.querySelectorAll('.card')].filter(c => !c.hidden).map(c => c.id).join());

// broken settings, good progress. Picking a room used to write an empty save over the good one
{ const { b, p, errs } = await open(396, 755, { store: { 'rft-set': '{', 'rft-save': GOOD } }); ok('broken settings: Play works', !(await p.isDisabled('#play')) && await p.textContent('#play') === 'Keep going');
  await p.tap('#roomsBtn2'); await p.tap('.tile:nth-child(2)'); const d = await stored(p); ok('and picking a room keeps every time and block', d.best.Boing === 31.2 && d.best['Mind the gap'] === 12.5 && d.world.home[0] === 'Pip' && d.last === 1, JSON.stringify(d).slice(0, 90));
  ok('the unreadable text is still there, put aside', await p.evaluate(() => JSON.parse(localStorage.getItem('rft-odd'))['rft-set'][0] === '{')); ok('no errors', !errs.length, errs[0]); await b.close(); }

// saves that used to stop the game from starting at all
for (const [name, save] of [['best is null', '{"best":null}'], ['a list instead of a save', '[1,2]'], ['cut in half', GOOD.slice(0, 40)], ['wrong kinds everywhere', '{"best":{"Boing":"fast","Look up":9},"last":"three","world":{"home":{},"feats":2,"pops":"all","best":[],"seen":null}}']]) {
  const { b, p, errs } = await open(396, 755, { store: { 'rft-save': save } }); await p.tap('#roamBtn2'); await p.waitForFunction(() => __roomTest.s.out, null, { timeout: 90000 }); await p.evaluate(() => { for (let i = 0; i < 30; i++) __roomTest.tick(1 / 60); __roomTest.draw(); });
  const d = await stored(p); ok(`${name}: the game starts, and so does free roam`, !errs.length && await p.evaluate(() => document.body.classList.contains('out')) && typeof d.best === 'object' && (!save.includes('Look up') || d.best['Look up'] === 9), errs[0] || ''); await b.close();
}

// a phone that refuses to store anything still plays, and says so
{ const { b, p, errs } = await open(396, 755); await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); }); await p.reload(); await p.waitForFunction(() => !document.getElementById('play').disabled); await p.tap('#play'); await p.evaluate(() => { for (let i = 0; i < 20; i++) __roomTest.tick(1 / 60); }); await p.tap('#menuBtn');
  ok('no storage: plays anyway and warns you', !errs.length && await p.isVisible('#menu .warn'), errs[0] || await p.textContent('#menu .warn')); await b.close(); }

// the phone kills the game while you carry somebody. No goodbye, no pause, nothing gets to run
{ const { b, p } = await open(396, 755, { store: { 'rft-save': GOOD } }), run = (p, n) => p.evaluate(n => { const t = __roomTest; for (let i = 0; i < n; i++) t.tick(1 / 60); }, n); await p.tap('#roamBtn2'); await p.waitForFunction(() => __roomTest.s.out, null, { timeout: 90000 }); await run(p, 30);
  const who = await p.evaluate(() => { const t = __roomTest, s = t.s, S = t.S, b = s.bodies.find(b => b.it?.lost?.name === 'Mutton'); s.p.e = [b.c[0], b.c[1] + 1.3, b.c[2] + 1.6]; s.p.v = [0, 0, 0]; s.p.yaw = 0; s.p.pitch = -.7; for (let i = 0; i < 20; i++) t.tick(1 / 60); t.hands.grab(); return s.held?.it?.lost?.name; });
  await p.evaluate(() => { const s = __roomTest.s; s.p.e = [3.3, 1.6, 30.4]; s.held.c = [3.3, 1.1, 29]; }); await run(p, 60 * 11); // carried him somewhere else, and stood around for eleven seconds
  await p.goto('chrome://crash').catch(() => {}); const two = await open(396, 755, { again: p.context() }); await two.p.tap('#roamBtn2'); await two.p.waitForFunction(() => __roomTest.s.out, null, { timeout: 90000 });
  const at = await two.p.evaluate(() => { const s = __roomTest.s, b = s.bodies.find(b => b.it?.lost?.name === 'Mutton'); return { c: b.c, home: b.home, pip: s.bodies.find(b => b.it?.lost?.name === 'Pip').homed }; });
  ok('killed while carrying Mutton: he is where you last stood, and Pip still has his seat', who === 'Mutton' && Math.hypot(at.c[0] - 3.3, at.c[2] - 30.4) < 1 && at.pip === 1, JSON.stringify(at.c)); ok('finished rooms are still finished', (await stored(two.p)).best.Boing === 31.2); await two.b.close(); }

// two tabs of the game on one phone. The older one saves last
{ const { b, p } = await open(396, 755, { store: { 'rft-save': GOOD } }), two = await open(396, 755, { again: p.context() }); await two.p.evaluate(() => { const t = __roomTest; t.saved.best['Look up'] = 8; t.memory.save(); }); await p.tap('#roomsBtn2'); await p.tap('.tile:nth-child(3)'); const d = await stored(p); ok('an old tab can not undo what a newer one finished', d.best['Look up'] === 8 && d.best.Boing === 31.2); await b.close(); }
// the phone takes the 3D away while the game is still loading
{ const lose = times => `{ const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { const gl = get.call(this, kind, ...a), n = +(sessionStorage.took || 0); if (this.id !== 'game' || !gl || n >= ${times} || gl.rigged) return gl; gl.rigged = 1; const src = gl.shaderSource; let k = 0; gl.shaderSource = function (...b) { if (++k === 12) { sessionStorage.took = n + 1; gl.getExtension('WEBGL_lose_context').loseContext(); throw TypeError('3D is gone'); } return src.apply(this, b); }; return gl; }; }`;
  const { b, p } = await open(396, 755, { init: lose(1), store: { 'rft-save': GOOD } }); ok('3D gone while loading: it loads again by itself', await p.evaluate(() => sessionStorage.took === '1' && !document.getElementById('play').disabled && sessionStorage.tries === undefined)); ok('with everything you finished', (await stored(p)).best.Boing === 31.2); await b.close();
  const two = await open(396, 755, { init: lose(99), stuck: true }); await two.p.waitForFunction(() => document.getElementById('play').textContent === "Didn't load", null, { timeout: +(process.env.WAIT || 90000) }); await two.p.waitForTimeout(2500); ok('gone every time: it stops after three and says what to do', await two.p.evaluate(() => sessionStorage.took === '3' && !document.getElementById('err').hidden && /other apps/.test(document.getElementById('err').textContent))); await two.b.close(); }
done();
