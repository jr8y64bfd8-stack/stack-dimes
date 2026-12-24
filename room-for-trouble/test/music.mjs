// render the music offline and save it as a wav. node test/music.mjs out seconds seed [slow]
import { open, done } from './shots.mjs';
import { writeFileSync } from 'node:fs';
const [out = 'mu', secs = '180', seed = '5', track = 'drift', slow] = process.argv.slice(2);
const { b, p, errs } = await open(396, 755, { dpr: 1 });
const r = await p.evaluate(async ({ secs, seed, slow, track }) => {
  const { PADS } = await import('./pads.js'), { makeMusic } = await import('./music.js'), pads = {}; const t = performance.now(); for (const k in PADS) pads[k] = PADS[k](); const made = performance.now() - t;
  let q = seed * 7919 + 1; const random = () => (q = (q * 48271) % 2147483647) / 2147483647;
  const rate = 32000, oc = new OfflineAudioContext(2, secs * rate, rate), m = makeMusic(oc, pads, oc.destination, { random, track }); m.plan(secs);
  if (slow) { oc.suspend(60).then(() => { m.time(.25); oc.resume(); }); oc.suspend(66).then(() => { m.time(1); oc.resume(); }); }
  const t1 = performance.now(), buf = await oc.startRendering(), ms = performance.now() - t1; const L = buf.getChannelData(0), R = buf.getChannelData(1), o = new Int16Array(L.length * 2); let pk = 0; for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const g = 1; for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i] * g)) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i] * g)) * 32767; }
  let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { made, ms, pk, rate, data: btoa(s) };
}, { secs: +secs, seed: +seed, slow: !!slow, track });
const pcm = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.rate, 24); h.writeUInt32LE(r.rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(`shots/${out}.wav`, Buffer.concat([h, pcm])); console.log('tones made in', r.made.toFixed(0), 'ms; rendered', secs, 's in', r.ms.toFixed(0), 'ms; peak', r.pk.toFixed(3), errs.slice(0, 4)); await b.close(); done();
