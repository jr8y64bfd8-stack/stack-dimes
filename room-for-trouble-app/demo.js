// Only in the automatic test build on GitHub's Mac. It plays by itself and says on the console what happened,
// so the workflow knows when to take each picture.
addEventListener('error', e => console.log('TypeError? ' + e.message)); addEventListener('unhandledrejection', e => console.log('TypeError? promise ' + (e.reason?.stack || e.reason)));
addEventListener('webglcontextlost', () => console.log('DEMO 3D dropped'), true);
// The App Store can't be reached from here, so the demo looks at the card that sells the Whole Line, and then plays as if somebody had bought it
let give = () => {}; { const s = window.TroubleApp?.store; if (s) { const on = s.onChange; s.onChange = f => { give = f; on(f); }; } }
const say = m => console.log('DEMO ' + m), wait = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
const key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
const shown = id => !!$(id) && !$(id).hidden && $(id).getClientRects().length > 0;
const until = async (ok, sec) => { const t = Date.now(); while (!ok() && Date.now() - t < sec * 1000) await wait(200); return ok(); };
(async () => {
  const up = await until(() => $('play') && !$('play').disabled, 300), css = getComputedStyle(document.documentElement);
  say(`ready ${up} native ${!!window.Capacitor?.isNativePlatform?.()} haptics ${!!window.Capacitor?.Plugins?.Haptics} copy ${!!window.Capacitor?.Plugins?.Preferences} gl ${!!document.createElement('canvas').getContext('webgl2')} voice ${typeof speechSynthesis} inset ${css.getPropertyValue('--sl').trim()}/${css.getPropertyValue('--st').trim()} roam ${$('roamBtn2').textContent}`);
  await wait(6000); $('play').click(); await wait(2500); say('started ' + !shown('start') + ' stop ' + $('rName').textContent);
  await wait(5000); key('KeyW', true); await wait(1500); key('KeyW', false); $('ba').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); $('ba').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); await wait(2000);
  say('playing fps ' + $('fps').textContent); await wait(4000);
  $('menuBtn').click(); await wait(1500); say('menu ' + shown('menu')); await wait(4000);
  $('setBtn').click(); await wait(800); say('settings ' + shown('settings') + ' about ' + shown('about')); $('setBack').click(); await wait(400); $('homeBtn').click(); await wait(600);
  $('roomsBtn2').click(); await wait(600); const nine = document.querySelectorAll('.tile')[8]; nine.click(); await wait(900); say('sale ' + (nine.classList.contains('paid') && shown('line')) + ' ' + $('lineLead').textContent); await wait(5000); $('lineBack').click(); await wait(400); give({ owned: true }); await wait(400); say('bought ' + !document.querySelectorAll('.tile')[8].classList.contains('paid') + ' roam ' + $('roamBtn2').textContent); $('roomsBack').click(); await wait(600);
  window.TroubleApp.roamAfter = 0; $('roomsBtn2').click(); await wait(800); say('stops ' + document.querySelectorAll('.tile').length); $('roomsBack').click(); await wait(600);
  $('roamBtn2').click(); await until(() => !shown('start'), 90); await wait(3000); key('KeyW', true); await wait(2500); key('KeyW', false); say('outside ' + document.body.classList.contains('on') + ' fps ' + $('fps').textContent);
  await wait(6000); let saved = 0; try { saved = (await window.Capacitor.Plugins.Preferences.keys()).keys.length; } catch { saved = -1; } say('copies ' + saved); say('done'); window.demoDone = true;
})().catch(e => console.log('TypeError? demo ' + (e?.stack || e)));
