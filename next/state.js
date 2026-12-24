// Everything the other files share: saves, settings and the weld that's on the bench.
import { CUPS, CAPS } from './cups.js?v=10';
import { carry, repair, cups, ORDERS, setFull } from './path.js?v=10';

export const $ = id => document.getElementById(id);
export const { X0, X1 } = window.TIG;

// #new on the end of the link plays it like a brand new player, in its own set of saves, so your real records are never touched
export const NEW = /new/.test(location.hash), KEY = NEW ? 'dimes.new.' : 'dimes.';
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } }
};
if (NEW) {                                                      // clean every time you open the link, but a reload in the same tab keeps your place
  let same = false; try { same = !!sessionStorage.getItem('dimes.new'); sessionStorage.setItem('dimes.new', '1'); } catch { }
  if (!same) try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY)) localStorage.removeItem(k); } catch { }
}

// Only the iPhone app has a till (buy.js). Until it says the full shop is paid for, the app opens with the free orders
export const till = window.Capacitor?.Plugins?.Till; if (till) setFull(store.get('full', false) === true);

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const PLAN = { circle: 'Circle', square: 'Square', heart: 'Heart', star: 'Star', word: 'Word', blank: 'Blank' };

/* ---------- saves ---------- */
// records, trials and hand are the same ones the old version uses, so nothing earned there gets lost
export const records = obj(store.get('records', {})), book = obj(store.get('trials', {})), old = obj(store.get('mc3', {}));
const was = carry({ records, trials: book, best: old.best }), mine = store.get('path', null);
export const path = { p: mine ? repair(mine) : was };
if (mine) { path.p.open ||= was.open; for (const k in was.best) path.p.best[k] = Math.max(path.p.best[k] || 0, was.best[k]); }
export const keepPath = p => { path.p = p; store.set('path', p); };
store.set('path', path.p);

/* ---------- settings ---------- */
const pick = (v, list, d) => list.includes(v) ? v : d, between = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const s = { ...old, ...obj(store.get('set', {})) };
export const mc = {
  pulse: s.pulse === true, weld: between(s.weld, 15, 250, 200), hz: between(s.hz, .5, 500, 1.5), pon: between(s.pon, 10, 90, 50), pamp: between(s.pamp, 5, 95, 30), flash: pick(s.flash, ['Soft', 'Real'], null),
  fill: pick(s.fill, ['Rod', 'None'], 'Rod'), cup: pick(s.cup, Object.keys(CUPS), path.p.open ? 'big' : 'std'), cap: pick(s.cap, Object.keys(CAPS), 'long'), picked: s.picked === true || typeof old.cup === 'string',      // picked = you chose this cup yourself, so a new one never goes on the torch by itself
 
  sound: pick(s.sound, ['Off', 'Low', 'High'], 'Low'), shop: pick(s.shop, ['Busy', 'Quiet'], 'Busy'), steer: pick(s.steer, ['Stick', 'Tilt'], 'Stick'), marks: pick(s.marks, ['Auto', 'On', 'Off'], 'Auto'),
  plan: pick(s.plan, Object.keys(PLAN), 'circle'), word: typeof s.word === 'string' ? s.word.slice(0, 6) : '', heat: {}, way: {}
};
for (const [k, v] of Object.entries(obj(s.heat))) if (typeof v === 'number' && v >= 20 && v <= 250) mc.heat[k] = v;
for (const [k, v] of Object.entries(obj(s.way))) if (ORDERS.some(o => o.id === k) && ['line', 'weave', 'walk'].includes(v)) mc.way[k] = v;
export const save = () => store.set('set', mc);
export const cupNow = () => cups(path.p).includes(mc.cup) ? mc.cup : 'std';      // a cup you haven't opened yet stays in the box

/* ---------- pictures of your best welds ---------- */
export const pics = {
  get: k => { const v = store.get('pic.' + k, ''); return typeof v === 'string' && v.startsWith('data:image/jpeg') ? v : ''; },
  set: (k, url) => store.set('pic.' + k, url)
};

/* ---------- the weld on the bench ---------- */
export const G = {
  V: null, m: null, bot: null, mode: 'idle', spec: null, help: {}, amps: 0, full: 150, tx: 0, ty: 0, pws: 0, moved: 0, swung: 0, fed: 0, quick: 0,
  lines: [], segs: [], gaps: [], run: 0, trial: null, beat: null, wait: false,
  get free() { return this.m.kind === 'free' && !this.m.tube; }
};
export const fr = v => { const n = Math.round(v * 32); if (n <= 0) return '0"'; let a = n, b = 32; while (a % 2 === 0 && b > 1) { a /= 2; b /= 2; } return b === 1 ? a + '"' : `${a}/${b}"`; };
