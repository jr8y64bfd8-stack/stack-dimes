import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeSpeech, CHIME } from '../speech.js';
import { recordings, START } from '../recordings.js';
import { LINES } from '../pa.js';

const beats = new Set();
for (const [text, { file, beat, end }] of recordings) {
  assert(LINES.drop.includes(text) || Object.values(LINES.enter).some(([first]) => first === text));
  assert(readFileSync(new URL('../' + file, import.meta.url)).length > 10000);
  assert(beat > START + 1 && end > beat + .5, file + ' has odd times');
  beats.add(beat.toFixed(1));
}
assert(beats.size > 8, 'every punchline waits just as long, like a stopwatch');

const settings = { voice: .85, vol: .6 };
let captions = 0, done = 0;
const options = { fallback: () => captions++, done: () => done++ };
const speech = makeSpeech({}, settings, recordings, {
  get speechSynthesis() { throw Error('Device voices must never be used'); }
});
assert.equal(speech.play(['Unrecorded'], options), false);
assert.equal(captions, 1);
settings.muteVoice = true;
assert.equal(speech.play([...recordings.keys()][0].split('|'), options), false);
assert.equal(captions, 2);
assert.equal(done, 2);
console.log('Recording inventory, silent fallback and mute passed');

// A late decoder must not interrupt captions or keep the PA busy.
settings.muteVoice = false;
const [recording] = recordings.keys();
let resolveDecode, signal, starts = 0;
const stalled = makeSpeech({ context: {
  state: 'running',
  decodeAudioData: () => new Promise(resolve => { resolveDecode = resolve; }),
  createBufferSource() { starts++; throw Error('stale clip'); }
} }, settings, recordings, {
  fetch: async (url, options) => {
    signal = options.signal;
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  }
});
stalled.play(recording.split('|'), options);
await new Promise(resolve => setTimeout(resolve, 1900));
assert(signal.aborted);
assert.equal(captions, 3);
assert.equal(done, 3);
resolveDecode({});
await new Promise(resolve => setImmediate(resolve));
assert.equal(starts, 0);
assert.equal(captions, 3);
stalled.play(recording.split('|'), options);
stalled.stop();
assert(signal.aborted);
console.log('Passed stalled decode, late completion and request cancellation');

// She waits for the ding-dong, and each half of the subtitle comes with its first word.
{
  const t0 = performance.now(), now = () => (performance.now() - t0) / 1000, seen = []; let at = -1, level = 0;
  const ac = { state: 'running', get currentTime() { return now(); }, destination: {}, decodeAudioData: async () => ({ duration: .7 }),
    createGain: () => ({ gain: { set value(v) { level = v; } }, connect: x => x, disconnect() {} }),
    createBufferSource() { const n = { connect: x => x, stop() {}, start(t) { at = t; setTimeout(() => n.onended(), (t - now() + .7) * 1000); } }; return n; } };
  const host = { fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }) }, clips = new Map([['A.|B.', { file: 'x', beat: .5, end: .6 }]]);
  const say = chime => new Promise(ok => makeSpeech({ context: ac }, { voice: .5, vol: .6 }, clips, host).play(['A.', 'B.'], { chime, part: i => seen.push([i, now()]), fallback: () => seen.push('failed'), done: ok }));
  await say(true); const near = (a, b, why) => assert(Math.abs(a - b) < .09, `${why}: ${a.toFixed(2)}, not ${b.toFixed(2)}`);
  near(at, CHIME, 'she talks over the ding-dong'); assert.deepEqual(seen.map(x => x[0]), [0, 1]); near(seen[0][1], at + START, 'the first half is early or late'); near(seen[1][1], at + .5, 'the punchline is early or late'); assert.equal(level, .5);
  seen.length = 0; const b = now(); await say(false); near(at, b, 'nobody rang, so why wait'); console.log('Passed the wait for the chime and both halves on time');
}

// A call can freeze the audio clock without hiding the document.
{
  let ended, fallback = 0, completed = 0, stopped = 0;
  const parts = [];
  const ac = {
    state: 'running', currentTime: 0, decodeAudioData: async () => ({ duration: 4 }),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      connect(x) { return x; },
      start() { ac.state = 'interrupted'; ended = this.onended; },
      stop() { stopped++; }
    })
  };
  const host = { fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }) };
  const speech = makeSpeech({ context: ac }, { voice: .5, vol: .6 }, new Map([['A|B', { file: 'x', beat: .4 }]]), host);
  speech.play(['A', 'B'], { part: i => parts.push(i), fallback: () => fallback++, done: () => completed++ });
  await new Promise(resolve => setTimeout(resolve, 550));
  ended(); // a stale completion after interruption must do nothing
  assert.deepEqual(parts, []);
  assert.deepEqual([fallback, completed, stopped], [1, 1, 1]);
  console.log('Interrupted audio switches to readable captions once');
}

// Timers can advance ahead of the audio device even while it says running.
{
  const started = performance.now(), seen = [];
  const ac = {
    state: 'running', get currentTime() { return Math.max(0, (performance.now() - started - 240) / 1000); },
    decodeAudioData: async () => ({ duration: 2 }),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({ connect(x) { return x; }, start() {}, stop() {} })
  };
  const host = { fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }) };
  const speech = makeSpeech({ context: ac }, { voice: .5, vol: .6 }, new Map([['A|B', { file: 'x', beat: .4 }]]), host);
  speech.play(['A', 'B'], { part: () => seen.push(ac.currentTime) });
  await new Promise(resolve => setTimeout(resolve, 900));
  speech.stop();
  assert.equal(seen.length, 2);
  assert(seen[0] >= START && seen[1] >= .4, 'subtitles ran ahead of audio at ' + seen);
  console.log('Both subtitles wait for the audio clock');
}

// Slow but advancing playback must not be mistaken for a missing ended event.
{
  let start, failed = false;
  const ac = {
    state: 'running', get currentTime() { return start ? (performance.now() - start) / 4000 : 0; },
    decodeAudioData: async () => ({ duration: 1 }),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource() {
      return { connect(x) { return x; }, start() { start = performance.now(); setTimeout(() => this.onended(), 4000); }, stop() {} };
    }
  };
  const host = { fetch: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }) };
  const speech = makeSpeech({ context: ac }, { voice: .5, vol: .6 }, new Map([['A|B', { file: 'x', beat: .4 }]]), host);
  await new Promise(done => speech.play(['A', 'B'], { fallback: () => { failed = true; }, done }));
  assert(!failed, 'watchdog cut off a progressing recording');
  console.log('Slow playback reached its own end');
}
