// The clipboard version: what opens when, old saves, no-filler scoring, the shop talk and the offline copy.
// Run from the repo root with Node 22.12+ using node --test tests/next.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// next/ while it's the test version, the root once it takes over
const DIR = existsSync(new URL('../next/path.js', import.meta.url)) ? '../next/' : '../';
const at = f => new URL(DIR + f, import.meta.url), text = f => readFileSync(at(f), 'utf8');
globalThis.window = globalThis;
for (const file of ['sim', 'fast', 'bead', 'fastb']) await import(DIR + file + '.js');
const { Weld, Bot } = window.TIG;
// the live game's own model, to compare with
const LIVE = DIR === '../' ? null : await (async () => { const mine = window.TIG; for (const f of ['sim', 'fast']) await import(`../${f}.js?live`); const l = window.TIG, { Tube } = await import('../tube.js?live'); window.TIG = mine; return { Weld: l.Weld, Bot: l.Bot, Tube }; })();
const { Tube } = await import(DIR + 'tube.js');
const P = await import(DIR + 'path.js'), { fault, liveWeave } = await import(DIR + 'coach.js'), { Deposits } = await import(DIR + 'deposits.js'), { CUPS } = await import(DIR + 'cups.js'), { Rock } = await import(DIR + 'rock.js');

/* ---------- progression ---------- */
test('a new player gets one order at a time and each one opens what it says', () => {
  let p = P.fresh();
  P.ORDERS.forEach((o, i) => {
    assert.equal(P.current(p), i);
    P.ORDERS.forEach((_, n) => assert.equal(P.reach(p, n), n <= i, `order ${n + 1} while on ${i + 1}`));
    const low = P.finish(p, o.id, P.PASS - 1);
    assert.equal(low.first, false); assert.deepEqual(low.opened, []); assert.equal(P.reach(low.p, i + 1), false);
    const r = P.finish(p, o.id, P.PASS);
    assert.equal(r.first, true); assert.deepEqual(r.opened, o.opens);
    p = r.p;
  });
  assert.equal(P.count(p), P.ORDERS.length); assert.equal(p.open, true);
});
test('a worse weld never takes a score or an unlock away', () => {
  const a = P.finish(P.fresh(), 'first', 90).p, b = P.finish(a, 'first', 12);
  assert.equal(b.p.best.first, 90); assert.equal(b.better, false); assert.equal(b.first, false); assert.equal(P.reach(b.p, 1), true);
});
test('the help comes off one piece at a time', () => {
  const p = P.fresh(), keys = id => Object.keys(P.help(p, P.ORDERS[P.at(id)])).sort();
  assert.deepEqual(keys('first'), ['arc', 'heat', 'stop', 'torch']); assert.deepEqual(keys('travel'), ['arc', 'heat', 'stop']); assert.deepEqual(keys('tee'), ['heat', 'stop']); assert.deepEqual(keys('lap'), []); assert.deepEqual(keys('vee'), []);
  assert.deepEqual(P.help({ ...p, open: true }, P.ORDERS[P.at('tee')]), {});
});
test('everything an order can open is real, and nothing opens twice', () => {
  const all = P.ORDERS.flatMap(o => o.opens); assert.equal(new Set(all).size, all.length);
  assert.deepEqual([...all].sort(), Object.keys(P.TOOLS).sort());
  for (const c of Object.keys(CUPS)) assert.ok(c === 'std' || all.includes(c), c + ' never opens');
  assert.deepEqual(P.cups(P.fresh()), ['std']); assert.equal(P.cups({ ...P.fresh(), open: true }).length, Object.keys(CUPS).length);
});
test('the weld test needs both halves, and passing it opens everything', () => {
  let r = P.test(P.fresh(), 'tee', P.TEST); assert.equal(r.p.open, false); assert.deepEqual(r.left, ['vee']);
  r = P.test(r.p, 'vee', P.TEST - 1); assert.equal(r.ok, false);
  r = P.test(r.p, 'tee', 20); assert.equal(r.p.test.tee, P.TEST, 'a bad second run keeps the good one');
  r = P.test(r.p, 'vee', 90); assert.equal(r.hired, true); assert.ok(P.ORDERS.every((_, i) => P.reach(r.p, i)));
  assert.equal(P.test(r.p, 'vee', 95).hired, false, 'you only get hired once');
});

