// The front of the machine: pulse, torch, steering, sound. Nothing here has to be touched to weld.
import { $, G, mc, save, path } from './state.js?v=10';
import { CUPS, CAPS } from './cups.js?v=10';
import { ORDERS, FREE, isFull, tools, opener, cups } from './path.js?v=10';
import { canTilt, tilt } from './hands.js?v=10';
import { snd } from './sound.js?v=10';
import { about } from './paper.js?v=10';

const HZ = [.5, .6, .8, 1, 1.2, 1.5, 1.8, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 18, 20, 25, 33, 50, 75, 100, 125, 150, 200, 300, 500], LIM = { weld: [15, 250, 5], pon: [10, 90, 5], pamp: [5, 95, 5] };
export const hzT = v => v % 1 ? v.toFixed(1) : String(v);
export const pulseOf = () => mc.pulse && has('pulse') ? { peak: mc.weld, base: Math.max(5, mc.weld * mc.pamp / 100), pps: mc.hz, on: mc.pon / 100 } : null;
const has = k => tools(path.p).has(k), share = () => mc.pon / 100 + mc.pamp / 100 * (1 - mc.pon / 100);
export const fitPulse = need => { mc.weld = Math.max(15, Math.min(250, Math.round(need / share() / 5) * 5)); };
const NOPE = 'The phone didn’t share its motion, so you’re on the stick. Close the page, open it again and tap Allow.';

