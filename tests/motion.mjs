import test from 'node:test';
import assert from 'node:assert/strict';
import { SteadyHand } from '../motion.js';

const dt = 1 / 60;
const command = (vt = 0, zt = .102) => ({ kind: 'line', on: true, vt, zt });

test('Acorn drift is repeatable, bounded and crosses neutral', () => {
  const hand = new SteadyHand();
  const sweep = () => Array.from({ length: 3600 }, () => {
    const m = command();
    hand.step(m, dt);
    assert.equal(m.vt, 0);
    return m.zt;
  });
  const heights = sweep();
  assert.ok(Math.max(...heights) <= .132 && Math.min(...heights) >= .072);
  assert.ok(Math.max(...heights) > .12 && Math.min(...heights) < .084);
  hand.reset();
  assert.deepEqual(sweep(), heights);
});

test('Travel ramps, reverses, brakes and stays in the requested range', () => {
  const hand = new SteadyHand();
  const speed = v => {
    const m = command(v);
    hand.step(m, dt);
    return m.vt;
  };
  const first = speed(.2);
  assert.ok(first > 0 && first < .1);
  for (let i = 0; i < 60; i++) assert.ok(speed(.2) <= .2);
  assert.ok(speed(.2) > .199);
  assert.ok(speed(-.06) > 0);
  for (let i = 0; i < 60; i++) assert.ok(speed(-.06) >= -.06);
  assert.ok(speed(-.06) < -.059);
  let coast = 0;
  for (let i = 0; i < 30; i++) coast += Math.abs(speed(0)) * dt;
  assert.ok(coast > 0 && coast < .004);
  assert.equal(speed(0), 0);
});

test('Height corrections stay inside stick limits and pitch wraps smoothly', () => {
  const hand = new SteadyHand();
  for (let i = 0; i < 180; i++) {
    const m = command(0, i % 2 ? .30 : 0);
    hand.step(m, dt);
    assert.ok(m.zt >= 0 && m.zt <= .30);
  }
  const tilt = pitch => hand.step(command(), dt, { raw: [0, pitch] });
  tilt(179);
  tilt(-179);
  assert.equal(hand.trim, 0);
  for (let i = 0; i < 60; i++) tilt(-160);
  assert.ok(hand.trim > .039 && hand.trim <= .04);
  for (let i = 0; i < 60; i++) tilt(155);
  assert.ok(hand.trim < -.039 && hand.trim >= -.04);
  hand.step({ ...command(), on: false }, dt);
  tilt(45);
  assert.equal(hand.trim, 0);
  assert.equal(hand.level, 45);
});

test('Inactive commands and other techniques are untouched', () => {
  const hand = new SteadyHand();
  for (const overrides of [{ kind: 'free' }, { kind: 'weave' }, { done: true }, { on: false }]) {
    const m = { ...command(.1, .15), ...overrides };
    hand.step(m, dt);
    assert.deepEqual(m, { ...command(.1, .15), ...overrides });
  }
});
