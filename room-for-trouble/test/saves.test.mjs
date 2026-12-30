// Can anybody lose their progress? A pretend phone gets damaged saves, half-written saves, full storage and two tabs at once.
import assert from 'node:assert/strict';
import { openSaves, KEYS, mendSet, mendWorld } from '../saves.js';
import * as S from '../sim.js'; import * as W from '../world.js'; import { LEVELS } from '../levels.js';
import { suite, dice } from './kit.mjs';
const { test, end } = suite();

class Phone { // localStorage, more or less
  constructor(start = {}) { this.m = new Map(Object.entries(start)); this.full = false; this.dead = false; }
  getItem(k) { if (this.dead) throw new Error('SecurityError'); return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.dead) throw new Error('SecurityError'); if (this.full) throw new Error('QuotaExceededError'); this.m.set(k, String(v)); }
  json(k) { return JSON.parse(this.m.get(k)); }
}
const rooms = LEVELS.map(l => l.name);
const fresh = { sens: 1, boost: true, tapWall: false, vol: .6, music: .6, track: 'shuffle', left: false, flip: null, steer: null, sway: null, gear: null };
const look = { guns: ['halo', 'torch', 'twin', 'zapper', 'chicken'], looks: ['astro', 'mech', 'welder'], paints: 9, skins: 5, tracks: ['drift', 'dark'] };
const open = phone => openSaves(() => phone, { rooms, fresh, look });
const GOOD = { best: { 'Mind the gap': 12.5, 'Boing': 31.2, 'Moving day': 88 }, last: 11, world: { feats: ['first', 'bell'], pops: [0, 4, 27], best: { 'The Long Jump': 3.4 }, seen: ['Home', 'The Old Stop'], falls: 6, home: ['Pip', 'Murk'], plus: true } };
const SET = { sens: 1.4, boost: false, tapWall: true, vol: .3, music: .1, track: 'dark', flip: false, gear: { gun: 'chicken', look: 'welder', paint: { chicken: 7 }, suit: {}, skin: 4 } };
const text = o => JSON.stringify(o), good = () => new Phone({ [KEYS.save]: text(GOOD), [KEYS.set]: text(SET) });
const has = (d, msg, exact = true) => { // everything in GOOD is still there. (Not exact: damage can turn 88 into 80. The room still counts as finished)
  for (const k in GOOD.best) if (exact) assert.equal(d.best[k], GOOD.best[k], msg + ': best time in ' + k); else assert(d.best[k] <= GOOD.best[k], msg + ': lost ' + k);
  for (const k of ['feats', 'pops', 'seen', 'home']) for (const v of GOOD.world[k]) assert(d.world[k].includes(v), `${msg}: ${k} ${v}`);
  assert(d.world.best['The Long Jump'] <= 3.4, msg); assert(d.world.falls >= 6, msg); assert.equal(d.world.plus, true, msg);
};
const JUNK = [null, 0, -1, 2.5, 1e99, 'x', '', true, false, [], {}, [null], [1, 'a', {}], { a: null }, { 'Mind the gap': 'fast' }];

