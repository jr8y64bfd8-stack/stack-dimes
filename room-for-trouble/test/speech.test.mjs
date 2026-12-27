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
let cancelled = 0, captions = 0, done = 0;
const queue = [], parts = [];
const speech = makeSpeech({}, settings, recordings, {
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  speechSynthesis: {
    getVoices: () => [],
    speak(u) { queue.push(u); u.onstart?.(); },
    cancel() { cancelled++; }
  }
});
const options = { fallback: () => captions++, done: () => done++, part: i => parts.push(i) };
speech.play(['Hello'], options);
speech.play(['Wait'], options);
assert.equal(captions, 1);
speech.play(['Setup', 'Punchline'], { ...options, pa: true });
assert.equal(cancelled, 1);
queue[0].onend();
assert.equal(done, 0);
assert.equal(queue[1].volume, .85);
queue[1].onend();
await new Promise(resolve => setTimeout(resolve, 720));
assert.equal(queue[2].text, 'Punchline');
queue[2].onend();
assert.deepEqual(parts, [0, 0, 1]);
assert.equal(done, 1);
speech.play(['No device voice'], options);
queue.at(-1).onerror();
assert.equal(captions, 2);
settings.muteVoice = true;
speech.play(['Silent'], options);
assert.equal(captions, 3);
assert.equal(queue.length, 4);
console.log('Passed recording inventory, voice priority, cancellation, timing, volume, errors and mute');
