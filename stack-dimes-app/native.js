// iPhone app only. iOS can clear a web view's storage when the phone runs low on space, so the app keeps a second copy of the scores and settings.
// Missing ones go back before the game reads its saves. Anything still here wins over the copy. Pictures of your welds are too big for it, so they aren't copied.
window.dimesRestore = (() => {
  const box = window.Capacitor?.Plugins?.Preferences; if (!box) return Promise.resolve();
  const ours = k => typeof k === 'string' && k.startsWith('dimes.') && !/^dimes\.(pic|new)\./.test(k), write = Storage.prototype.setItem, copy = key => box.set({ key, value: localStorage.getItem(key) }).catch(() => { }); let late = false;
  const put = (async () => {
    try { for (const key of (await box.keys()).keys.filter(ours)) { if (localStorage.getItem(key) !== null) continue; const { value } = await box.get({ key }); if (late) return; if (value != null) write.call(localStorage, key, value); } } catch { /* the game still saves the normal way */ }
    if (late) return; Object.keys(localStorage).filter(ours).forEach(copy);
    Storage.prototype.setItem = function (key, value) { write.call(this, key, value); if (this === localStorage && ours(key)) copy(key); };
  })();
  return Promise.race([put, new Promise(done => setTimeout(() => { late = true; done(); }, 2500))]);      // never leave a player waiting on it. If the copy doesn't answer, start without it and don't write over it this time
})();
