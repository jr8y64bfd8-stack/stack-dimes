// does the music really start on a real page: tones made in the background, playing after the first touch, quiet when hidden, sinking in slow motion
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(396, 755, { dpr: 1 }); const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) process.exitCode = 1; };
await p.waitForTimeout(2500); ok('nothing plays before a touch', !(await p.evaluate(() => __roomTest.snd.band)));
await p.tap('#play'); await p.waitForTimeout(1500); ok('music starts after the first touch', await p.evaluate(() => !!__roomTest.snd.band));
const how = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => /pads|music/.test(r.name)).map(r => r.name.split('/').pop() + ' ' + r.initiatorType)); console.log('    loaded:', how.join(', '));
await p.evaluate(() => { __roomTest.snd.time(.2); }); await p.waitForTimeout(300); await p.evaluate(() => __roomTest.snd.time(1)); ok('slow motion does not break it', !errs.length, errs[0] || '');
await p.evaluate(() => { const m = document.getElementById('mus'); m.value = 0; m.dispatchEvent(new Event('input')); }); ok('music slider saves', (await p.evaluate(() => JSON.parse(localStorage.getItem('rft-set')).music)) === 0);
await p.evaluate(() => { const m = document.getElementById('mus'); m.value = .8; m.dispatchEvent(new Event('input')); }); await p.waitForTimeout(6000); ok('keeps going', await p.evaluate(() => !!__roomTest.snd.band) && !errs.length, errs[0] || '');
// starting with the music off: nothing made until it's turned up
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('rft-set')); s.music = 0; localStorage.setItem('rft-set', JSON.stringify(s)); }); await p.reload(); await p.waitForFunction(() => !document.getElementById('play').disabled); await p.tap('#play'); await p.waitForTimeout(1500);
ok('stays off when set to off', !(await p.evaluate(() => __roomTest.snd.band))); await p.evaluate(() => { const m = document.getElementById('mus'); m.value = .5; m.dispatchEvent(new Event('input')); }); await p.waitForTimeout(3500); ok('and starts when you turn it up', await p.evaluate(() => !!__roomTest.snd.band)); console.log(errs.slice(0, 5)); 
// old saved switch
await p.evaluate(() => localStorage.setItem('rft-set', JSON.stringify({ snd: false, vol: .7, sens: 1.4 }))); await p.reload(); await p.waitForFunction(() => !document.getElementById('play').disabled); ok('old Sound switch off becomes volume 0', await p.evaluate(() => __roomTest.set.vol === 0 && !('snd' in __roomTest.set) && __roomTest.set.sens === 1.4 && document.getElementById('vol').value === '0'));
await b.close(); done();