/* ---------- saves ---------- */
const OLD = { records: { tee: 91, butt: 88, circle: 81 }, trials: { lap: { rank: 2, score: 84, chain: 8 }, day: 20000, streak: 3 }, best: { exhaust: 78 } };
test('records, medals and the exhaust from the old version carry over with nothing locked', () => {
  const p = P.carry(OLD);
  assert.deepEqual(p.best, { first: 88, travel: 88, tee: 91, lap: 84, exhaust: 78 }); assert.equal(p.open, true);
  assert.equal(P.carry({ records: { tee: 20 } }).open, true, 'even one bad weld in the old version keeps it all open');
  for (const none of [undefined, {}, { records: {}, trials: {}, best: {} }, { records: null, trials: 'x', best: [] }]) assert.deepEqual(P.carry(none), P.fresh());
});
test('a damaged save turns into something safe', () => {
  for (const bad of [null, undefined, 7, 'x', [], { best: 3 }, { best: { tee: '96' } }, { open: 'yes' }, { best: { tee: NaN, lap: -5, nope: 90 } }]) assert.deepEqual(P.repair(bad), P.fresh());
  assert.deepEqual(P.repair({ open: true, best: { tee: 400, lap: 70.4 }, test: { tee: 80, butt: 90 } }), { v: 1, open: true, best: { tee: 100, lap: 70 }, test: { tee: 80 } });
});
let load = 0;
async function phone(saved, { hash = '', broken = false } = {}) {     // state.js on a phone that already has these saves
  const box = new Map(Object.entries(saved).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const api = { getItem: k => { if (broken) throw new Error('blocked'); return box.has(k) ? box.get(k) : null; }, setItem: (k, v) => { if (broken) throw new Error('full'); box.set(k, String(v)); }, removeItem: k => { box.delete(k); } };
  const store = new Proxy(api, { ownKeys: () => [...box.keys()], getOwnPropertyDescriptor: (_, k) => box.has(k) ? { enumerable: true, configurable: true, value: box.get(k) } : undefined });
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true, writable: true }); globalThis.location = { hash };
  return { state: await import(DIR + 'state.js?load=' + ++load), box };
}
test('opening the new version on a phone with old saves keeps them, and never rewrites the old settings', async () => {
  const mc3 = { cup: 'glass', cap: 'short', sound: 'High', best: { exhaust: 78 }, plan: 'word', word: 'WELD', heat: 'junk' };
  const { state, box } = await phone({ 'dimes.records': OLD.records, 'dimes.trials': OLD.trials, 'dimes.mc3': mc3, 'dimes.hand': 'Left' });
  assert.equal(state.path.p.open, true); assert.equal(state.path.p.best.exhaust, 78); assert.equal(state.path.p.best.tee, 91);
  assert.equal(state.mc.cup, 'glass'); assert.equal(state.mc.picked, true); assert.equal(state.mc.cap, 'short'); assert.equal(state.mc.sound, 'High'); assert.equal(state.mc.word, 'WELD'); assert.deepEqual(state.mc.heat, {});
  state.mc.cup = 'std'; state.save();
  assert.deepEqual(JSON.parse(box.get('dimes.records')), OLD.records); assert.deepEqual(JSON.parse(box.get('dimes.trials')), OLD.trials); assert.deepEqual(JSON.parse(box.get('dimes.mc3')), mc3);
});
test('welds made in the old version after trying the new one still count', async () => {
  const { state } = await phone({ 'dimes.path': { v: 1, open: false, best: { first: 70, tee: 99 }, test: {} }, 'dimes.records': { tee: 80, corner: 92 } });
  assert.equal(state.path.p.best.tee, 99); assert.equal(state.path.p.best.corner, 92); assert.equal(state.path.p.open, true);
});
test('junk in the saves, or no saves allowed at all, still starts', async () => {
  const a = await phone({ 'dimes.records': '{{{', 'dimes.trials': '[]', 'dimes.mc3': 'null', 'dimes.set': '{"cup":7,"hz":"fast","weld":9999,"way":{"tee":"sideways"}}', 'dimes.path': '"x"' });
  assert.equal(a.state.path.p.open, false); assert.equal(a.state.mc.cup, 'std'); assert.equal(a.state.mc.hz, 1.5); assert.equal(a.state.mc.weld, 250); assert.deepEqual(a.state.mc.way, {});
  const b = await phone({}, { broken: true }); assert.equal(b.state.path.p.open, false); assert.equal(b.state.store.set('x', 1), false);
});
test('the #new link is a clean slate that never touches the real saves', async () => {
  const { state, box } = await phone({ 'dimes.records': OLD.records, 'dimes.new.path': { open: true, best: { tee: 99 } } }, { hash: '#new' });
  assert.equal(state.path.p.open, false); assert.deepEqual(state.path.p.best, {}); state.keepPath(P.finish(state.path.p, 'first', 80).p); state.save();
  assert.deepEqual(JSON.parse(box.get('dimes.records')), OLD.records); assert.equal(box.has('dimes.path'), false); assert.equal(box.has('dimes.set'), false);
});
test('a cup you haven’t earned yet stays in the box', async () => {
  const { state } = await phone({ 'dimes.set': { cup: 'bowl' } }); assert.equal(state.cupNow(), 'std');
  state.keepPath({ ...state.path.p, open: true }); assert.equal(state.cupNow(), 'bowl');
});

