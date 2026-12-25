// Pausing in mid-air, leaving the app, Reduce Motion, left-handed, and what a screen reader hears. In the real page.
import { open, done, land } from './shots.mjs';
const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n, x); if (!c) process.exitCode = 1; };
const card = p => p.evaluate(() => [...document.querySelectorAll('.card')].filter(c => !c.hidden).map(c => c.id).join() || 'none'), up = p => p.evaluate(() => !document.getElementById('veil').hidden);
const frames = (p, n) => p.evaluate(n => new Promise(r => { const go = () => n-- > 0 ? requestAnimationFrame(go) : r(); go(); }), n); // the page's own clock
const high = p => p.evaluate(() => __roomTest.s.p.e[1]);

{ // the page runs by itself here, so if the fall went on behind a menu we'd see it
  const { b, p, errs } = await open(396, 755, { live: false }); await p.addStyleTag({ content: '*{transition:none!important}' });
  const fall = () => p.evaluate(() => { const t = __roomTest, s = t.s; t.load(2); t.go(); const q = t.s; q.p.e = [0, 9, 3]; q.p.v = [0, -2, 0]; q.p.ground = false; q.p.air = 1; for (let i = 0; i < 6; i++) t.tick(1 / 60); });
  await fall(); await p.tap('#menuBtn'); const y = await high(p); ok('paused in mid-air', await card(p) === 'menu');
  for (const [name, into, out] of [['Your gear', ['#gearBtn'], '#gearDone'], ['Look speed', ['#setBtn', '#lookBtn'], '#lookDone'], ['Settings', ['#setBtn'], '#setBack'], ['Rooms', ['#roomsBtn'], '#roomsBack']]) {
    for (const k of into) { await p.tap(k); await p.waitForTimeout(150); } await p.tap(out); await p.waitForTimeout(150); if (await card(p) === 'settings') await p.tap('#setBack'); ok(`${name}, then Done: still paused, still ${y.toFixed(2)} m up`, await up(p) && await card(p) === 'menu' && await high(p) === y, await card(p)); }
  await p.tap('#resume'); const t1 = await p.evaluate(() => { const t = __roomTest, a = t.s.time; for (let i = 0; i < 12; i++) t.tick(1 / 60); return t.s.time - a; }); await p.evaluate(() => { for (let i = 0; i < 60; i++) __roomTest.tick(1 / 60); }); const t2 = await p.evaluate(() => { const t = __roomTest, a = t.s.time; for (let i = 0; i < 12; i++) t.tick(1 / 60); return t.s.time - a; });
  ok('Keep playing in mid-air starts slow, so both thumbs can get ready', t1 < .12 && t2 > .19, `${t1.toFixed(2)} s of falling in the first .2 s, later ${t2.toFixed(2)}`);
  await fall(); const y2 = await high(p); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); ok('leaving the app pauses', await card(p) === 'menu' && await high(p) === y2); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); ok('and coming back does not start it again by itself', await card(p) === 'menu' && await high(p) === y2);
  ok('nothing under the menu can be reached', await p.evaluate(() => document.querySelector('.hud').inert && document.activeElement?.closest('#menu') !== null)); await p.tap('#resume'); ok('and it can again when you play', await p.evaluate(() => !document.querySelector('.hud').inert));

  // what a screen reader hears, and shapes that don't depend on color
  await p.evaluate(() => { __roomTest.saved.best.Boing = 31.2; }); await p.tap('#menuBtn'); await p.tap('#roomsBtn'); const say = await p.evaluate(() => [...document.querySelectorAll('#rooms .tile')].map(t => t.getAttribute('aria-label'))); ok('a room tile says if you finished it', say[4] === 'Stop 5, Boing. Best time 0:31, 2 of 3 stars' && say[5] === 'Stop 6, Gertie. Not finished yet', say[4] + ' | ' + say[5]); await p.tap('#roomsBack'); await p.tap('#resume');
  const looks = n => p.evaluate(n => { const t = __roomTest; t.load(0); t.go(); for (let i = 0; i < 3; i++) t.tick(1 / 60); t.hands.next = n; t.tick(1 / 60); return getComputedStyle(document.getElementById('cross')).borderRadius; }, n); const a = await looks(0), c = await looks(1); ok('the aiming mark is a square for yellow and a ring for pink', a !== c && c === '50%', a + ' | ' + c);

  // left-handed
  await p.tap('#menuBtn'); await p.tap('#setBtn'); await p.check('#left'); await p.tap('#setBack'); await p.tap('#resume'); const mid = id => p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return r.left + r.width / 2; }, id); ok('left-handed: buttons left, stick right', await mid('ba') < 198 && await mid('bb') < 198 && await mid('jump') < 230 && await mid('stick') > 198, [await mid('ba'), await mid('stick')].map(Math.round) + '');
  const cdp = await p.context().newCDPSession(p); let clock = Date.now() / 1000; const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: clock += .05, touchPoints: pts }); await land(p); const z0 = await p.evaluate(() => __roomTest.s.p.e[2]);
  await send('touchStart', [{ id: 1, x: 320, y: 600 }]); await send('touchMove', [{ id: 1, x: 320, y: 550 }]); await p.evaluate(() => { for (let i = 0; i < 30; i++) __roomTest.tick(1 / 60); }); await send('touchEnd', []); ok('and the right thumb walks', await p.evaluate(() => __roomTest.s.p.e[2]) < z0 - 1); ok('no errors', !errs.length, errs[0]); await b.close(); }

