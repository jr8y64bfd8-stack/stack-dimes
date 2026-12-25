// Render every sound to numbers: loudness, peak, length and how bright it is.
import { open, done } from './shots.mjs';
import fs from 'node:fs';
const { b, p, errs } = await open(300, 500);
if (process.env.LIST) await p.evaluate(l => { globalThis.LIST = l; }, JSON.parse(process.env.LIST));
const out = await p.evaluate(async () => {
  const { makeSound } = await import('./sound.js'), rows = [], KITS = ['deep'];
  const list = globalThis.LIST || [['launch', 0, 'cans'], ['launch', 1, 'cans'], ['spray', 0], ['slab', 0], ['depart'], ['launch', 0, 'halo'], ['launch', 1, 'halo'], ['launch', 0, 'torch'], ['launch', 1, 'torch'], ['launch', 0, 'twin'], ['launch', 0, 'zapper'], ['launch', 1, 'zapper'], ['launch', 0, 'chicken'], ['launch', 1, 'chicken'], ['shoot', 0], ['warp', .3], ['land', .5], ['slapped'], ['windup'], ['miss'], ['boing', .1], ['boing', .5], ['boing', 1], ['bump'], ['grunt'], ['butt'], ['thud', .3], ['step']];
  for (const k of KITS) { const all = [];
    for (const [n, a, g] of list) {
      const len = n === 'win' ? 4 : 2, oc = new OfflineAudioContext(1, 44100 * len, 44100), snd = makeSound(oc); oc.suspend(.4).then(() => { snd.play(n, a, g); oc.resume(); });
      const full = await oc.startRendering(); const o2 = new OfflineAudioContext(1, full.length, 44100), src = o2.createBufferSource(); src.buffer = full; const hp = o2.createBiquadFilter(), hp2 = o2.createBiquadFilter(); hp.type = hp2.type = 'highpass'; hp.frequency.value = hp2.frequency.value = 260; src.connect(hp); hp.connect(hp2); hp2.connect(o2.destination); src.start(); let raw = 0; for (const x of full.getChannelData(0)) raw = Math.max(raw, Math.abs(x)); const d = (await o2.startRendering()).getChannelData(0); let pk = 0, tot = 0; for (const x of d) { pk = Math.max(pk, Math.abs(x)); tot += x * x; }
      let acc = 0, end = 0; for (let i = 0; i < d.length; i++) { acc += d[i] * d[i]; if (acc < tot * .97) end = i; }
      let best = 0; for (let i = 0; i + 2205 < d.length; i += 1102) { let e = 0; for (let j = 0; j < 2205; j++) e += d[i + j] ** 2; best = Math.max(best, e / 2205); }
      let zc = 0, zi = Math.min(end, d.length); for (let i = 1; i < zi; i++) if ((d[i] > 0) !== (d[i - 1] > 0)) zc++;
      rows.push([k, n + (a ?? '') + ' ' + (g || ''), 'peak ' + raw.toFixed(2), 'phone ' + (10 * Math.log10(best + 1e-9)).toFixed(0) + ' dB', 'len ' + (end / 44100).toFixed(2) + ' s', 'pitch-ish ' + Math.round(zc / 2 / (zi / 44100)) + ' Hz', Number.isFinite(pk) ? '' : 'BAD']);
    } }
  return { rows };
});
for (const r of out.rows) console.log(r.map((x, i) => x.padEnd([6, 17, 11, 14, 12, 18, 3][i])).join(''));
console.log('errors', errs); await b.close(); done();
