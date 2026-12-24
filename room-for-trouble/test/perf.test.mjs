// How much garbage does a second of play make? Every bit of it has to be cleaned up again, and that's when a phone stutters.
// Counted by the engine itself, including what was already thrown away. Room 10 and free roam used to make 42 and 142 MB a second.
import { Session } from 'node:inspector/promises'; import * as S from '../sim.js'; import * as W from '../world.js'; import { LEVELS } from '../levels.js'; import { Hands } from '../hands.js'; import { suite, dice } from './kit.mjs'; import assert from 'node:assert/strict';
const { test, end } = suite(), tool = new Session(), DT = 1 / 120; tool.connect(); const TOP = +(process.env.TOP || 0);
async function measure(s, inp, sec = 12) {
  for (let i = 0; i < 1200; i++) { S.step(s, inp, DT); s.events.length = 0; } // let it warm up
  await tool.post('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); const t0 = process.hrtime.bigint(); for (let i = 0; i < sec / DT; i++) { S.step(s, inp, DT); s.events.length = 0; } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / sec;
  const { profile } = await tool.post('HeapProfiler.stopSampling'), by = {}; let sum = 0; (function walk(n) { const k = `${n.callFrame.functionName || '(no name)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; by[k] = (by[k] || 0) + n.selfSize; sum += n.selfSize; n.children.forEach(walk); })(profile.head);
  if (TOP) for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log('      ', (v / sec / 1e6).toFixed(2).padStart(6), k); return { mb: sum / sec / 1e6, ms };
}
const LIMIT = 12; // MB a second. What's left is mostly numbers the test machine's engine boxes up, which the iPhone's doesn't
const jobs = [['free roam, standing next to the goats', () => W.begin(S.newState(W.WORLD)), {}], ['free roam, walking in a curve', () => W.begin(S.newState(W.WORLD)), { y: 1, dyaw: .004 }], ...[4, 10, 18, 23, 25].map(n => [`room ${n}, ${LEVELS[n - 1].name}`, () => S.newState(n - 1), { y: 1, dyaw: .004 }])];
const out = []; for (const [name, make, inp] of jobs) { dice(4); const r = await measure(make(), inp); out.push([name, r]); }
for (const [name, r] of out) test(name, () => { assert(r.mb < LIMIT, `${r.mb.toFixed(1)} MB a second, the limit is ${LIMIT}. TOP=12 shows where it comes from`); return `${r.mb.toFixed(1)} MB a second, ${r.ms.toFixed(0)} ms of work`; });
test('the same luck plays out the same way, twice', () => { const run = () => { dice(9); const s = W.begin(S.newState(W.WORLD)), h = new Hands(s); let sum = 0; for (let i = 0; i < 900; i++) { h.frame(1 / 60, { y: 1, dyaw: .01, jump: i % 50 === 0 }, false); if (i % 90 === 0) h.fire(i / 90 % 2); s.events.length = 0; } for (const b of s.bodies) sum += b.c[0] + b.c[1] * 3 + b.q[1] * 7; return [sum, ...s.p.e]; }; assert.deepEqual(run(), run()); });
end();