/* ---------- scoring ---------- */
function weld(joint, pitch) {
  const m = new Weld('line', joint), d = new Deposits(m), bot = new Bot({ joint, amps: m.J.amps, jitter: .12, pitch }), dt = 1 / 60; m.gasR = .56;
  for (let i = 0; i < 120 * 60; i++) { bot.drive(m, dt); m.step(); m.step(); m.surface(dt); d.step(dt); m.events.length = 0; if (m.everOn && !m.on && m.offT > 2.7) { d.finish(); return d.grade(); } }
  assert.fail('weld never finished');
}
test('a weld with no filler can’t pass, and a good one with filler still gets 100', () => {
  const dry = weld('tee', 0), good = weld('tee', .085);
  assert.equal(dry.starved, true); assert.ok(dry.total <= 35, `scored ${dry.total}`);
  assert.ok(!good.starved); assert.equal(good.total, 100);
});
const R = { hole: false, part: 1, dips: 0, sTung: 1, sDimes: 1, sSize: 1, sProf: 1, sRoot: 1, sColor: 1, crater: 1, n: 30, mg: .085, size: .2, prof: .02 }, C = { ask: 130, amps: 130, ipm: 5, gas: .56, bigger: false, joint: 'tee', way: 'line', dabs: [], len: 2.5, size: [.1, .3], prof: [-.01, .05], fillet: true, slow: 5 };
const says = (r, c) => fault({ ...R, ...r }, { ...C, ...c })?.text ?? null;
test('the one thing to fix points the right way', () => {
  assert.equal(says({}, {}), null);
  assert.match(says({ sRoot: .2 }, { ipm: 8 }), /You ran 8 in\/min\. Slow to about 5/); assert.match(says({ sRoot: .2 }, { amps: 95 }), /heat up to about 130/);
  assert.match(says({ sColor: .3 }, { amps: 160 }), /Drop the heat to about 130/); assert.match(says({ sColor: .3 }, { ipm: 2.5 }), /Pick it up to about 5/);
  assert.match(says({ part: .8 }, {}), /1\/2 inch short/); assert.match(says({ starved: true }, {}), /No filler/); assert.match(says({ hole: true }, { slow: .4 }), /sat still/); assert.match(says({ hole: true }, { amps: 160 }), /Too hot/);
  assert.match(says({ sDimes: .3, mg: .16 }, {}), /Tap sooner/); assert.match(says({ sDimes: .3, mg: .04 }, {}), /too close/); assert.match(says({ dips: 2, sTung: .2 }, {}), /dipped the tungsten 2 times/);
  const wv = { way: 'weave', joint: 'vee' }; assert.match(says({ sProf: 0, over: true }, { ...wv, ipm: 1 }), /Rock quicker and get it up to 3/); assert.match(says({ sProf: 0, over: true }, { ...wv, ipm: 3 }), /Hold Filler/); assert.match(says({ sRoot: 0 }, { ...wv, ipm: 5 }), /Slow your rocks down to about 3/);
});
test('it only suggests a bigger cup if you own one', () => {
  assert.doesNotMatch(says({ sColor: .7 }, { gas: .42 }), /cup/); assert.match(says({ sColor: .7 }, { gas: .42, bigger: true }), /bigger cup/);
});

