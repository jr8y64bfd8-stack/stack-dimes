// pictures of every screen at a few phone sizes, and whether each one fits without scrolling
import { open, done } from './shots.mjs';
for (const [n, w, h] of [['a', 396, 755], ['b', 375, 548], ['c', 750, 342]]) {
  const { b, p, errs } = await open(w, h, { dpr: 1.5 }); await p.addStyleTag({ content: '*{transition:none!important}' }); const fits = () => p.evaluate(() => { const c = [...document.querySelectorAll('.card')].find(c => !c.hidden), v = document.getElementById('veil'); return c ? `${Math.round(c.getBoundingClientRect().height)} of ${innerHeight}, scroll ${v.scrollHeight - v.clientHeight}` : ''; });
  await p.evaluate(() => __roomTest.draw()); await p.screenshot({ path: `shots/mn_${n}1.png` }); const a = await fits(); const snap = async (id, k) => { await p.evaluate(id => document.getElementById(id).click(), id); await p.screenshot({ path: `shots/mn_${n}${k}.png` }); return fits(); };
  await p.evaluate(() => { __roomTest.go(); document.getElementById('menuBtn').click(); __roomTest.draw(); }); await p.screenshot({ path: `shots/mn_${n}2.png` }); console.log(w + 'x' + h, 'start', a, '| menu', await fits(), '| rooms', await snap('roomsBtn', 3), '| settings', (await p.evaluate(() => document.getElementById('roomsBack').click()), await snap('setBtn', 4)), errs.slice(0, 3));
  await b.close();
}
done();
