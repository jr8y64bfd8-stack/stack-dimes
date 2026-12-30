import { combineBooks, readBook } from './clubBook.js';
import { combinePasses, readPass } from './expressPass.js';
// Everything the phone remembers between visits.
//
// The rules, so nobody loses their progress:
// 1. Settings and progress are read separately. A bad one can't take the other one with it.
// 2. Every field is checked by itself. A bad field goes back to normal, the good ones next to it stay.
// 3. Anything that can't be read is put aside under its own name before something is written over it.
// 4. Progress is stored twice, and a save only ever adds to what's already stored. So an old tab,
//    or a second one, can't take away a room or a block that you finished somewhere else.
//
// No page and no drawing in here, so the tests can hand it a pretend phone.

export const KEYS = { set: 'rft-set', save: 'rft-save', twin: 'rft-save-2', odd: 'rft-odd' };
const VERSION = 1;

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const inside = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const isName = v => typeof v === 'string' && v.length > 0 && v.length < 80;
const union = (a, b) => [...new Set([...a, ...b])];

// Each checker gets `bad`, which it calls whenever it had to throw something away
const pickList = (v, ok, bad) => {
  if (v === undefined) return [];
  if (!Array.isArray(v)) { bad(); return []; }
  const good = v.filter(ok); if (good.length < v.length) bad();
  return [...new Set(good)];
};
const pickTimes = (v, bad) => { // names and best times, in seconds
  const out = {}; if (v === undefined) return out;
  if (!isObj(v)) { bad(); return out; }
  for (const [k, t] of Object.entries(v)) if (isName(k) && inside(t, .01, 1e6)) out[k] = t; else bad();
  return out;
};
const pickCounts = (v, bad) => { // names and the fewest doors it took. None at all is a real answer
  const out = {}; if (v === undefined) return out;
  if (!isObj(v)) { bad(); return out; }
  for (const [k, n] of Object.entries(v)) if (isName(k) && Number.isInteger(n) && n >= 0 && n < 1e5) out[k] = n; else bad();
  return out;
};
const pickSpots = (v, bad) => { // names and places
  const out = {}; if (v === undefined) return out;
  if (!isObj(v)) { bad(); return out; }
  for (const [k, p] of Object.entries(v)) if (isName(k) && Array.isArray(p) && p.length === 3 && p.every(x => inside(x, -900, 900))) out[k] = [...p]; else bad();
  return out;
};
const quicker = (a, b) => { const out = { ...b }; for (const k in a) out[k] = Math.min(a[k], out[k] ?? Infinity); return out; };

// ---------- what's been done outside ----------
export function mendWorld(w, bad = () => {}) {
  if (w !== undefined && !isObj(w)) bad();
  const d = isObj(w) ? w : {};
  if (d.falls !== undefined && !inside(d.falls, 0, 1e9)) bad();
  return {
    ...d, ...(d.album!==undefined && {album:readBook(d.album,bad)}),
    feats: pickList(d.feats, isName, bad), seen: pickList(d.seen, isName, bad), home: pickList(d.home, isName, bad),
    pops: pickList(d.pops, v => Number.isInteger(v) && v >= 0 && v < 1000, bad),
    best: pickTimes(d.best, bad), falls: inside(d.falls, 0, 1e9) ? Math.floor(d.falls) : 0, plus: d.plus === true, moved: pickSpots(d.moved, bad)
  };
}
const mergeWorld = (a, b) => ({
  ...b, ...a, ...((a.album || b.album) && {album:combineBooks(a.album,b.album)}), feats: union(a.feats, b.feats), seen: union(a.seen, b.seen), home: union(a.home, b.home), pops: union(a.pops, b.pops),
  best: quicker(a.best, b.best), falls: Math.max(a.falls, b.falls), plus: a.plus || b.plus
});

// ---------- progress ----------
export function mendSave(d, rooms, bad = () => {}) {
  const best = pickTimes(d.best, bad);
  // the first version stored rooms by number, and only the first three are still the same rooms
  for (const k of Object.keys(best)) if (/^\d+$/.test(k)) { const n = rooms[k]; if (k < 3) best[n] = Math.min(best[n] ?? Infinity, best[k]); delete best[k]; }
  let last = d.last;
  if (!Number.isInteger(last) || last < 0) { // lost track of the room: the one after the last you finished
    if (last !== undefined) bad();
    last = rooms.reduce((at, n, i) => best[n] ? i + 1 : at, 0);
  }
  const out = { ...d, v: Math.max(VERSION, inside(d.v, 0, 1e6) ? d.v : 0), best, few: pickCounts(d.few, bad), last: Math.min(rooms.length - 1, last) };
  if (d.taught !== undefined) out.taught = pickList(d.taught, isName, bad); // stops where nobody has to point at things anymore
  if (d.express !== undefined) out.express = readPass(d.express,bad);
  if (d.world !== undefined) out.world = mendWorld(d.world, bad);
  return out;
}
// mine is this tab's, theirs is what's stored. Where you are comes from mine, what you've done comes from both
export const merge = (mine, theirs) => {
  const out = { ...theirs, ...mine, v: Math.max(mine.v, theirs.v), best: quicker(mine.best, theirs.best), few: quicker(mine.few, theirs.few) };
  if (mine.taught || theirs.taught) out.taught = union(mine.taught || [], theirs.taught || []);
  if (mine.express || theirs.express) out.express = combinePasses(mine.express, theirs.express);
  if (mine.world && theirs.world) out.world = mergeWorld(mine.world, theirs.world); else if (theirs.world || mine.world) out.world = mine.world || theirs.world;
  return out;
};

