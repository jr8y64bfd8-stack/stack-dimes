import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeSpeech } from '../speech.js';
import { recordings } from '../recordings.js';
import { LINES } from '../pa.js';

for (const [text, { file, beat }] of recordings) {
  assert(LINES.drop.includes(text) || Object.values(LINES.enter).some(([first]) => first === text));
  assert(readFileSync(new URL('../' + file, import.meta.url)).length > 10000);
  assert(beat > 0);
}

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
