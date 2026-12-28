import { open, done } from './shots.mjs';
import assert from 'node:assert/strict';
const { b, p, errs } = await open(396, 755);
try {
  await p.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.clips = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.sampleRate && this.buffer.duration > 3 && !this.loop) clips.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  await p.tap('#setBtn2');
  await p.evaluate(() => { const v = document.getElementById('voice'); v.value = .5; v.dispatchEvent(new Event('input')); v.dispatchEvent(new Event('change')); });
  await p.waitForFunction(() => clips.some(d => d > 5.6 && d < 5.85));
  await p.evaluate(() => { clips.length = 0; });
  await p.setViewportSize({ width: 755, height: 396 });
  await p.tap('#setBack');
  await p.tap('#play');
  await p.evaluate(() => {
    const t = __roomTest;
    t.doris.next.wait = 0;
    t.tick(1 / 60);
    t.tick(1 / 60);
  });
  await p.waitForFunction(() => clips.some(d => d > 5.6 && d < 5.85));
  assert.equal(await p.locator('#pa').evaluate(el => el.classList.contains('on')), false);
  await p.evaluate(() => {
    const t = __roomTest;
    t.set.voice = 0;
    t.doris.now = null;
    t.doris.next = { k: 'enter', wait: 0 };
    for (let i = 0; i < 50; i++) t.tick(1 / 60);
  });
  assert.match(await p.locator('#pa span').first().textContent(), /You again/);
  assert.equal(await p.locator('#pa').evaluate(el => el.classList.contains('on')), true);
  console.log('Recorded entry, hidden subtitles and muted fallback passed', errs);
} finally { await b.close(); done(); }