/* ---------- weaving and walking with one thumb ---------- */
// A real thumb: up and down in a bit of an arc, starts off center and creeps. push = pixels to the left on purpose. Returns the average speed in in/min, or the grade of a whole weld
function rocked(joint, way, { hz = 1.3, px = 32, push = 0, sec = 14, still = false, lift = 1e9, whole = false, plain = false, done = null, model = Weld, amps = 0 }) {
  const m = new model('weave', joint), d = new Deposits(m), rock = new Rock(), dt = 1 / 60; m.gasR = .56; m.walk = way === 'walk' ? { step: .07, swing: m.J.swing } : null; if (plain) d.braid = { step() { }, next() { } }; let t = 0, off = 0, x0 = 0, t0 = 0;
  for (let i = 0; i < 60 * (whole ? 110 : 40); i++) {
    const go = t > 0 || m.on && m.pw > .17, end = whole && m.x >= 2.98; if (go) t += dt; if (end) off += dt; m.at = (amps || m.J.amps) * Math.max(0, 1 - off / 1.6); m.zt = .102; m.dab = go && !end;
    const y = still ? 0 : Math.sin(t * hz * 6.2832) * px + 11 + Math.sin(t * .7) * 9, x = still ? 0 : (y - 11) * .35 - push; rock.drive(m, dt, go && !end && t < lift ? x : null, y);
    m.step(); m.step(); m.surface(dt); d.step(dt); m.events.length = 0;
    if (!whole && t > 3 && !t0) { t0 = t; x0 = m.x; } if (!whole && t > sec) return (m.x - x0) / (t - t0) * 60; if (whole && m.everOn && !m.on && m.offT > 2.4) { d.finish(); done?.(d); return d.grade(); }
  }
  assert.fail('never got there');
}
test('rocking up and down is all it takes to move a weave or a walk ahead', () => {
  for (const way of ['weave', 'walk']) for (const hz of [.8, 1.4, 2.5]) for (const px of [22, 44]) { const v = rocked('tee', way, { hz, px }); assert.ok(v > 1.6 && v < 3.8, `${way} at ${hz} rocks a second and ${px} px went ${v.toFixed(1)} in/min`); }
});
test('left won’t outrun the root, right slows it down and then backs it up, and a resting or lifted thumb stays put', () => {
  for (const way of ['weave', 'walk']) {
    const go = o => rocked('tee', way, o), plain = go({}); assert.ok(go({ push: 55 }) < 4.1); assert.ok(go({ push: -25 }) < plain * .7); assert.ok(go({ push: -60, sec: 5 }) < -1);
    assert.ok(go({ push: -60, sec: 25 }) > -.7, 'it stops at the end of the plate'); assert.ok(Math.abs(go({ still: true })) < .1); assert.ok(go({ lift: 3 }) < .4);
  }
});
test('a whole weave and a whole walk pass with nothing but rocking and Filler held down', () => {
  for (const [j, way] of [['vee', 'weave'], ['tee', 'walk']]) { const r = rocked(j, way, { whole: true }); assert.equal(r.part, 1); assert.ok(r.total >= 90, `${way} scored ${r.total}`); }
});