const box = $('machine'), pics = {}; let need = 130, tiltT = '', kitT = '', shut = () => { };
const sw = (id, now, l) => `<div class="sw" role="group" data-s="${id}">${l.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === now}">${t || v}</button>`).join('')}</div>`;
const line = (t, sub, ctl) => `<div class="line"><span>${t}${sub ? `<small${/^Opens/.test(sub) ? ' class="lock"' : ''}>${sub}</small>` : ''}</span>${ctl}</div>`;
const dial = (k, v, t) => `<div class="st" data-k="${k}"><button class="key" type="button" aria-label="${t} down">−</button><span><b class="led">${v}</b>${t}</span><button class="key" type="button" aria-label="${t} up">+</button></div>`;
const after = k => { const n = ORDERS.indexOf(opener(k)); return isFull() || n < FREE ? `Opens with order ${n + 1}` : 'Opens with the full shop'; };

function draw() {
  const can = has('pulse'), on = mc.pulse && can, mine = cups(path.p), cup = mine.includes(mc.cup) ? mc.cup : 'std', avg = Math.round(mc.weld * share()), d = avg - need, y = box.scrollTop;
  box.innerHTML = `<div class="name">Machine</div>
    ${line('Pulse', can ? '' : after('pulse'), can ? sw('pulse', on ? 'On' : 'Off', [['Off'], ['On']]) : '')}
    ${on ? `<div class="dials">${dial('weld', mc.weld, 'peak amps')}${dial('hz', hzT(mc.hz), 'pulses a second')}${dial('pon', mc.pon, 'peak time %')}${dial('pamp', mc.pamp, 'background %')}</div><p id="avg"${Math.abs(d) > 10 ? ' class="off"' : ''}>Averages ${avg} A. ${Math.abs(d) <= 10 ? 'Right for this order.' : `This order wants about ${need}, so it’ll run ${d > 0 ? 'hot' : 'cold'}.`}</p>${line('Pulse flash', 'Real flash can bother people who react to flashing light', sw('flash', mc.flash || 'Soft', [['Soft'], ['Real']]))}` : ''}
    ${line('Red marks', { Auto: 'On until you pass that order', On: 'Always there', Off: 'Never' }[mc.marks], sw('marks', mc.marks, [['Auto'], ['On'], ['Off']]))}
    ${path.p.open ? line('Filler', mc.fill === 'None' ? 'Fusion only. Won’t count toward an order' : '', sw('fill', mc.fill, [['Rod'], ['None']])) : ''}
    ${canTilt ? line('Steer with', tiltT || (mc.steer === 'Tilt' ? 'Lean left to travel, level to stop. Turn on rotation lock' : ''), sw('steer', mc.steer, [['Stick'], ['Tilt']])) : ''}
    ${line('Stick on the', '', sw('side', $('deck').classList.contains('lefty') ? 'Left' : 'Right', [['Left'], ['Right']]))}
    ${line('Sound', '', sw('sound', mc.sound, [['Off'], ['Low'], ['High']]))}
    ${line('Shop', mc.shop === 'Quiet' ? 'Nobody working in the back' : '', sw('shop', mc.shop, [['Quiet'], ['Busy']]))}
    <h3>Torch</h3><img id="kP" alt="Your torch with a ${CUPS[cup].name} cup"><p id="kN">${kitT || CUPS[cup].note}</p>
    <div class="kc">${Object.keys(CUPS).map(k => `<button class="key${mine.includes(k) ? '' : ' shut'}" type="button" data-c="${k}" aria-pressed="${k === cup}"><img alt="" src="${pics[k] || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}">${CUPS[k].name}</button>`).join('')}</div>
    <h3>Back cap</h3><div class="kc">${Object.keys(CAPS).map(k => `<button class="key" type="button" data-b="${k}" aria-pressed="${k === mc.cap}">${CAPS[k].name}</button>`).join('')}</div>
    <button class="go" type="button" id="mX">Done</button><button type="button" id="mH">Help, privacy and licenses</button>`;
  wire(cup); box.scrollTop = y; shots(cup);
}
function wire(cup) {
  const set = { pulse: v => { mc.pulse = v === 'On'; if (mc.pulse) { fitPulse(need); if (!mc.flash) $('flash').showModal(); } }, flash: v => { if (v === 'Real' && mc.flash !== 'Real') $('flash').showModal(); else mc.flash = v; }, marks: v => { mc.marks = v; }, fill: v => { mc.fill = v; }, shop: v => { mc.shop = v; if (G.V) G.V.shop.busy = v !== 'Quiet'; },
    sound: v => { mc.sound = v; snd.set(v); snd.start(); if (v !== 'Off') setTimeout(() => snd.drop({ pw: .2 }), 60); }, side: v => { if ((v === 'Left') !== $('deck').classList.contains('lefty')) $('swap').click(); },
    steer: async v => { tiltT = ''; if (v === 'Stick') { mc.steer = 'Stick'; return; } if (await tilt.start()) mc.steer = 'Tilt'; else { mc.steer = 'Stick'; tiltT = NOPE; } save(); draw(); } };
  box.querySelectorAll('.sw').forEach(s => s.querySelectorAll('button').forEach(b => { b.onclick = () => { set[s.dataset.s](b.dataset.v); save(); draw(); box.querySelector(`[data-s=${s.dataset.s}] [aria-pressed=true]`)?.focus({ preventScroll: true }); }; }));
  box.querySelectorAll('.st').forEach(s => s.querySelectorAll('button').forEach((b, n) => { b.onclick = () => { const k = s.dataset.k, up = n ? 1 : -1; if (k === 'hz') { let q = HZ.findIndex(v => v >= mc.hz); if (q < 0) q = HZ.length - 1; mc.hz = HZ[Math.max(0, Math.min(HZ.length - 1, q + up))]; } else { const [lo, hi, st] = LIM[k]; mc[k] = Math.max(lo, Math.min(hi, mc[k] + up * st)); } save(); draw(); }; }));
  box.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { const k = b.dataset.c; if (!cups(path.p).includes(k)) kitT = `${CUPS[k].name}: ${after(k).replace('Opens', 'opens')}.`; else { mc.cup = k; mc.picked = true; kitT = ''; } save(); draw(); }; });
  box.querySelectorAll('[data-b]').forEach(b => { b.onclick = () => { mc.cap = b.dataset.b; save(); draw(); }; }); $('mX').onclick = close; $('mH').onclick = about;
}
// pictures of the torch, taken with the same 3D view as the weld
function shots(cup) {
  if (!G.V || !G.V.jt) return; const d = Math.min(3, devicePixelRatio || 1), r = $('kP'); r.src = G.V.shot(CUPS[cup], mc.cap, r.clientWidth * d, r.clientHeight * d);
  const todo = [...box.querySelectorAll('.kc [data-c]')].filter(b => !pics[b.dataset.c]), next = () => { const b = todo.shift(); if (!b || box.hidden) return; const i = b.firstChild; if (!i.clientWidth) return; pics[b.dataset.c] = G.V.shot(CUPS[b.dataset.c], 'button', i.clientWidth * d, i.clientHeight * d, true); const now = box.querySelector(`[data-c=${b.dataset.c}] img`); if (now) now.src = pics[b.dataset.c]; setTimeout(next, 30); }; setTimeout(next, 30);
}
export const redraw = () => { if (!box.hidden) draw(); };
const flash = v => { mc.flash = v; save(); $('flash').close(); redraw(); }; $('fSoft').onclick = () => flash('Soft'); $('fReal').onclick = () => flash('Real'); $('flash').oncancel = () => flash('Soft');
export function open(ask, done) { need = ask; shut = done || (() => { }); tiltT = kitT = ''; box.hidden = false; box.scrollTop = 0; draw(); $('home').inert = true; $('mX').focus({ preventScroll: true }); }
export function close() { box.hidden = true; $('home').inert = false; save(); shut(); }
