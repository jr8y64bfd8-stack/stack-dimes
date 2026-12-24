// The work orders: what you weld, in what order, and what passing each one opens.
// Pure rules, no page and no drawing, so tests/next.mjs can check them.

export const PASS = 65;                 // score that passes an order. Same as a Bronze medal
export const TEST = 75;                 // score needed on both halves of the weld test
export const JOINTS = ['butt', 'vee', 'tee', 'lap', 'corner', 'edge'];

// lesson: what the game does for a new welder on that order. torch = moves itself, arc = holds its own arc length,
// heat = already set, stop = tapers off by itself at the line. Each order takes one of them away.
export const ORDERS = [
  { id: 'first', joint: 'butt', name: 'First bead', stock: '11 ga 304', lesson: { torch: 1, arc: 1, heat: 1, stop: 1 },
    note: 'I’ll run the torch. You tap Filler when a red mark reaches the puddle.', opens: [] },
  { id: 'travel', joint: 'butt', name: 'Butt joint', stock: '11 ga 304', lesson: { arc: 1, heat: 1, stop: 1 },
    note: 'Same joint, your turn on the torch. Push the stick left, nice and even.', opens: [] },
  { id: 'tee', joint: 'tee', name: 'T joint', stock: '11 ga 304', lesson: { heat: 1, stop: 1 },
    note: 'Now watch your arc length. Keep it about 1/8. Stick up is longer, down is tighter.', opens: ['s8', 'lava'] },
  { id: 'lap', joint: 'lap', name: 'Lap joint', stock: '11 ga 304', lesson: {}, cold: 75,
    note: 'Nobody set the machine. Slide the heat up to what’s printed here first.', opens: ['medals'] },
  { id: 'corner', joint: 'corner', name: 'Outside corner', stock: '11 ga 304',
    note: 'Take it slow, around 4 inches a minute, or the corner won’t fill.', opens: ['scrap'] },
  { id: 'edge', joint: 'edge', name: 'Edge joint', stock: '11 ga 304',
    note: 'Two edges side by side. Easy on the heat and don’t rush it.', opens: ['pulse'] },
  { id: 'vee', joint: 'vee', name: 'V-groove', stock: '3/16 304',
    note: 'Takes the most heat. A bigger cup keeps it from graying out.', opens: ['weave', 'glass'] },
  { id: 'weave', joint: 'vee', way: 'weave', name: 'V-groove, weave', stock: '3/16 304',
    note: 'Hold Filler down the whole way. Rock the stick up and down and it moves ahead on its own.', opens: ['walk', 'big'] },
  { id: 'walk', joint: 'tee', way: 'walk', name: 'T joint, walk the cup', stock: '11 ga 304',
    note: 'Hold Filler down and let the cup ride the metal. Every rock steps it ahead.', opens: ['word', 'bowl'] },
  { id: 'exhaust', job: 'exhaust', name: 'Exhaust tube', stock: '2" x 16 ga 304',
    note: 'Tacked, purged and on the positioner. One weld all the way around, then tie in.', opens: [] }
];
export const TOOLS = { s8: '#8 cup', lava: '#10 cup', glass: '#12 glass cup', big: '#16 cup', bowl: '#20 glass cup', medals: 'medal runs and rush orders', scrap: 'the scrap plate', pulse: 'pulse', weave: 'weaving', walk: 'walking the cup', word: 'welding words' };
export const at = id => ORDERS.findIndex(o => o.id === id);

const num = v => typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};

export const fresh = () => ({ v: 1, open: false, best: {}, test: {} });

// Whatever is on the phone, hand back something safe to use
export function repair(raw) {
  const r = obj(raw), p = fresh(); p.open = r.open === true;
  for (const o of ORDERS) { const n = num(obj(r.best)[o.id]); if (n) p.best[o.id] = n; }
  for (const j of ['tee', 'vee']) { const n = num(obj(r.test)[j]); if (n) p.test[j] = n; }
  return p;
}

// First time in the new version: bring over what somebody earned in the old one. They had everything open, so nothing gets locked on them.
export function carry({ records, trials, best } = {}) {
  const p = fresh(), rec = obj(records), tr = obj(trials), job = obj(best);
  for (const o of ORDERS) {
    if (o.way) continue;                                        // the old log never said which welds were woven or walked
    const n = o.job ? num(job[o.job]) : Math.max(num(rec[o.joint]), num(obj(tr[o.joint]).score));
    if (n) p.best[o.id] = n;
  }
  p.open = [...Object.values(rec), ...Object.values(job)].some(v => num(v) > 0) || JOINTS.some(j => num(obj(tr[j]).score) > 0);
  return p;
}

// The iPhone app is free to start: the first four orders and what they open. One purchase opens the rest (buy.js). On the web there's nothing to buy, so it's all open
export const FREE = 4; let full = true; export const setFull = v => { full = !!v; }; export const isFull = () => full;
const have = o => full || ORDERS.indexOf(o) < FREE;

export const passed = (p, id) => (p.best[id] || 0) >= PASS;
export const reach = (p, i) => i >= 0 && i < ORDERS.length && have(ORDERS[i]) && (p.open || i === 0 || passed(p, ORDERS[i].id) || passed(p, ORDERS[i - 1].id));
export function current(p) {                                    // the order that belongs on top of the clipboard
  const i = ORDERS.findIndex((o, n) => reach(p, n) && !passed(p, o.id)); return i < 0 ? full ? ORDERS.length - 1 : FREE : i;
}
export const count = p => ORDERS.filter(o => passed(p, o.id)).length;
export function tools(p) {                                      // everything you've got so far
  const t = new Set(); for (const o of ORDERS) if (have(o) && (p.open || passed(p, o.id))) for (const k of o.opens) t.add(k); return t;
}
export const opener = k => ORDERS.find(o => o.opens.includes(k));
export const cups = p => { const t = tools(p); return ['std', 's8', 'lava', 'glass', 'big', 'bowl'].filter(c => c === 'std' || t.has(c)); };
export const joints = p => JOINTS.filter(j => ORDERS.some(o => o.joint === j && !o.way && have(o) && (p.open || passed(p, o.id))));      // the ones you can run for a medal

// What the game still does for you on this order
export function help(p, o) {
  if (o.id === 'first' || o.id === 'travel') return o.lesson; if (p.open || !o.lesson) return {};
  return passed(p, 'lap') ? {} : o.lesson;
}

// Write a score on an order. opened = what it just unlocked
export function finish(p, id, score) {
  const o = ORDERS[at(id)], was = p.best[id] || 0, before = tools(p), n = num(score), q = { ...p, best: { ...p.best } };
  if (n > was) q.best[id] = n;
  const first = was < PASS && n >= PASS, after = tools(q); if (first && count(q) === ORDERS.length) q.open = true;
  return { p: q, first, better: n > was, was, opened: o.opens.filter(k => after.has(k) && !before.has(k)) };
}
// The weld test: a T joint and a V-groove, no marks and no coach. Pass both and every order opens
export function test(p, joint, score) {
  const n = num(score), q = { ...p, test: { ...p.test } }; if (n > (q.test[joint] || 0)) q.test[joint] = n;
  const ok = (q.test.tee || 0) >= TEST && (q.test.vee || 0) >= TEST, hired = ok && !p.open; if (ok) q.open = true;
  return { p: q, ok, hired, left: ['tee', 'vee'].filter(j => (q.test[j] || 0) < TEST) };
}