/* ---------- parking the torch ---------- */
// strike, wait for the puddle, never move. rod: is Filler held. Returns [seconds to a hole or null, seconds of warning before it, what's left]
function parked(joint, way, amps, rod, sec = 40) {
  const line = way === 'line', m = new Weld(line ? 'line' : 'weave', joint), d = new Deposits(m), dt = 1 / 60; m.gasR = .56; m.walk = way === 'walk' ? { step: .07, swing: m.J.swing } : null; m.vt = m.yt = 0; let warn = null, go = false;
  for (let t = 0; t < sec; t += dt) { go ||= m.pw > .15; m.at = amps; m.zt = .102; m.dab = rod && go; m.step(); m.step(); m.surface(dt); d.step(dt); m.events.length = 0; if (warn === null && m.risk > .9) warn = t; if (m.hole) return [t, t - warn, d]; } return [null, 0, d];
}
test('park a weave and it falls through: as fast as a stringer when it’s hot, and sooner or later at any heat', () => {
  const [a] = parked('tee', 'line', 200, false), [b] = parked('tee', 'weave', 200, false); assert.ok(Math.abs(a - b) < .3, `stringer ${a.toFixed(1)} s, weave ${b.toFixed(1)} s`);
  for (const [j, way, amps, lo, hi] of [['vee', 'weave', 200, 10, 20], ['tee', 'walk', 150, 15, 30], ['vee', 'weave', 150, 20, 35]]) { const [t, warn] = parked(j, way, amps, true), n = `${j} at ${amps} A with Filler held`; assert.ok(t > lo && t < hi, `${n}: ${t}`); assert.ok(warn > 3, `${n}: only ${warn.toFixed(1)} s of warning`); }
});
test('a weave that blows through still gets drawn, graded and scrapped', () => {
  const [t, , d] = parked('butt', 'weave', 150, true); assert.ok(t < 10); d.finish(); d.all(); d.pack(); const r = d.grade(); assert.equal(r.hole, true); assert.ok(r.total <= 35); assert.match(says({ hole: true }, { way: 'weave', slow: 0 }), /sat still too long/);
});
test('park a stringer and it falls through on every joint, the butt no sooner than it used to', () => {
  for (const [j, amps, lo, hi] of [['tee', 150, 15, 25], ['lap', 150, 12, 22], ['edge', 150, 18, 30], ['butt', 100, 16, 18]]) { const [t] = parked(j, 'line', amps, false); assert.ok(t > lo && t < hi, `${j} at ${amps} A: ${t}`); }
});
const alike = (x, y, n) => { assert.notEqual(x.constructor, y.constructor); assert.equal(!!x.hole, !!y.hole, n); for (const k of ['h', 'H', 'F', 'ox', 'pk']) assert.ok(Buffer.from(x[k].buffer).equals(Buffer.from(y[k].buffer)), `${n} ${k}`); };
test('stringers that keep moving, the exhaust tube and free weld come out exactly like the live game', { skip: !LIVE }, () => {
  const line = (T, j, amps) => { const m = new T.Weld('line', j), b = new T.Bot({ joint: j, amps, jitter: .12 }); m.gasR = .56; for (let i = 0; i < 60 * 45 && !m.hole; i++) { b.drive(m, 1 / 60); m.step(); m.step(); m.surface(1 / 60); m.events.length = 0; } return m; };
  for (const [j, amps] of [['tee', 150], ['lap', 150], ['vee', 200], ['butt', 100]]) alike(line({ Weld, Bot }, j, amps), line(LIVE, j, amps), j);
  const sit = (T, k, amps) => { const m = k === 'tube' ? new T.Tube() : new T.Weld('free'); m.gasR = .56; for (let i = 0; i < 60 * 16 && !m.hole; i++) { m.at = amps; m.zt = .102; m.vt = i > 60 * 12 ? .08 : 0; m.dab = i % 60 < 10; m.step(); m.step(); m.surface(1 / 60); m.events.length = 0; } return m; };
  for (const [k, amps] of [['tube', 60], ['tube', 90], ['free', 110]]) alike(sit({ Weld, Tube }, k, amps), sit(LIVE, k, amps), `${k} at ${amps} A`);
});
test('a weave that keeps moving comes out exactly like it does in the live game, even way too hot', { skip: !LIVE }, () => {
  for (const [j, way, amps] of [['vee', 'weave', 200], ['tee', 'walk', 173]]) { const run = model => { let m; const r = rocked(j, way, { whole: true, hz: .7, amps, model, done: d => { m = d.m; } }); return [r, m]; }, [a, x] = run(Weld), [b, y] = run(LIVE.Weld); assert.deepEqual(a, b); alike(x, y, j); }
});

