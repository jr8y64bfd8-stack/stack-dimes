// render what a stop sounds like and save it as a wav, so somebody can listen to it. node test/under.mjs [line 0 to 4] [seconds] [seed]
// then: python3 test/hear.py under0
import { open, done } from './shots.mjs'; import { writeFileSync } from 'node:fs';
const [line = '0', secs = '90', seed = '5'] = process.argv.slice(2), { b, p, errs } = await open(300, 500);
const r = await p.evaluate(async ({ line, secs, seed }) => {
  const { makeSound } = await import('./sound.js'); let q = seed * 7919 + 1; Math.random = () => (q = (q * 48271) % 2147483647) / 2147483647;
  const rate = 44100, oc = new OfflineAudioContext(2, secs * rate, rate), snd = makeSound(oc), t0 = performance.now(); snd.scene(line); snd.plan(secs); const plan = performance.now() - t0, t1 = performance.now(), buf = await oc.startRendering(), ms = performance.now() - t1, L = buf.getChannelData(0), R = buf.getChannelData(1), o = new Int16Array(L.length * 2); let pk = 0;
  for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { plan, ms, pk, rate, data: btoa(s) };
}, { line: +line, secs: +secs, seed: +seed });
const pcm = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.rate, 24); h.writeUInt32LE(r.rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(`shots/under${line}.wav`, Buffer.concat([h, pcm])); console.log(`line ${line}: ${secs} s put in place in ${r.plan.toFixed(0)} ms, rendered in ${r.ms.toFixed(0)} ms, peak ${r.pk.toFixed(3)}`, errs.slice(0, 4)); await b.close(); done();