// Reduce Motion: nothing turns, tumbles, zooms or rolls by itself, until you ask for it
for (const reduce of [false, true]) {
  const { b, p, errs } = await open(396, 755, { reduce }); await p.addStyleTag({ content: '*{transition:none!important}' });
  const fly = () => p.evaluate(() => { const t = __roomTest; t.load(10); t.go(); const s = t.s; s.p.e = [0, 6, 2]; s.p.v = [3, 5, -14]; s.p.yaw = .9; s.p.pitch = .3; s.p.ground = false; s.p.air = 1; s.trips = 1; s.flying = true; const y0 = s.p.yaw; let most = 0; for (let i = 0; i < 90; i++) { t.tick(1 / 60); most = Math.max(most, Math.abs(s.p.yaw - y0)); } t.draw(); return +(most * 57.3).toFixed(1); });
  const turn = await fly(), sw = await p.evaluate(() => ['flip', 'steer', 'sway'].map(k => document.getElementById(k).checked)), set = await p.evaluate(() => [__roomTest.s.flips, __roomTest.hands.steer, __roomTest.hands.calm]);
  if (!reduce) ok('normally the view turns where you fly', turn > 15 && sw.every(Boolean), turn + ' degrees');
  else { ok('Reduce Motion on: the view never turns by itself, and all three switches are off', turn < .1 && !sw.some(Boolean) && !set[0] && !set[1] && set[2], turn + ' degrees, ' + sw);
    const roll = await p.evaluate(() => { const t = __roomTest, S = t.S; t.load(0); t.go(); const s = t.s; for (let i = 0; i < 5; i++) t.tick(1 / 60); S.shoot(s, 0, [0, 1.6, 3], [0, -1, -.01]); S.shoot(s, 1, [0, 1.6, 3], [-1, 0, 0]); const c = s.portals[0].c; s.p.e = [c[0], 1.7, c[2]]; s.p.v = [0, -3, 0]; s.p.yaw = .8; let worst = 0, n = s.trips; for (let i = 0; i < 40; i++) { t.tick(1 / 60); if (s.trips > n) worst = Math.max(worst, 2 * Math.acos(Math.min(1, Math.abs(s.p.tilt[3]))) * 57.3); } return { trips: s.trips - n, worst: +worst.toFixed(1) }; }); ok('and coming out of a floor portal you are upright right away', roll.trips > 0 && roll.worst < 1, JSON.stringify(roll));
    await p.tap('#menuBtn'); await p.tap('#setBtn'); await p.check('#steer'); await p.tap('#setBack'); await p.tap('#resume'); ok('turn one back on and only that one comes back', await fly() > 15 && !(await p.evaluate(() => __roomTest.s.flips))); }
  ok('no errors', !errs.length, errs[0]); await b.close();
}
done();