/* ---------- what a finished weave looks like ---------- */
const lobes = (joint, way, o) => { let b; rocked(joint, way, { whole: true, ...o, done: d => { d.braid.pack(); b = d.braid; } }); const p = b.p, g = p.slice(1).map((q, i) => q.x - p[i].x).slice(4, -3), a = g.reduce((x, y) => x + y, 0) / g.length; return { p, wide: b.wide, gap: a, rough: Math.sqrt(g.reduce((x, y) => x + (y - a) ** 2, 0) / g.length) / a }; };
test('a weave or a walk sets in two rows of lapped lobes, one toe and then the other', () => {
  for (const [j, way] of [['vee', 'weave'], ['tee', 'walk']]) for (const hz of [.7, 1.3, 2.2]) {
    const { p, wide, gap, rough } = lobes(j, way, { hz }), name = `${way} at ${hz} rocks a second`; assert.ok(p.slice(1).every((q, i) => q.side === -p[i].side), name);
    assert.ok(gap / wide > .1 && gap / wide < .2, `${name}: lobes ${(gap / wide).toFixed(2)} of the width apart`); assert.ok(rough < .3, `${name}: spacing off by ${rough.toFixed(2)}`); assert.ok(p.slice(6, -3).every(q => q.e > .7 && q.hi - q.lo > .12), name);
  }
});
test('barely rocking leaves plain ripples, not lobes', () => { assert.ok(lobes('vee', 'weave', { px: 4, push: 52 }).p.slice(6, -3).every(q => q.e < .3)); });
test('the lobes are only in the drawing. The weld and the score don’t know about them', () => {
  const run = plain => { let b; const r = rocked('tee', 'walk', { whole: true, plain, done: d => { b = d.bead; } }); return [r, b]; }, [a, x] = run(false), [b, y] = run(true); assert.deepEqual(a, b); for (const k of ['ph', 'am', 'hl', 'R']) assert.ok(Buffer.from(x[k].buffer).equals(Buffer.from(y[k].buffer)), k);
});
test('a weave tells you to hold Filler, and tells you again if you let go', () => {
  const m = { everOn: true, on: true, area: 0, noRod: false, dabs: [], path: 0, t: 5, bead: { rv: [] } }, c = { PW: .2, near: 2, blow: .4, swung: 5, fed: 5, pace: 3 }, wv = { way: 'weave', joint: 'vee' };
  assert.match(liveWeave(m, { ...c, close: true })[0], /blow through/); assert.match(liveWeave(m, c)[0], /Hold Filler down/); m.dabs = [.5]; assert.match(liveWeave(m, c)[0], /Keep holding/); m.bead.rv = [1, 2, 3]; m.path = 1; assert.equal(liveWeave(m, c)[0], ''); assert.match(liveWeave(m, { ...c, fed: 3 })[0], /Don’t let go of Filler/);
  assert.match(says({ starved: true }, wv), /Hold Filler down/); assert.match(says({ sProf: .4 }, { ...wv, fed: .4 }), /let up on Filler/); assert.doesNotMatch(says({ sProf: .4 }, { ...wv, fed: .98 }), /let up/);
});

