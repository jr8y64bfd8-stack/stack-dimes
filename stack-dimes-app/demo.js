// Only in the automatic test build: welds by itself so the pictures show the real thing, and says what it sees
const say = t => console.log('DEMO ' + t), wait = s => new Promise(r => setTimeout(r, s * 1000)), until = async (f, s) => { const t = Date.now(); while (!f() && Date.now() - t < s * 1000) await wait(.25); return !!f(); }, tap = id => document.getElementById(id).click();
addEventListener('error', e => console.log('TypeError? ' + e.message)); addEventListener('unhandledrejection', e => console.log('TypeError? promise ' + (e.reason?.stack || e.reason))); addEventListener('webglcontextlost', () => say('3D dropped'), true);
const t0 = Date.now(), up = await until(() => window.__sd?.V?.ready, 240), S = window.__sd, P = window.Capacitor?.Plugins || {};
const v = '?v=' + document.querySelector('link[rel=stylesheet]').href.split('v=')[1], { ORDERS } = await import('./path.js' + v), { keepPath } = await import('./state.js' + v), had = S.path.p.best.first;
say(`ready ${up} haptics ${!!P.Haptics} copy ${!!P.Preferences} size ${innerWidth}x${innerHeight} after ${Math.round((Date.now() - t0) / 1000)}s, score saved before: ${had || 'none'}`);
if (had) await new Promise(() => { });      // second time around: it only had to show that the scores came back
await wait(7); tap('go'); await wait(5); let n = 0, a = performance.now(); const f = () => { n++; requestAnimationFrame(f); }; f();      // his first order starts on its own, with the filler left to the player
await wait(4); say(`first order: arc ${S.m.on}, ${Math.round(n / (performance.now() - a) * 1000)} frames a second`); await wait(6); tap('pause'); await wait(1); tap('leave'); await wait(1);
S.begin({ kind: 'order', order: ORDERS.find(o => o.id === 'weave'), joint: 'vee', way: 'weave' }, true); await wait(14); say('weave going ' + S.m.on); await wait(8);
const done = await until(() => S.mode === 'done', 420); await wait(5); say(`finished ${done}, score ${document.getElementById('dScore').textContent}`); await wait(8);
S.home(); await wait(1); tap('bSet'); await wait(1); tap('mH'); say('help page ' + await until(() => document.getElementById('entries').textContent.length > 4000, 40)); await wait(6); tap('bookX'); tap('mX');
P.Haptics && await P.Haptics.impact({ style: 'LIGHT' }).then(() => say('buzzed'), e => say('no buzz ' + e.message));
keepPath({ ...S.path.p, best: { first: 91, travel: 90, tee: 88, lap: 84 } }); S.paper.toCurrent(); S.paper.draw(); await wait(1); say('order 5 button: ' + document.getElementById('go').innerText); const k = P.Preferences ? (await P.Preferences.keys()).keys : []; say('copied saves ' + k.sort().join(' '));
