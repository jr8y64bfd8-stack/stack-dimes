// All 25 rooms solved in the real page, and five of them again with "Touching a wall shoots" switched on. Touches on the screen and nothing else: no placed portals, no moved blocks, no shortcuts
// into the rules. The moves come from solve.mjs, the same ones rooms.test runs without a page.
//   node test/thumbs.mjs [room, or part of a name]
import { open, done } from './shots.mjs'; import { LEVELS } from '../levels.js';
const want = process.argv[2] || '', { b, p, errs } = await open(396, 755, { store: { 'rft-set': '{"boost":false,"vol":0,"music":0}' } }); let bad = 0, touches = 0; await p.addStyleTag({ content: '*{transition:none!important}' });
await p.evaluate(() => { window.process = { env: {} }; return import('./test/thumbs.page.mjs'); });
const five = ['Look up', 'Hot floor', 'Frequent flyer', 'Knock knock', 'Return to sender'];
for (const touch of [false, true]) { if (touch) { await p.evaluate(() => { const c = i => document.getElementById(i).click(); if (!document.getElementById('win').hidden) c('replay'); if (document.getElementById('veil').hidden) c('menuBtn'); c('setBtn'); c('tapWall'); c('setBack'); c('resume'); }); console.log('and with taps on the walls'); }
for (const [i, l] of LEVELS.entries()) { if (touch && !want && !five.includes(l.name)) continue;
  if (want && String(i + 1) !== want && !l.name.toLowerCase().includes(want.toLowerCase())) continue; let r; const t0 = Date.now(); for (let k = 0; k < 2; k++) { r = await p.evaluate(([n, k]) => playRoom(n, k), [l.name, 40 + i + k * 7]); if (r.ok) { if (k) r.again = true; break; } if (k) break; console.log(`     ${i + 1} ${l.name}, first try: ${r.why.slice(0, 260)}`); }
  if (r.ok) await p.waitForFunction(() => !document.getElementById('win').hidden, null, { timeout: 15000 }).catch(() => {}); const card = await p.evaluate(() => { const t = __roomTest; t.draw(); return !document.getElementById('win').hidden && document.getElementById('wHead').textContent; }), kept = await p.evaluate(n => JSON.parse(localStorage.getItem('rft-save')).best[n], l.name); const ok = r.ok && card === `Stop ${i + 1} done` | (r.ok && i === 24 && card !== false) && kept > 0;
  if (!ok) { bad++; process.exitCode = 1; await p.screenshot({ path: `shots/th_${i + 1}.png` }); } touches += r.touches || 0; console.log(ok ? 'ok  ' : 'FAIL', i + 1, l.name, ok ? `(${r.sec} s, ${r.shots} portals, ${r.touches} touches${r.again ? ', second try' : ''})` : `${r.why || ''} card: ${card}, kept: ${kept}`, Date.now() - t0 > 9000 ? Math.round((Date.now() - t0) / 1000) + ' s' : ''); if (process.env.V) console.log('      ' + r.told?.join(' > '));
} }
console.log(bad ? bad + ' failed' : `all good, ${touches} touches`); if (errs.length) { console.log('errors', errs.slice(0, 4)); process.exitCode = 1; } await b.close(); done();
