// play by script and get pictures back: node test/drive.mjs <room 1 to 25, or out> "pic; tap 198 300; turn 90; walk 1.5; pic"
// The same moves always play out the same way, so keep adding to the end of the list and run it again.
//   tap X Y      a finger on the screen (396 wide, 755 tall, same as the pictures): shoots, grabs, or throws what you hold.
//                ("Touching a wall shoots" is switched on in here. In the game it starts switched off, and Yellow and Pink shoot)
//   turn DEG     look right, minus for left        tilt DEG   look up, minus for down
//   walk S, back S, left S, right S, wait S        seconds, .1 is fine
//   jump, grab, drop, throw, yellow, pink          the buttons (yellow, pink and throw go to the middle of the screen)
//   hint         the menu's next hint              call       outside: ask the lost blocks to shout
//   pic          save what you see in shots/
import { open, done } from './shots.mjs';
const [room = '1', list = 'pic'] = process.argv.slice(2), { b, p, errs } = await open(396, 755, { seed: +(process.env.SEED || 7), store: { 'rft-set': '{"tapWall":true}' } }); await p.addStyleTag({ content: '*{transition:none!important}#title{display:none!important}' });
const st = (f, a) => p.evaluate(f, a), run = (sec, key) => st(({ sec, key }) => { const t = __roomTest, K = k => dispatchEvent(new KeyboardEvent(k, { code: key })); if (key) K('keydown'); for (let i = 0, n = Math.max(1, Math.round(sec * 60)); i < n && !t.s.won; i++) { t.tick(1 / 60); t.time.value += 1 / 60; t.moveBits(1 / 60); t.moveJelly(1 / 60); } if (key) K('keyup'); }, { sec, key });
await st(n => { __roomTest.load(n === 'out' ? n : n - 1); __roomTest.go(); }, room); await run(.5); let n = 0, last = '';
const walk = { walk: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD' }, press = { yellow: 'Digit1', pink: 'Digit2' };
for (const m of list.split(';').map(m => m.trim().split(/\s+/)).filter(m => m[0])) {
  const [k, x, y] = m; let note = '';
  if (walk[k]) await run(+(x || 1), walk[k]); else if (k === 'wait') await run(+(x || 1));
  else if (k === 'turn') await st(d => { __roomTest.s.p.yaw -= d * Math.PI / 180; }, +x); else if (k === 'tilt') await st(d => { const q = __roomTest.s.p; q.pitch = Math.max(-1.5, Math.min(1.5, q.pitch + d * Math.PI / 180)); }, +x);
  else if (k === 'tap') { await st(([x, y]) => { __roomTest.draw(); __roomTest.tapAt(x, y); }, [+x, +y]); await run(.1); }
  else if (press[k]) { await st(c => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })); }, press[k]); await run(.1); }
  else if (k === 'jump') { await st(() => { __roomTest.inp.jump = true; }); await run(.05); }
  else if (k === 'grab' || k === 'drop') { await st(() => __roomTest.S.grab(__roomTest.s)); await run(.1); } else if (k === 'throw') { await st(() => { if (__roomTest.s.held) __roomTest.fire(0); }); await run(.1); }
  else if (k === 'call') { await st(() => document.getElementById('callBtn').click()); await run(.1); }
  else if (k === 'hint') note = await st(() => { const c = i => document.getElementById(i).click(); c('menuBtn'); c('tell'); const t = [...document.getElementById('hintList').children].pop()?.textContent; c('resume'); return 'hint: ' + t; });
  else if (k === 'pic') { await st(() => __roomTest.draw()); note = `shots/drive${++n}.png`; await p.screenshot({ path: note }); } else note = 'no such move';
  const now = await st(() => { const s = __roomTest.s, q = i => document.getElementById(i).textContent.trim(), talk = [...document.querySelectorAll('.say')].map(e => e.firstChild.textContent + ': ' + e.lastChild.textContent); return [s.won ? `ROOM DONE in ${s.time.toFixed(0)} s` : '', q('hint') && `screen says "${q('hint')}"`, ...talk, s.held ? 'holding ' + (s.held.it?.lost?.name || s.held.name) : '', s.portals.map((o, i) => o && ['yellow', 'pink'][i]).filter(Boolean).join(' and ') + ' open'].filter(t => t && t !== ' open').join(' | '); });
  console.log(m.join(' ').padEnd(16), note, now === last ? '' : now); last = now; if (now.startsWith('ROOM DONE')) break;
}
if (errs.length) console.log('page errors', errs.slice(0, 5)); await b.close(); done();