// ---------- settings ----------
// what moves by itself. null means nobody has touched the switch yet, so it follows the phone's Reduce Motion setting
export const MOTION = ['flip', 'steer', 'sway'];
export function mendSet(d, fresh, look, bad = () => {}) {
  const out = { ...fresh, ...d };
  // Older settings saved the loud default even when nobody touched the slider.
  if ("voice" in fresh) {
    if (!d.voiceMix && d.voice === .85) out.voice = fresh.voice;
    out.voiceMix = 1;
    if (out.muteVoice) { out.voice = 0; out.muteVoice = false; } // (the switch is gone, the slider goes all the way down)
  }
  if (d.snd === false) out.vol = 0; delete out.snd; // the old on and off switch
  delete out.tap; // so is this one. Touching a wall used to shoot unless you turned it off, now it doesn't unless you turn it on (tapWall)
  for (const [k, lo, hi] of [['sens', .4, 3], ['vol', 0, 1], ['music', 0, 1], ...('voice' in fresh ? [['voice', 0, 1]] : [])]) if (!inside(out[k], lo, hi)) { bad(); out[k] = fresh[k]; }
  for (const k in fresh) if (typeof fresh[k] === 'boolean' && typeof out[k] !== 'boolean') { bad(); out[k] = fresh[k]; }
  for (const k of MOTION) if (out[k] !== null && typeof out[k] !== 'boolean') { if (out[k] !== undefined) bad(); out[k] = null; }
  if (out.track !== 'shuffle' && !look.tracks.includes(out.track)) { if (d.track !== undefined) bad(); out.track = 'shuffle'; }
  const g = isObj(d.gear) ? d.gear : {}, inks = v => { const o = {}; if (isObj(v)) for (const [k, i] of Object.entries(v)) if (Number.isInteger(i) && i >= 0 && i < look.paints) o[k] = i; else bad(); else if (v !== undefined) bad(); return o; };
  if (d.gear !== undefined && d.gear !== null && !isObj(d.gear)) bad();
  out.gear = {
    gun: look.guns.includes(g.gun) ? g.gun : look.guns[0], look: look.looks.includes(g.look) ? g.look : look.looks[0],
    paint: inks(g.paint), suit: inks(g.suit), skin: Number.isInteger(g.skin) && g.skin >= 0 && g.skin < look.skins ? g.skin : 1
  };
  return out;
}

// ---------- the phone ----------
// store: hands back localStorage, or throws. rooms: every room's name, in order. fresh: settings for somebody new.
// look: what there is to pick from
export function openSaves(store, { rooms, fresh, look }) {
  const get = k => { try { return store().getItem(k); } catch { return null; } };
  const put = (k, v) => { try { store().setItem(k, v); return true; } catch { return false; } };
  // null: nothing stored. undefined: something is, but it can't be read
  const read = text => { if (text === null || text === undefined) return null; try { const d = JSON.parse(text); return isObj(d) ? d : undefined; } catch { return undefined; } };
  const aside = (k, text) => { const all = read(get(KEYS.odd)) || {}, had = Array.isArray(all[k]) ? all[k] : []; if (!had.includes(text)) put(KEYS.odd, JSON.stringify({ ...all, [k]: [...had, text].slice(-3) })); };
  // read one key and mend it. Null if there was nothing usable there
  const take = (k, mend) => { const text = get(k), d = read(text); let hurt = d === undefined; const out = d ? mend(d, () => { hurt = true; }) : null; if (hurt) aside(k, text); return out; };
  const progress = k => take(k, (d, bad) => mendSave(d, rooms, bad));

  const a = progress(KEYS.save), b = progress(KEYS.twin);
  const api = {
    set: take(KEYS.set, (d, bad) => mendSet(d, fresh, look, bad)) || mendSet({}, fresh, look),
    saved: a && b ? merge(a, b) : a || b || mendSave({}, rooms),
    ok: true, // false: this phone won't let us save
    save() {
      const now = progress(KEYS.save) || progress(KEYS.twin);
      if (now) Object.assign(api.saved, merge(api.saved, now));
      const text = JSON.stringify(api.saved);
      api.ok = put(KEYS.save, text); put(KEYS.twin, text); put(KEYS.set, JSON.stringify(api.set));
      return api.ok;
    }
  };
  return api;
}
