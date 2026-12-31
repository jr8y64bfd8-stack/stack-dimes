// every menu button, there and back
import { open, done } from './shots.mjs';
const { b, p, errs } = await open(396, 755); await p.addStyleTag({ content: '*{transition:none!important}' }); const st = (f, a) => p.evaluate(f, a), ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n, x); if (!c) process.exitCode = 1; }, on = () => st(() => [...document.querySelectorAll('.card')].filter(c => !c.hidden).map(c => c.id).join() + (document.getElementById('veil').hidden ? '' : ' (up)'));
ok('start', await on() === 'start (up)'); await p.tap('#roomsBtn2'); ok('rooms from start', await on() === 'rooms (up)' && await st(() => document.querySelectorAll('.tile').length === 25)); await p.tap('#roomsBack'); ok('back to start', await on() === 'start (up)');
await p.tap('#setBtn2'); ok('settings from start', await on() === 'settings (up)'); const names = []; for (let i = 0; i < 7; i++) { await p.tap('#trackR'); names.push(await p.textContent('#trackV')); } ok('six tracks and shuffle', new Set(names).size === 7, names.join(', ')); await p.tap('#trackL'); await p.tap('#trackL'); ok('saved', await st(() => JSON.parse(localStorage.getItem('rft-set')).track) === 'ice', await p.textContent('#trackV')); await p.tap('#setBack'); ok('back to start again', await on() === 'start (up)');
await p.tap('#play'); ok('playing', (await on()).indexOf('(up)') < 0); await st(() => { for (let i = 0; i < 30; i++) __roomTest.tick(1 / 60); }); await p.tap('#menuBtn'); ok('pause', await on() === 'menu (up)');
// Swap hands in the middle of the first lesson, before the first look.
for (const [left, thumb] of [[true, 'left'], [false, 'right']]) {
  await p.tap('#setBtn');
  await p.tap('#left');
  await p.tap('#setBack');
  ok('settings and back to pause', await on() === 'menu (up)');
  await p.tap('#resume');
  const [text, mirrored] = await st(() => {
    for (let i = 0; i < 210; i++) __roomTest.tick(1 / 60);
    return [document.querySelector('#coach').innerText, document.body.classList.contains('left')];
  });
  ok('resume with the ' + thumb + ' thumb looking', mirrored === left && text.includes(thumb + ' thumb'), text);
  await p.tap('#menuBtn');
}
await p.tap('#roomsBtn'); await p.tap('#roomsBack'); ok('rooms and back to pause', await on() === 'menu (up)'); await p.tap('#roomsBtn'); await p.tap('.tile:nth-child(21)'); ok('straight to room 21', (await p.textContent('#rWhat')) === 'Definitely a Block' && (await on()).indexOf('(up)') < 0);
await p.waitForTimeout(500); ok('no music at a stop, whatever the pick', !(await st(() => __roomTest.snd.band))); await st(() => { __roomTest.load('out'); __roomTest.go(); }); await p.waitForFunction(() => __roomTest.snd.band, null, { timeout: 12000 }).catch(() => {}); ok('outside the music follows the pick', await st(() => __roomTest.snd.band?.id) === 'ice', await st(() => __roomTest.snd.band?.id)); await p.tap('#menuBtn'); await p.tap('#setBtn'); for (let i = 0; i < 2; i++) await p.tap('#trackR'); ok('back on shuffle', (await p.textContent('#trackV')).startsWith('Shuffle'), await p.textContent('#trackV')); await p.waitForTimeout(1500); ok('shuffle picks one', !!(await st(() => __roomTest.snd.band?.id)), await st(() => __roomTest.snd.band?.id));
await p.tap('#setBack'); await p.tap('#resume'); await p.keyboard.press('Escape'); ok('Escape pauses', await on() === 'menu (up)'); console.log('errors', errs.slice(0, 3)); await b.close(); done();
