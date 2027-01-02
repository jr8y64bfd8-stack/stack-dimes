// The speed test behind the fps counter: it runs through, puts everything back the way it was, and saves nothing that happened during it
import { worldText } from './pagefixtures.mjs';
import { open, done } from './shots.mjs'; let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; process.exitCode = 1; } console.log(v ? 'ok  ' : 'FAIL', n, x); };
const { b, p, errs } = await open(814, 352, { seed: 5, store: { 'rft-save': JSON.stringify({ best: {}, last: 3, world: { feats: ['first'], pops: [2, 5], best: {}, seen: ['Home'], falls: 1, home: ['Pip'], plus: false } }) } }), st = (f, a) => p.evaluate(f, a);
await st(() => { const t = __roomTest; t.load('out'); t.go(); for (let i = 0; i < 30; i++) t.tick(1 / 60); t.draw(); t.draw(); });
const look = async () => { const result=await st(() => { const t = __roomTest; let hid = 0, n = 0; t.scene.traverse(o => { n++; if (!o.visible) hid++; }); return { sharp: t.R.getPixelRatio(), off: t.s.bodies.filter(b => b.off).length, hud: document.querySelector('.hud').style.display, hid, n, feats: [...t.s.out.feats].join(), saved: t.saved.world }; }); result.saved=worldText(result.saved); return result; }, before = await look();
await p.click('#fps'); ok('tapping the counter asks first', await st(() => !document.getElementById('speed').hidden && !__roomTest.trial() && document.getElementById('speedL').hidden)); await p.screenshot({ path: 'shots/speed-ask.png' });
await p.click('#speedNo'); ok('not now is fine, too', await st(() => document.getElementById('speed').hidden && !document.getElementById('menu').hidden)); await p.click('#resume'); await p.click('#fps'); await st(() => __roomTest.speed(.3)); await p.click('#speedGo'); await p.waitForFunction(() => __roomTest.trial(), null, { timeout: 20000 });
let steps = new Set(), now = 1000, some = 0; for (let i = 0; i < 400; i++) { const r = await st(n => { const t = __roomTest; if (!t.trial()) return null; for (let k = 0; k < 2 && t.trial(); k++) t.trial().step(n + k * 45); let v = 0; t.scene.traverse(o => { if (o.isMesh && o.visible) v++; }); return [document.getElementById('speedN').textContent, v, document.querySelector('.hud').style.display, t.s.bodies.filter(b => b.off).length]; }, now); now += 90; if (!r) break; steps.add(r[0]); some = Math.max(some, r[3]); }
ok('it goes through all twelve steps', steps.size === 12, String(steps.size)); ok('and there was one without goofs', some >= 12, String(some));
const rows = await st(() => [...document.querySelectorAll('#speedL tr')].map(r => [...r.children].map(c => c.textContent))); ok('a row for every step, with numbers in it', rows.length === 13 && rows.slice(1).every(r => r.length === 6 && +r[1] > 0 && +r[2] > 0), rows.slice(1, 4).map(r => r.join(' ')).join(' | ')); await p.screenshot({ path: 'shots/speed.png' });
const fits = await st(() => { const e = document.getElementById('speed'); return [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]; }); ok('all of it fits on one screenshot', fits[0] <= 0 && fits[1] <= 0, fits.join(', '));
const settle = () => st(() => { const t = __roomTest; for (let i = 0; i < 6; i++) t.tick(1 / 60); t.draw(); t.draw(); }); await settle(); const after = await look(); await st(() => { const t = __roomTest; t.load('out'); t.go(); }); await settle(); const new2 = await look(), same = (a, b) => ['sharp', 'off', 'hud', 'n'].every(k => a[k] === b[k]) && Math.abs(a.hid - b.hid) < 2 /* (the dashed door you're aiming at comes and goes) */, text = a => JSON.stringify({ ...a, saved: undefined });
ok('everything is back the way it was', same(after, new2) && after.sharp === before.sharp && after.off === before.off, text(after) + ' ' + text(new2)); await st(() => document.getElementById('menuBtn').click()); ok('nothing got saved that you did not do', after.feats === before.feats && after.saved === before.saved, after.feats);
await p.click('#speedNo'); await p.click('#resume'); const e = await st(() => { const t = __roomTest, a = [...t.s.p.e]; t.inp; for (let i = 0; i < 20; i++) t.tick(1 / 60); t.draw(); return document.body.classList.contains('on') && !document.querySelector('.hud').inert; }); ok('and you can go on playing', e);
// another app in the middle of it
await p.click('#fps'); await p.click('#speedGo'); await p.waitForFunction(() => __roomTest.trial(), null, { timeout: 20000 }); await st(() => { const t = __roomTest; for (let i = 0; document.getElementById('speedN').textContent.indexOf('9 of') < 0 && i < 300; i++) t.trial().step(5000 + i * 90); // (while the glow and the glass are gone)
  Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await st(() => { delete document.hidden; }); await settle(); const z = await look(); ok('leaving in the middle of it puts everything back, too', !(await st(() => !!__roomTest.trial())) && same(z, new2) && await st(() => !document.getElementById('menu').hidden && document.getElementById('speed').hidden), text(z) + ' ' + text(new2));
// at a stop: once through the five stops of that line
await st(() => { const t = __roomTest; t.load(1); t.go(); for (let i = 0; i < 30; i++) t.tick(1 / 60); t.draw(); }); await settle(); const at = await st(() => [__roomTest.S.LV.name, __roomTest.saved.last]); await p.click('#fps'); ok('at a stop it says what it will do there', /five stops/.test(await p.textContent('#speedT'))); await st(() => __roomTest.speed(.3)); await p.click('#speedGo'); await p.waitForFunction(() => __roomTest.trial(), null, { timeout: 20000 });
await st(async () => { window.tourStep = (await import('./test/pagefixtures.mjs')).tourStep; });
const seen = new Set(); now = 9000;
for (let i = 0; i < 900; i++) {
  const r = await st(n => {
    const t = __roomTest;
    if (!t.trial()) return null;
    for (let k = 0; k < 4 && t.trial(); k++) n = window.tourStep(t, n);
    return { name: t.S.LV.name, now: n };
  }, now);
  if (!r) break;
  now = r.now;
  seen.add(r.name);
}
const five = await st(() => [...document.querySelectorAll('#speedL tr')].map(r => [...r.children].map(c => c.textContent)));
ok('it goes through all five', ['Mind the gap', 'Look up', 'Fall fast', 'Heavy lifting', 'Boing'].every(n => seen.has(n)), [...seen].join(', ')); ok('a row for each, with how long it took to build', five.length === 10 && five.slice(2, 7).every(r => r.length === 7 && +r[1] > 0 && +r[6] > 0), five.slice(2, 4).map(r => r.join(' ')).join(' | ')); await p.screenshot({ path: 'shots/speed-stops.png' }); ok('and you are back where you were', JSON.stringify(await st(() => [__roomTest.S.LV.name, __roomTest.saved.last])) === JSON.stringify(at), at.join(', '));
ok('no errors', !errs.length, errs.slice(0, 3).join(' | ')); console.log(bad ? bad + ' failed' : 'all good'); await b.close(); done();
