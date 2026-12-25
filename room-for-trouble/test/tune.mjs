// what plays by itself on a real page: nothing before the first touch, then drips and trains at the stops and music outside, never both
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(396, 755, { dpr: 1 }); const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) process.exitCode = 1; };
const snd = f => p.evaluate(f), slide = v => p.evaluate(v => { const m = document.getElementById('mus'); m.value = v; m.dispatchEvent(new Event('input')); }, v), go = n => p.evaluate(n => { __roomTest.load(n); __roomTest.go(); }, n), band = () => snd(() => !!__roomTest.snd.band), under = () => snd(() => !!__roomTest.snd.under?.on), fresh = async () => { await p.reload(); await p.waitForFunction(() => !document.getElementById('play').disabled); await p.tap('#play'); await p.waitForTimeout(1500); };
await p.waitForTimeout(2500); ok('nothing plays before a touch', !(await band()) && !(await under()));
await p.tap('#play'); await p.waitForTimeout(1500); ok('at a stop: drips and trains, no music', await under() && !(await band()));
await snd(() => { __roomTest.snd.time(.2); }); await p.waitForTimeout(300); await snd(() => __roomTest.snd.time(1)); ok('slow motion does not break it', !errs.length, errs[0] || '');
await go('out'); await p.waitForFunction(() => !!__roomTest.snd.band, null, { timeout: 9000 }).catch(() => {}); ok('outside: music, no drips', await band() && !(await under())); const song = await p.textContent('#trackV');
await go(3); await p.waitForTimeout(300); ok('back at a stop the music is gone', await under() && !(await band())); await go('out'); await p.waitForTimeout(1500); ok('out again: another track', await band() && await p.textContent('#trackV') !== song, song + ', then ' + await p.textContent('#trackV'));
const how = await snd(() => performance.getEntriesByType('resource').filter(r => /pads|music/.test(r.name)).map(r => r.name.split('/').pop() + ' ' + r.initiatorType)); console.log('    loaded:', how.join(', '));
await slide(0); await p.waitForTimeout(1200); ok('music off: it stops, and that is saved', !(await band()) && (await snd(() => JSON.parse(localStorage.getItem('rft-set')).music)) === 0); await slide(.8); await p.waitForTimeout(6000); ok('and starts when you turn it up', await band() && !errs.length, errs[0] || '');
// starting with the music off: nothing made until it's turned up
await slide(0); await fresh(); await go('out'); await p.waitForTimeout(1500); ok('stays off when set to off', !(await band())); await slide(.5); await p.waitForTimeout(3500); ok('turned up out there, it plays', await band());
// sounds off: no drips either
await snd(() => { const m = document.getElementById('vol'); m.value = 0; m.dispatchEvent(new Event('input')); }); await go(2); await p.waitForTimeout(1200); ok('sounds off: no drips', !(await under())); await snd(() => { const m = document.getElementById('vol'); m.value = .5; m.dispatchEvent(new Event('input')); }); await p.waitForTimeout(300); ok('sounds on: there they are', await under()); console.log(errs.slice(0, 5));
// old saved switch
await p.evaluate(() => localStorage.setItem('rft-set', JSON.stringify({ snd: false, vol: .7, sens: 1.4 }))); await p.reload(); await p.waitForFunction(() => !document.getElementById('play').disabled); ok('old Sound switch off becomes volume 0', await p.evaluate(() => __roomTest.set.vol === 0 && !('snd' in __roomTest.set) && __roomTest.set.sens === 1.4 && document.getElementById('vol').value === '0'));
await b.close(); done();
