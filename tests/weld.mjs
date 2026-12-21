// Run from the repo root with Node 22.12+ using node --test tests/weld.mjs.
// Exercise the browser's fast model and grade the actual frozen bead without WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const file of ['sim', 'fast', 'bead', 'fastb']) await import('../' + file + '.js');
const { Weld, Bot, layout } = window.TIG;
const { Deposits } = await import('../deposits.js');
// Share the cache-busted tube module used by Deposits so its model registration runs once.
const src = readFileSync(new URL('../deposits.js', import.meta.url), 'utf8');
const { Tube } = await import('../' + src.match(/from ['"]\.\/(tube\.js[^'"]*)['"]/)[1]);

function demonstrate(m, options, drawing = false) {
  m.gasR = .56; // Default #16 cup
  const d = new Deposits(m), bot = new Bot(options), dt = 1 / 60;
  if (m.tube) m.tackUp(d);
  for (let i = 0; i < 120 * 60; i++) {
    bot.drive(m, dt);
    if (m.noRod) m.dab = false;
    m.step();
    m.step();
    m.surface(dt);
    d.step(dt);
    assert.equal(m.holes, 0, 'Demo burned through');
    m.events.length = 0;
    if (m.everOn && !m.on && (drawing ? bot.over && m.offT > 1.4 : m.offT > 2.7)) {
      d.finish();
      return d;
    }
  }
  assert.fail('Demo failed to finish within 120 seconds of game time');
}

for (const joint of ['tee', 'lap', 'butt', 'corner', 'edge', 'vee']) {
  test(joint + ' stringer', () => {
    const m = new Weld('line', joint);
    const r = demonstrate(m, { joint, amps: m.J.amps, jitter: .12 }).grade();
    assert.equal(r.part, 1);
    assert.equal(r.root, 1);
    assert.equal(r.total, 100);
  });
}

test('Exhaust demonstration welds through all four tacks and ties in', () => {
  const m = new Tube();
  const d = demonstrate(m, { lines: [[[m.X0, m.YC], [m.X1, m.YC]]], ipm: 5, pitch: .085, width: .20, amps: 60 });
  const r = d.grade();
  assert.equal(m.tacks.length, 4);
  assert.equal(r.part, 1);
  assert.equal(r.root, 1);
  assert.equal(r.tied, true);
  assert.equal(r.pass, true);
  assert.equal(r.total, 100);
});

test('Free weld with no rod earns the full trace grade on a letter', () => {
  const m = new Weld('free'), lines = layout('word', 'I');
  m.noRod = true;
  const d = demonstrate(m, { lines, ipm: 7, pitch: .10, width: .20 }, true);
  const r = d.trace(lines);
  assert.equal(r.dabs, 0);
  assert.ok(r.cov > .95, 'Missed the chalk');
  assert.ok(r.total > 0);
  assert.equal(r.total, m.trace(lines).total);
});

test('Six dabs without moving give a finite free-weld score', () => {
  const d = new Deposits(new Weld('free'));
  d.gaps = [[0, 0, 0, 0, 0, 0]];
  const r = d.trace(layout('circle'));
  assert.ok(Number.isFinite(r.cv));
  assert.ok(Number.isFinite(r.sDimes));
  assert.equal(r.total, 0);
});

test('Rotating the positioner with the arc off gives no tie-in credit', () => {
  const m = new Tube(), d = new Deposits(m);
  m.x = m.X1;
  m.step();
  assert.equal(m.far, m.X1);
  assert.equal(m.weldFar, m.X0);
  assert.ok(d.grade().tie < 0);
});

test('Steady hand rewards real contacts and gap correction on a T joint', async () => {
  const { SteadyHand } = await import('../motion.js');
  const { Rhythm } = await import('../trials.js');
  const m = new Weld('line', 'tee'), d = new Deposits(m);
  const bot = new Bot({ joint:'tee', amps:m.J.amps, jitter:.12 });
  const hand = new SteadyHand(), rhythm = new Rhythm(), dt = 1/60;
  let trim = 0;
  m.gasR = .56;
  for (let i=0; i<5400; i++) {
    bot.drive(m, dt);
    if (m.on && i%12 === 0) {
      const error = .10-m.gap;
      if (Math.abs(error) > .012) trim = Math.max(-.03, Math.min(.03, trim + Math.sign(error)*.012));
    }
    m.zt = .102 + trim;
    hand.step(m, dt);
    m.step(); m.step(); m.surface(dt); d.step(dt);
    rhythm.sample(m);
    for (const e of m.events) if (e.n === 'dab') rhythm.mark(m.dabs.at(-1));
    m.events.length = 0;
    if (m.everOn && !m.on && m.offT>2.7) break;
  }
  d.finish();
  assert.equal(rhythm.medal(d.grade()),3);
});
