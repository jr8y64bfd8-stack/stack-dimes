// The one purchase (wholeline.js): what's free, what's locked, and that nobody loses what he paid for
import assert from 'node:assert/strict'; import { suite } from './kit.mjs'; import { makeLine, FREE, KEY } from '../wholeline.js';
const { test, end } = suite(), rest = () => new Promise(r => setTimeout(r)), disk = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem(k, v) { o[k] = v; }, removeItem(k) { delete o[k]; } });
// a pretend App Store. state: what Apple says. buys: what happens when somebody presses Buy
const shop = ({ state = {}, buys = { owned: true }, back = {}, price = '$1.99' } = {}) => { const s = { tell: null, asked: 0, status: async () => { if (state instanceof Error) throw state; return state; }, price: async () => ({ price }), buy: async () => { s.asked++; if (buys instanceof Error) throw buys; return buys; }, restore: async () => { if (back instanceof Error) throw back; return back; }, onChange: f => { s.tell = f; } }; return s; };
const run = async (o = {}, d = disk()) => { const log = [], seen = [], s = o.none ? null : shop(o), line = makeLine({ store: s, disk: d, paint: p => seen.push(p), changed: v => log.push('changed ' + v), done: go => { log.push('done'); go?.(); } }); await rest(); return { line, s, d, log, seen, last: () => seen.at(-1) }; };
const oops = (message, code) => Object.assign(Error(message), { code });

const web = await run({ none: true }), fresh = await run(), asked = []; fresh.line.gate(8, () => asked.push('nine')); await rest(); const card = { ...fresh.last() }; await fresh.line.buy(); const bought = { card, log: [...fresh.log], asked: [...asked], disk: { ...fresh.d.o } };
fresh.s.tell({ owned: false }); const unsure = fresh.line.locked(20); fresh.s.tell({ refunded: true }); const refund = { locked: fresh.line.locked(20), disk: { ...fresh.d.o } };
const poor = await run({ state: oops('No internet', 'offline') }, disk({ [KEY]: '1' })), moved = await run({ state: { owned: true } });
const wait = await run({ buys: { owned: false, state: 'pending' } }), later = []; wait.line.gate('daily', () => later.push('daily')); await rest(); await wait.line.buy(); const waiting = { say: wait.last().say, locked: wait.line.locked('daily') }; wait.s.tell({ owned: true });
const no = await run({ buys: { owned: false, state: 'cancelled' }, back: { owned: false } }); let went = 0; no.line.gate('roam', () => went++); await no.line.buy(); const quiet = no.last().say; await no.line.restore(); const none = no.last().say; no.line.close(); no.s.tell({ owned: true });
const off = await run({ buys: oops('No internet', 'offline') }); off.line.gate(9, () => {}); await off.line.buy(); const bad = await run({ buys: oops('Hm', 'failed') }); bad.line.gate(9, () => {}); await bad.line.buy();
const twice = await run(); twice.line.gate(9, () => {}); await Promise.all([twice.line.buy(), twice.line.buy()]);

test('on the web everything is open', () => { assert(!web.line.locked(24) && !web.line.locked('roam') && !web.line.locked('daily')); let n = 0; assert(web.line.gate(24, () => n++)); assert.equal(n, 1); assert.equal(web.seen.length, 0); });
test('in the app the first eight stops are free, and nothing else', () => { const l = makeLine({ store: shop() }); assert.deepEqual([0, 7, 8, 24, 'roam', 'daily'].map(l.locked), [false, false, true, true, true, true]); assert.equal(FREE, 8); });
test('the card has the price, and buying it goes where you wanted to go', () => { assert.equal(bought.card.price, '$1.99'); assert.equal(bought.card.what, 8); assert.deepEqual(bought.asked, ['nine']); assert.deepEqual(bought.log, ['changed true', 'done']); assert.deepEqual(bought.disk, { [KEY]: '1' }); });
test('"not owned" alone never takes it away, a refund does', () => { assert.equal(unsure, false); assert.equal(refund.locked, true); assert.deepEqual(refund.disk, {}); });
test('no signal: what you bought stays open', () => assert(!poor.line.locked(24)));
test('a new phone: Apple knows, and it opens by itself', () => { assert(!moved.line.locked(24)); assert.equal(moved.d.o[KEY], '1'); });
test('waiting for a parent: it says so, and opens when they say yes', () => { assert.match(waiting.say, /Waiting on an OK/); assert(waiting.locked); assert.deepEqual(later, ['daily']); });
test('changing your mind is fine, and it does not nag', () => { assert.equal(quiet, ''); assert.match(none, /No purchase found/); });
test('a card you closed does not send you somewhere later', () => { assert.equal(went, 0); assert(!no.line.locked('roam')); });
test('when it goes wrong it says what happened', () => { assert.match(off.last().say, /signal/); assert.match(bad.last().say, /weren't charged/); assert(off.line.locked(9) && bad.line.locked(9)); });
test('two quick taps on Buy ask once', () => assert.equal(twice.s.asked, 1));
end();
