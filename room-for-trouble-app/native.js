/* iPhone app only. build-web.mjs puts this first in index.html, before the game's own script.
   window.TroubleApp is what the game looks for (game.js, near "The iPhone app"). On the web it isn't there. */
(() => {
  const plugins = window.Capacitor?.Plugins || {}, { Haptics, Preferences: store } = plugins, Shop = plugins.WholeLine || window.Capacitor?.registerPlugin?.('WholeLine');

  // Vibration. The game says how hard something hit, and each kind gets the iPhone feel that fits
  const FEEL = { light: ['impact', 'LIGHT'], medium: ['impact', 'MEDIUM'], heavy: ['impact', 'HEAVY'], good: ['notification', 'SUCCESS'], bad: ['notification', 'WARNING'] };
  let last = 0;
  const haptic = kind => {
    const f = FEEL[kind], now = performance.now(); if (!Haptics || !f || now - last < 70) return; last = now;
    (f[0] === 'impact' ? Haptics.impact({ style: f[1] }) : Haptics.notification({ type: f[1] })).catch(() => {});
  };

  // iOS can clear a web view's storage when the phone runs low on space, so the app keeps a second copy of the saves.
  // Missing ones go back before the game reads them. Anything that's still here wins over the copy.
  const ours = k => typeof k === 'string' && k.startsWith('rft-'), write = Storage.prototype.setItem; let gaveUp = false;
  const restore = (async () => {
    if (!store) return;
    try {
      const { keys } = await store.keys();
      for (const key of keys.filter(ours)) {
        if (localStorage.getItem(key) !== null) continue;
        const { value } = await store.get({ key }); if (gaveUp) return;
        if (value != null) write.call(localStorage, key, value);
      }
    } catch { /* saves on the page still work without the copy */ }
    if (gaveUp) return;
    // The game saves every ten seconds in free roam. Copies go out in small batches
    const dirty = new Set(Object.keys(localStorage).filter(ours)); let timer = 0;
    const flush = () => { clearTimeout(timer); timer = 0; for (const key of dirty) { const value = localStorage.getItem(key); if (value !== null) store.set({ key, value }).catch(() => {}); } dirty.clear(); };
    Storage.prototype.setItem = function (key, value) { write.call(this, key, value); if (this === localStorage && ours(key)) { dirty.add(key); timer ||= setTimeout(flush, 1500); } };
    // What gets removed leaves the copy, too, or the next start would bring it back (a refunded purchase, say)
    const drop = Storage.prototype.removeItem; Storage.prototype.removeItem = function (key) { drop.call(this, key); if (this === localStorage && ours(key)) { dirty.delete(key); store.remove({ key }).catch(() => {}); } };
    addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); flush();
  })();

  window.TroubleApp = {
    haptic,
    roamAfter: 15, // free roam opens after this many stops
    // The App Store (WholeLinePlugin.swift). wholeline.js in the game has the locks and the card that sells it
    store: Shop ? { status: () => Shop.status(), price: () => Shop.price(), buy: () => Shop.buy(), restore: () => Shop.restore(), onChange: f => { Shop.addListener('change', f); } } : null,
    // Nobody waits on a dead screen: if the copy doesn't answer, the game starts without it
    restored: Promise.race([restore, new Promise(done => setTimeout(() => { gaveUp = true; done(); }, 2500))]),
  };
})();