test('broken settings leave progress alone', () => { for (const bad of ['{', '', 'null', '[]', '"x"', '7', '{"vol":', 'undefined']) { const p = good(); p.m.set(KEYS.set, bad); const g = open(p); has(g.saved, bad); g.saved.last = 1; g.save(); has(p.json(KEYS.save), 'after a save, ' + bad); assert.equal(g.set.vol, .6); } });
test('broken progress leaves settings alone', () => { const p = good(); p.m.set(KEYS.save, '{"best":{"Mi'); const g = open(p); assert.equal(g.set.sens, 1.4); assert.equal(g.set.gear.gun, 'chicken'); g.save(); assert.equal(p.json(KEYS.set).sens, 1.4); });
test('one bad field only loses itself', () => {
  let n = 0; const times = (o, msg) => { for (const [k, t] of Object.entries(o)) assert(typeof t === 'number' && t > 0 && t < 1e6, `${msg}: ${k} has the time ${text(t)}`); };
  for (const k of ['best', 'last', 'world']) for (const v of JUNK) { const d = structuredClone(GOOD); d[k] = v; const p = new Phone({ [KEYS.save]: text(d) }), g = open(p); g.save(); const back = p.json(KEYS.save); n++;
    if (k !== 'best') assert.equal(back.best.Boing, 31.2, k + ' ' + text(v)); if (k !== 'world') assert(back.world.home.includes('Pip'), k + ' ' + text(v)); assert(Number.isInteger(back.last) && back.last >= 0 && back.last < rooms.length); times(back.best, `${k} = ${text(v)}`); times(g.saved.best, `${k} = ${text(v)}`); times(back.world?.best || {}, `${k} = ${text(v)}`); }
  for (const k of Object.keys(GOOD.world)) for (const v of JUNK) { const d = structuredClone(GOOD); d.world[k] = v; const p = new Phone({ [KEYS.save]: text(d) }), g = open(p); g.save(); const w = p.json(KEYS.save).world; n++;
    for (const o of ['feats', 'pops', 'seen', 'home']) if (o !== k) assert.deepEqual(w[o], GOOD.world[o], `${k} = ${text(v)} hurt ${o}`); if (k !== 'best') assert.equal(w.best['The Long Jump'], 3.4); times(w.best, `world ${k} = ${text(v)}`); }
  return n + ' damaged saves';
});
test('damaged text is put aside, not thrown away', () => { const bad = '{"best":{"Mind the gap":12.5},"last":', p = new Phone({ [KEYS.save]: bad }), g = open(p); g.save(); g.save(); open(p).save(); assert.deepEqual(p.json(KEYS.odd)[KEYS.save], [bad]); });
test('a half-written save: the second copy brings everything back', () => { const p = good(); open(p).save(); const whole = p.m.get(KEYS.save); for (let i = 0; i < whole.length; i++) { p.m.set(KEYS.save, whole.slice(0, i)); const g = open(p); has(g.saved, 'cut at ' + i); g.save(); has(p.json(KEYS.save), 'cut at ' + i); } return whole.length + ' cuts'; });
test('a half-written second copy does not matter either', () => { const p = good(); open(p).save(); const whole = p.m.get(KEYS.twin); for (let i = 0; i < whole.length; i += 7) { p.m.set(KEYS.twin, whole.slice(0, i)); has(open(p).saved, 'cut at ' + i); } });
test('random damage, 3000 times: never stops the game, never loses the second copy', () => { dice(3); const p = good(); open(p).save(); const whole = p.m.get(KEYS.save); for (let n = 0; n < 3000; n++) { const a = [...whole]; for (let k = 0; k < 1 + n % 4; k++) a[Math.random() * a.length | 0] = '{}[]",:0x-n'[Math.random() * 11 | 0]; const q = new Phone({ [KEYS.save]: a.join(''), [KEYS.twin]: whole, [KEYS.set]: a.slice(5).join('') }), g = open(q); has(g.saved, a.join(''), false); g.save(); has(q.json(KEYS.save), a.join(''), false); } });
test('two tabs: the old one can not take anything away', () => { const p = good(), a = open(p), b = open(p); a.saved.best['Look up'] = 9; a.saved.world.home.push('Chip'); a.saved.best.Boing = 20; a.save(); b.saved.last = 3; b.save(); const d = p.json(KEYS.save); has({ ...d, best: { ...d.best, Boing: 31.2 } }, 'after the old tab'); assert.equal(d.best['Look up'], 9); assert.equal(d.best.Boing, 20); assert(d.world.home.includes('Chip')); assert.equal(d.last, 3); });
test('once you know a stop nobody has to teach it again, not even in an old tab', () => { const p = good(), a = open(p), b = open(p); a.saved.taught = ['Mind the gap', 'Boing']; a.save(); b.saved.taught = ['Look up']; b.save(); assert.deepEqual([...open(p).saved.taught].sort(), ['Boing', 'Look up', 'Mind the gap']); p.m.set(KEYS.save, text({ ...GOOD, taught: ['Boing', 7, null, 'Boing'] })); p.m.delete(KEYS.twin); assert.deepEqual(open(p).saved.taught, ['Boing']); });
test('best times only get better', () => { const p = good(), g = open(p); g.saved.best.Boing = 99; g.save(); assert.equal(p.json(KEYS.save).best.Boing, 31.2); });
test('storage that refuses everything: the game still starts', () => { const p = good(); p.dead = true; const g = open(p); assert.equal(g.save(), false); assert.equal(g.saved.last, 0); assert.equal(g.set.vol, .6); });
test('storage that is full: nothing stored gets hurt', () => { const p = good(), g = open(p); p.full = true; g.saved.best['Look up'] = 9; assert.equal(g.save(), false); has(p.json(KEYS.save), 'full'); p.full = false; assert.equal(g.save(), true); assert.equal(p.json(KEYS.save).best['Look up'], 9); });
test('the first version kept rooms by number', () => { const g = open(new Phone({ [KEYS.save]: '{"best":{"0":14,"2":30,"7":5},"last":4}', [KEYS.set]: '{"snd":false,"vol":0.7}' })); assert.equal(g.saved.best['Mind the gap'], 14); assert.equal(g.saved.best['Fall fast'], 30); assert(!('7' in g.saved.best)); assert.equal(g.set.vol, 0); assert(!('snd' in g.set)); });
test('fields from a newer version survive', () => { const p = new Phone({ [KEYS.save]: text({ ...GOOD, v: 9, stars: { Boing: 3 }, best: { ...GOOD.best, 'A room from next year': 12 } }) }), g = open(p); g.save(); const d = p.json(KEYS.save); assert.equal(d.v, 9); assert.deepEqual(d.stars, { Boing: 3 }); assert.equal(d.best['A room from next year'], 12); });
test('saving twice changes nothing', () => { const p = good(), g = open(p); g.save(); const a = p.m.get(KEYS.save); g.save(); open(p).save(); assert.equal(p.m.get(KEYS.save), a); });
test('touching a wall: off for everybody, whatever the old switch said, until you switch it on', () => { for (const old of ['{"tap":true}', '{"tap":false}', '{}', null]) { const p = new Phone(old ? { [KEYS.set]: old } : {}), g = open(p); assert.equal(g.set.tapWall, false, 'old settings: ' + old); g.set.tapWall = true; g.save(); assert.equal(open(p).set.tapWall, true); } });
test('motion switches nobody touched stay undecided', () => { const g = open(new Phone({ [KEYS.set]: '{"vol":0.2,"steer":"yes"}' })); assert.equal(g.set.flip, null); assert.equal(g.set.steer, null); g.set.flip = true; g.save(); });
test('walking out never fails, and nobody shares a seat', () => {
  dice(8); const some = () => JUNK[Math.random() * JUNK.length | 0], names = S.newState(W.WORLD).bodies.filter(b => b.it?.lost).map(b => b.it.lost.name), pickN = () => Array.from({ length: Math.random() * 16 | 0 }, () => Math.random() < .8 ? names[Math.random() * names.length | 0] : some());
  for (let n = 0; n < 160; n++) { const w = n < JUNK.length ? JUNK[n] : { feats: Math.random() < .5 ? some() : ['bell', 'nope'], pops: Math.random() < .5 ? some() : [1, 99, -4, 1], best: some(), seen: some(), falls: some(), home: Math.random() < .2 ? some() : pickN(), plus: some() }; const s = W.begin(S.newState(W.WORLD), w);
    const seats = s.bodies.filter(b => b.homed && b.it?.lost).map(b => b.seat.join()); assert.equal(new Set(seats).size, seats.length, 'two in one seat: ' + text(w)); if (Array.isArray(w?.home)) for (const x of names) if (w.home.includes(x)) assert(s.bodies.some(b => b.it?.lost?.name === x && b.homed), x + ' lost his seat'); for (let i = 0; i < 4; i++) S.step(s, {}, 1 / 120); const k = W.keep(s); assert.deepEqual(mendWorld(k), { ...k, plus: k.plus }); }
});
test('a block you moved stays where you put him, even if the game closes while you carry him', () => {
  const s = W.begin(S.newState(W.WORLD)), b = s.bodies.find(b => b.it?.lost?.name === 'Pip'), run = n => { for (let i = 0; i < n; i++) { S.step(s, {}, 1 / 120); s.events.length = 0; } }, back = () => W.begin(S.newState(W.WORLD), mendWorld(JSON.parse(text(W.keep(s))))).bodies.find(b => b.it?.lost?.name === 'Pip');
  run(60); assert.deepEqual(W.keep(s).moved, {}, 'nobody moved yet'); s.p.e = [12, 1.6, 30]; b.c = [12, .5, 28]; run(200); let c = back().c; assert(S.len(S.sub(c, b.c)) < .1, 'put down at ' + b.c + ', came back at ' + c);
  s.p.yaw = 0; s.p.pitch = -.6; run(2); assert(S.grab(s) && s.held === b, 'could not pick him up'); s.p.e = [-8, 1.6, 34]; b.c = [-8, 1.2, 32.6]; run(160); assert.equal(s.held, b); c = back().c; assert(Math.hypot(c[0] - s.p.e[0], c[2] - s.p.e[2]) < .6 && c[1] < .6, 'carried to ' + s.p.e + ', came back at ' + c);
});
test('a spot in the middle of nowhere is ignored', () => { for (const at of [[0, -30, 0], [0, 200, 0], [899, 5, 1], [0, .1, 32, 4], 'here', null, [NaN, 1, 1]]) { const s = W.begin(S.newState(W.WORLD), { moved: { Pip: at, Nobody: [1, 1, 1] } }), b = s.bodies.find(b => b.it?.lost?.name === 'Pip'); assert.deepEqual(b.c, b.home, text(at)); } });
test('a block that is already hopping to his seat counts', () => { const s = W.begin(S.newState(W.WORLD)), b = s.bodies.find(b => b.it?.lost?.name === 'Pip'); b.c = [0, .5, 4]; for (let i = 0; i < 400 && !b.ride; i++) S.step(s, {}, 1 / 120); assert(b.ride, 'never lifted off'); assert.deepEqual(W.keep(s).home, ['Pip']); });
test('a softer voice on first play and one upgrade for old phones', () => {
  const read = d => mendSet(d, { ...fresh, voice: .4 }, look);
  assert.equal(read({}).voice, .4);
  const updated = read({ voice: .85 });
  assert.equal(updated.voice, .4);
  for (const voice of [0, .25, .95]) assert.equal(read({ voice }).voice, voice);
  assert.equal(read({ ...updated, voice: .85 }).voice, .85);
});
test('two tabs keep the faster ghost, the longest chain and both souvenirs',()=>{
  const phone=good(), a=open(phone), b=open(phone);
  const best={time:.05,path:[10,16,340,1]};
  a.saved.world.album={best,chain:4,stamps:{lap:21000}};
  b.saved.world.album={best:{...best,time:.08},chain:3,stamps:{secret:21001}};
  a.save(); b.save();
  const fresh=open(phone).saved;
  has(fresh,'after a race');
  assert.deepEqual(fresh.world.album,{best,chain:4,stamps:{lap:21000,secret:21001}});
});
for(const key of ['album','express']) test('set aside damaged '+key,()=>{
  const bad=key==='album'?{world:{album:{stamps:{flower:'oops',chain:101},best:{time:7,path:[]}}}}:
    {express:{runs:{100:[2,'oops',5]},dates:[99,'bad']}};
  const raw=text(bad), phone=new Phone({[KEYS.save]:raw});
  const {saved}=open(phone);
  assert(phone.json(KEYS.odd)[KEYS.save].includes(raw));
  if(key==='album') assert.equal(saved.world.album.stamps.chain,101);
  else assert.deepEqual(saved.express.runs[100],[2,0,5]);
});
end();
