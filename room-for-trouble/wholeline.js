// The Whole Line. In the iPhone app the first eight stops are free, and one purchase opens the rest for good: the other stops, free roam and the Daily Express.
// window.TroubleApp.store is the App Store (native.js and WholeLinePlugin.swift in room-for-trouble-app). In a browser it isn't there, so everything is open and nobody sees any of this.
export const FREE = 8, KEY = 'rft-line';
const SAY = {
  offline: "Can't reach the App Store. Check your signal and try again.", none: 'No purchase found on this Apple Account.', unavailable: "The App Store isn't selling it right now. Try again later.",
  pending: 'Waiting on an OK from your family. It opens by itself when that comes through.', failed: "That didn't go through. You weren't charged. Try again."
};
// store: { status, price, buy, restore, onChange }. disk: localStorage. paint(state): show what's on the card. changed(owned): something got opened or locked again
export function makeLine({ store = null, disk = null, paint = () => {}, changed = () => {}, done = () => {} } = {}) {
  const remembered = () => { try { return disk?.getItem(KEY) === '1'; } catch { return false; } };
  let owned = !store || remembered(), price = '', busy = false, say = '', after = null, up = false;
  const tell = () => paint({ price, busy, say, what });
  let what = null;
  // owned: it's paid for. refunded: Apple gave the money back. Anything else leaves it the way it was, so a bad signal never takes away what somebody bought
  const settle = (r = {}) => { const was = owned; try { if (r.owned) { owned = true; disk?.setItem(KEY, '1'); } else if (r.refunded) { owned = false; disk?.removeItem(KEY); } } catch {} if (owned !== was) changed(owned); return owned; };
  // Apple keeps who paid on the phone, so that answers at once. The price comes from the App Store and can take a while
  const refresh = async () => { if (!store) return; if (!price) store.price().then(r => { if (r?.price) { price = r.price; if (up) tell(); } }, () => {}); try { if (settle(await store.status()) && up) paid(); } catch {} };
  const paid = () => { const go = after; after = null; busy = false; say = ''; up = false; done(go); };
  const run = async (ask, nothing = '') => {
    if (busy || !store) return; busy = true; say = ''; tell(); let text = '';
    try { const r = await ask(); if (settle(r)) return paid(); text = r?.state === 'pending' ? SAY.pending : r?.state === 'cancelled' ? '' : nothing && SAY[nothing]; }
    catch (e) { text = SAY[e?.code] || (/offline|network|internet/i.test(String(e?.message)) ? SAY.offline : SAY.failed); }
    busy = false; say = text; tell();
  };
  store?.onChange?.(r => { if (settle(r) && up) paid(); }); // it can finish later: a parent says yes, or it was bought on another phone. Apple can also refund it
  const locked = at => !owned && (typeof at !== 'number' || at >= FREE);
  const out = {
    locked, owned: () => owned, forSale: !!store, refresh,
    // at: a stop's number (the first one is 0), 'roam' or 'daily'. go() runs right away if it's open, and otherwise after somebody has bought it. Says whether it was open
    gate(at, go) { if (!locked(at)) { go(); return true; } what = at; after = go; up = true; busy = false; say = ''; tell(); refresh(); return false; },
    buy: () => run(() => store.buy()), restore: () => run(() => store.restore(), 'none'), close() { up = false; after = null; }
  };
  refresh(); return out;
}