/* ---------- files ---------- */
test('the weld math is the live game’s, plus the one change the owner asked for: park the torch and it lets go', { skip: DIR === '../' }, () => {
  const undo = s => s.replace(/ {6}\/\/ The six joints\. A puddle holds up[^]*?\n {6}\}\n/, '').replace('this.pw > this.J.blow * this.soft : this.kind === \'weave\' ? this.risk > 1 : ', 'this.pw > this.J.blow : ').replace(' xs: X0, fwd: 0, sit: 0, soft: 1, risk: 0,', '').replace(/ {4}park: 10, parkLine: 14, sag: \.015,[^\n]*\n/, '');
  for (const f of ['sim', 'fast']) assert.equal(undo(text(f + '.js')), readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8'), f + '.js has some other change in it');
  for (const f of ['bead', 'fastb', 'holes', 'tube', 'motion', 'trials', 'cups', 'look']) assert.ok(readFileSync(at(f + '.js')).equals(readFileSync(new URL(`../${f}.js`, import.meta.url))), f + '.js was changed');
});
// Only the iPhone app sells anything. On the web isFull() is always true, which is what every other test here runs on
test('the app is free for the first four orders, and one purchase opens the rest', () => {
  assert.equal(P.isFull(), true, 'the web version has to start with everything open'); const all = P.ORDERS.map(o => o.id), pass = ids => ({ ...P.fresh(), best: Object.fromEntries(ids.map(i => [i, 90])) }), can = p => all.filter((_, i) => P.reach(p, i));
  P.setFull(false);
  try {
    const four = all.slice(0, P.FREE); assert.deepEqual(four, ['first', 'travel', 'tee', 'lap']); assert.deepEqual(can(P.fresh()), ['first']); assert.deepEqual(can(pass(['first'])), ['first', 'travel']);
    for (const p of [pass(four), pass(all), { ...P.fresh(), open: true }]) { assert.deepEqual(can(p), four); assert.deepEqual([...P.tools(p)].sort(), ['lava', 'medals', 's8']); assert.deepEqual(P.cups(p), ['std', 's8', 'lava']); assert.deepEqual(P.joints(p), ['butt', 'tee', 'lap']); }
    assert.equal(P.current(pass(four)), P.FREE, 'done with the free ones, so the clipboard should turn to the first one that isn’t'); assert.equal(P.finish(pass(four), 'corner', 90).opened.length, 0);
    const t = P.test(P.test(P.fresh(), 'tee', 80).p, 'vee', 80); assert.equal(t.hired, true); assert.deepEqual(can(t.p), four, 'the weld test skips ahead, it doesn’t get around paying');
  } finally { P.setFull(true); }
  assert.deepEqual(can(pass(four4())), [...four4(), 'corner'], 'what you earned before you paid still counts'); function four4() { return all.slice(0, 4); }
});
// Apple asks for a privacy page and a way to reach us, and it has to be true. Save something new? Say so in about.html, then add it here
const SAVED = { records: 'your scores', trials: 'medals, daily streak', path: 'which orders you’ve passed', set: 'your settings', hand: 'which hand you use', mc3: 'your settings', 'pic.': 'pictures the game draws of your best welds', full: 'whether you’ve bought the full shop' };
test('the privacy page covers everything the game saves, and the help page is where the game looks for it', () => {
  const page = text('about.html'), files = readdirSync(at('./')).filter(f => f.endsWith('.js') && f !== 'three.js');
  for (const f of files) { for (const [, k] of text(f).matchAll(/store\.(?:get|set)\('([^']+)'/g)) assert.ok(SAVED[k], `${f} saves "${k}" and the privacy page doesn’t say so`); if (!['state.js', 'sw.js'].includes(f)) assert.doesNotMatch(text(f), /localStorage|sessionStorage|indexedDB|document\.cookie/, f + ' saves something on its own'); assert.doesNotMatch(text(f), /sendBeacon|XMLHttpRequest|WebSocket|getUserMedia/, f); }
  for (const t of Object.values(SAVED)) assert.ok(page.includes(t), t); assert.match(text('paper.js'), /fetch\('about\.html\?v=\d+'\)/); assert.match(page, /<main>[\s\S]*id="help"[\s\S]*id="privacy"[\s\S]*id="licenses"[\s\S]*<\/main>/);
  assert.match(page, /mailto:fwcreates@icloud\.com/); assert.doesNotMatch(page, /CAPACITOR_COPYRIGHT|\{\{|TODO/);
});
test('the offline copy has every file, all on the same version, and nothing comes off the internet', () => {
  const sw = text('sw.js'), v = sw.match(/const V = (\d+)/)[1], list = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(q => q[1]), has = f => assert.ok(list.includes(f), f + ' is missing from sw.js');
  for (const f of list) if (f !== './') assert.ok(existsSync(at(f.split('?')[0])), f + ' is in sw.js but not in the folder');
  const code = list.filter(f => /\.js\?/.test(f)).map(f => f.split('?')[0]), own = code.filter(f => f !== 'three.js'), page = text('index.html'), css = text('style.css');
  for (const f of own) for (const [, q] of text(f).matchAll(/from '\.\/([^']+)'/g)) has(q);
  for (const [, q] of page.matchAll(/(?:src|href)="([^"#]+)"/g)) has(q); for (const [, q] of css.matchAll(/url\(([^)#]+)\)/g)) has(q);
  for (const f of own) for (const [, q] of text(f).matchAll(/'([\w-]+\.(?:jpg|png|webp))'/g)) has(q);
  for (const j of [...P.JOINTS, 'tube']) has(`parts/${j}.jpg`);
  for (const s of [sw, page, css, ...own.map(text)]) for (const [, n] of s.matchAll(/\?v=(\d+)/g)) assert.equal(n, v, 'mixed versions');
  for (const s of [page, css, ...own.map(text)]) assert.doesNotMatch(s.replaceAll('http://www.w3.org/', ''), /https?:\/\//);
});
