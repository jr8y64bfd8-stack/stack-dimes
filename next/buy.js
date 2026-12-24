// The one thing to buy, and only in the iPhone app: the full shop. Paid once, no subscription, no ads. Apple takes the money, so the game never sees a card or a name.
// till is the app's own bit of Swift (stack-dimes-app). It isn't there on the web, so this whole file sits still and everything's open.
import { $, store, till } from './state.js?v=10';
import { FREE, ORDERS, isFull, setFull } from './path.js?v=10';
import { openBook } from './paper.js?v=10';
import { snd } from './sound.js?v=10';
import { buzz } from './hands.js?v=10';

let price = '', busy = false, redraw = () => { };
const GETS = [`${['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][ORDERS.length - FREE]} more orders: outside corner, edge, V-groove, a weave, walking the cup and the exhaust tube`, 'Medal runs on every joint', 'Pulse, and the #12, #16 and #20 cups', 'Scrap plate for shapes and words'];
const NO = { offline: 'Can’t reach the App Store. Check your signal and try again.', none: 'No purchase found on this Apple Account.', pending: 'Waiting on an OK from your family. It opens by itself when that comes through.', failed: 'That didn’t go through. You weren’t charged. Try again.' };

// yes = paid for. refunded = Apple gave the money back. Anything else and it stays the way it was, so a bad signal never takes away what somebody bought
function settle({ owned, refunded } = {}) {
  const was = isFull(); if (owned) { setFull(true); store.set('full', true); } else if (refunded) { setFull(false); store.set('full', false); }
  if (isFull() !== was) redraw(); return isFull();
}
const ask = async () => { try { const s = await till.status(); if (s.price) price = s.price; settle(s); } catch { } label(); };
const say = t => { const e = $('tillSay'); if (e) e.textContent = t; }, label = () => { const b = $('tillBuy'); if (b) { b.textContent = price ? `Buy it, ${price}` : 'Buy it'; b.disabled = busy; } };

export function sell() {
  if (!till || isFull()) return; openBook('The full shop', 'Pay once and it’s yours. No subscription, no ads.'); const e = $('entries'); e.className = 'till'; $('bookX').textContent = 'Not now'; $('book').addEventListener('close', () => { $('bookX').textContent = 'Close'; }, { once: true });
  e.innerHTML = `<ul>${GETS.map(t => `<li>${t}</li>`).join('')}</ul><p class="ink">You still earn the orders one at a time, or pass the weld test and weld them all.</p><button class="go" type="button" id="tillBuy"></button><p id="tillSay" role="status"></p><button class="lk" type="button" id="tillBack">Already bought it? Restore it</button>`;
  $('tillBuy').onclick = () => run(till.buy); $('tillBack').onclick = () => run(till.restore, 'none'); busy = false; label(); ask();
}
async function run(f, nothing) {
  if (busy) return; busy = true; label(); say('Talking to the App Store'); let t = '';
  try { const r = await f.call(till); if (settle(r)) return paid(); t = r.state ? NO[r.state] || '' : nothing ? NO[nothing] : ''; } catch (e) { t = /offline|network|internet|unavailable/i.test(`${e?.code} ${e?.message}`) ? NO.offline : NO.failed; }
  busy = false; label(); say(t);
}
function paid() { busy = false; if ($('book').open) $('book').close(); snd.stamp(0); buzz('stamp'); redraw(true); }

export function openTill(f) { redraw = f; if (!till) return; till.addListener?.('change', s => { if (settle(s) && $('tillBuy') && $('book').open) paid(); }); ask(); }
