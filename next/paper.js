// The clipboard: work orders, rush orders, the scrap plate, the weld test, the inspection slip and the wall of your welds.
import { $, G, mc, save, path, pics, records, book, PLAN, X0, X1 } from './state.js?v=10';
import { ORDERS, FREE, TOOLS, PASS, TEST, isFull, passed, reach, current, tools, opener, count, joints, at } from './path.js?v=10';
import { medals, daily } from './trials.js?v=10';
import { snd } from './sound.js?v=10';

const J = window.TIG.JOINTS, NAME = { butt: 'Butt joint', vee: 'V-groove', tee: 'T joint', lap: 'Lap joint', corner: 'Outside corner', edge: 'Edge joint', tube: 'Exhaust tube' }, STOCK = { vee: '3/16 304', tube: '2" x 16 ga 304' };
export const nameOf = j => NAME[j];
export const told = (j, way = 'line') => j === 'lap' && way !== 'line' ? Math.round(J.lap.amps * 1.1 / 5) * 5 : J[j].amps;      // the heat printed on the order
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- drawings ---------- */
export const medal = r => { const [a, b, c] = [, ['#e7a877', '#a8613a', '#5e3217'], ['#eef2f5', '#a7b0b8', '#59626a'], ['#ffe08a', '#d79a1e', '#7a5205']][r]; return `<svg class="medal" viewBox="0 0 28 34" role="img" aria-label="${medals[r]} medal"><path d="M7 1h6l2 12h-6zM21 1h-6l-2 12h6z" fill="#8f2219"/><circle cx="14" cy="22" r="10.500" fill="${b}" stroke="${c}"/><circle cx="14" cy="22" r="7.300" fill="${a}" stroke="${c}" stroke-opacity=".5"/><path d="M9 24.500q5-6 10-4.500" fill="none" stroke="${c}" stroke-width="1.800"/></svg>`; };
// The print's weld symbol where there's a plain one for the joint. Otherwise the joint seen from the end.
function symbol(j) {
  const line = '<path d="M10 104L28 40H117"/><path d="M10 104l-.600-14 7.800 2z" fill="currentColor" stroke="none"/>', T = (x, y, t) => `<text x="${x}" y="${y}">${t}</text>`;
  const s = { butt: `${line}<path d="M58 40V60M67 40V60"/>${T(80, 58, '2½')}`, vee: `${line}<path d="M52 40L62 58L72 40"/>${T(80, 58, '2½')}${T(49, 77, '75°')}`, tee: `${line}<path d="M66 40V58L84 40"/>${T(38, 58, '1/8')}${T(90, 58, '2½')}` }[j === 'lap' ? 'tee' : j];
  if (s) return `<svg class="sym" viewBox="0 0 122 112" aria-hidden="true">${s}</svg>`;
  const c = { corner: '<path class="f" d="M22 13L17.500 8.500L3 21L7 25.500ZM22 13L26.500 8.500L41 21L37 25.500Z"/><path class="w" d="M16 8.500Q22 1.500 28 8.500L22 13.500Z"/>', edge: '<path class="f" d="M15 8H21.500V25H15ZM22.500 8H29V25H22.500Z"/><path class="w" d="M14.500 8Q22 1 29.500 8Q22 12 14.500 8Z"/>', tube: '<path class="f" d="M2 7H21V10H2ZM23 7H42V10H23ZM2 20H21V23H2ZM23 20H42V23H23Z"/><path class="w" d="M19 7Q22 4 25 7V10H19ZM19 23Q22 26 25 23V20H19Z"/>' }[j];
  return `<svg class="sym" viewBox="0 -2 44 32" style="stroke-width:1" aria-hidden="true">${c}</svg>`;
}
const SHAPES = { blank: '<path d="M6 3H38V23H6Z"/>', circle: '<circle cx="22" cy="13" r="9.500"/>', square: '<path d="M12.500 3.500H31.500V22.500H12.500Z"/>', heart: '<path d="M22 22.500C9 14 11.500 4 17 4Q20.500 4 22 8Q23.500 4 27 4C32.500 4 35 14 22 22.500Z"/>', star: '<path d="M22 2.500L24.700 9.600L32.300 10L26.400 14.700L28.400 22L22 17.900L15.600 22L17.600 14.700L11.700 10L19.300 9.600Z"/>', word: '<path d="M4 21L10 5L16 21M6 15.500H14M21 5V21H25Q31 20 28.500 13.500Q31 6 25 5ZM41 8Q34 1 34 13T41 18"/>' };
const ring = '<svg viewBox="0 0 44 45" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="22" cy="22.500" rx="18" ry="15" transform="rotate(-10 22 22)"/></svg>', PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M9.500 7.500L17 12L9.500 16.500Z"/></svg>';

/* ---------- what's on the board ---------- */
let tab = 'orders', i = current(path.p), medalOn = null, act = {};
export const today = () => { const l = joints(path.p); return daily(new Date(), l.length ? l : ['tee']); };
export const streak = () => { const d = today().day; return book.day >= d - 1 ? book.streak || 0 : 0; };
const joint = o => o.job ? 'tube' : o.joint, wayOf = o => o.way || mc.way[o.id] || 'line';
export function ways(o) { if (o.way || o.job || o.id === 'first') return ['line']; const t = tools(path.p); return ['line', ...(t.has('weave') ? ['weave'] : []), ...(t.has('walk') && J[o.joint].walk ? ['walk'] : [])]; }
const WAY = { line: 'Stringer', weave: 'Weave', walk: 'Walk it' };

const photo = (o, mark = '') => `<button class="photo" type="button" id="see" aria-label="Watch this one get welded"><img alt="" src="${pics.get(o.key) || `parts/${o.joint}.jpg`}">${PLAY.replace('<svg', '<svg class="play"')}${mark}</button>`;
const fact = l => `<dl>${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const title = t => `<h1${t.length > 13 ? ' class="long"' : ''}>${t}</h1>`;

function orders() {
  const p = path.p, o = ORDERS[i], ok = passed(p, o.id), here = reach(p, i), j = joint(o), best = p.best[o.id] || 0, t = tools(p), rank = !o.way && !o.job && o.id !== 'first' ? book[j]?.rank || 0 : 0, w = ways(o), way = o.way || (w.includes(wayOf(o)) ? wayOf(o) : 'line'), buy = i >= FREE && !isFull(), run = here && !o.way && !o.job && o.id !== 'first' && t.has('medals') && (ok || p.open);
  const mark = (ok ? '<i class="stamp">Passed</i>' : '') + (rank ? medal(rank) : ''), opts = here && (ok || p.open) && w.length > 1;
  $('sheet').innerHTML = `<header><b>Stack Dimes</b><span>Work order ${i + 1}</span></header>${title(o.name)}<div class="pic">${photo({ key: o.id, joint: j }, mark)}${symbol(j)}</div>
    ${fact([['Material', o.stock], ['Heat', told(j, way) + ' A'], ok ? ['Best', best] : ['To pass', o.job ? 75 : PASS]])}
    ${buy ? `<p class="ink">Comes with the full shop. Tap the photo to watch it get welded.</p>` : !here ? `<p class="ink">Pass order ${i} first, then this one’s yours.</p>` : opts && ok ? '' : `<p class="ink">${o.note}</p>`}
    ${opts ? `<div class="opts">${w.map(k => `<button class="pb" type="button" data-way="${k}" aria-pressed="${k === way}">${WAY[k]}</button>`).join('')}</div>` : ''}
    <div class="ten"><p><span>${count(p)} of ${ORDERS.length}<em> passed</em></span>${run ? `<button class="lk" type="button" id="run">${rank === 3 ? 'Run it for gold again' : 'Go for a medal'}</button>` : p.open ? '' : '<button class="lk" type="button" id="tst">Already weld? Take the test</button>'}</p><div>${ORDERS.map((q, n) => { const d = passed(p, q.id), r = reach(p, n); return `<button type="button" data-i="${n}" class="${n === i ? 'on ' : ''}${d ? 'ok' : r ? '' : 'no'}" aria-label="Order ${n + 1}, ${esc(q.name)}${d ? ', passed' : r ? '' : ', locked'}"${n === i ? ' aria-current="true"' : ''}>${n + 1}${d ? ring : ''}</button>`; }).join('')}</div></div>`;
  $('sheet').querySelectorAll('[data-way]').forEach(b => b.onclick = () => { mc.way[o.id] = b.dataset.way; save(); draw(); });
  const spec = { kind: 'order', order: o, joint: j, way, job: o.job }; go(here ? ok ? 'Weld it again' : 'Weld it' : buy ? 'Open the full shop' : `Go to order ${current(p) + 1}`, here ? spec : null, buy ? () => sell() : () => { i = current(path.p); draw('flop'); }, here ? spec : { ...spec, locked: true });      // you can watch any order get welded, even one you can't weld yet
}
function rush() {
  const d = today(), j = medalOn || d.key, b = book[j] || {}, days = streak(), done = book.day === d.day, ask = [[1, '65+ and 3 even dabs in a row'], [2, '80+ and 6 in a row'], [3, '90+, 10 in a row, no dips, steady arc']];
  $('sheet').innerHTML = `<header><b>Stack Dimes</b><span>${medalOn ? 'Medal run' : 'Rush order, ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></header>${title(NAME[j])}<div class="pic">${photo({ key: ORDERS.find(o => o.joint === j && !o.way && o.id !== 'first').id, joint: j }, (medalOn ? '' : `<i class="stamp no">${done ? 'Done' : 'Rush'}</i>`) + (b.rank ? medal(b.rank) : ''))}${symbol(j)}</div>
    ${fact([['Heat', told(j) + ' A'], ['Best', b.score || '–'], medalOn ? ['In a row', b.chain || '–'] : ['Streak', days === 1 ? '1 day' : days + ' days']])}
    <p class="ink">${medalOn || !done ? 'Your hand’s going to drift, so keep fixing the arc gap. No red marks on this one.' : 'Got it done. New one tomorrow.'}</p>
    <div class="goal">${ask.map(([r, t]) => `<div>${medal(r)}<span><b>${medals[r]}</b> ${t}</span></div>`).join('')}</div>`;
  go(done && !medalOn ? 'Weld it again' : 'Weld it', { kind: 'trial', joint: j, way: 'line' });
}
function scrap() {
  const t = tools(path.p), can = k => k !== 'word' || t.has('word'); if (!can(mc.plan)) mc.plan = 'circle'; const best = records[mc.plan];
  $('sheet').innerHTML = `<header><b>Stack Dimes</b><span>Scrap plate</span></header>${title('Weld anything')}<p class="ink" style="margin-top:9px">${{ circle: 'One loop. Same speed all the way around.', square: 'Four straight runs, four corners.', heart: 'Two curves, a notch and a point.', star: 'Ten straights, ten sharp corners.', word: 'Up to 6 letters. Stop between strokes.', blank: 'A bare 5 x 3 plate. Go nuts.' }[mc.plan]}</p>
    <div class="plans">${Object.entries(PLAN).map(([k, n]) => `<button type="button" data-p="${k}" aria-pressed="${k === mc.plan}"><svg viewBox="0 0 44 26" aria-hidden="true">${SHAPES[k]}</svg>${n}</button>`).join('')}</div>${mc.plan === 'word' ? '<input id="word" type="text" maxlength="6" placeholder="TIG" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Word to weld, up to 6 letters">' : ''}
    <div class="foot">${fact([['Plate', '11 ga 304'], ['Heat', '110 A'], ['Best', best ?? '–']])}</div>`;
  $('sheet').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p; if (!can(k)) { $('sheet').querySelector('.ink').textContent = `Words open when you pass order ${ORDERS.indexOf(opener('word')) + 1}.`; return; } mc.plan = k; save(); draw(); if (k === 'word' && !mc.word) $('word').focus(); });
  const w = $('word'); if (w) { w.value = mc.word; w.oninput = () => { const v = w.value.toUpperCase().replace(/[^A-Z0-9&\- ]/g, '').slice(0, 6); if (v !== w.value) w.value = v; mc.word = v; save(); }; w.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') w.blur(); }; }
  go('Weld it', { kind: 'scrap', plan: mc.plan, joint: 'free', way: 'free' });
}
function tests() {
  const t = path.p.test, next = (t.tee || 0) < TEST ? 'tee' : 'vee', row = j => `<div>${(t[j] || 0) >= TEST ? '<i class="stamp" style="font-size:13px;padding:3px 3px 2px">ok</i>' : '<span></span>'}<span><b>${NAME[j]}</b> ${t[j] ? `your best is ${t[j]}` : 'not run yet'}</span></div>`;
  $('sheet').innerHTML = `<header><b>Stack Dimes</b><span>Weld test</span></header>${title('Weld test')}<p class="ink">Two coupons: a T joint, then a V-groove. No red marks and nobody talking in your ear.</p>
    <div class="goal" style="margin-top:14px">${row('tee')}${row('vee')}</div>${fact([['To pass', `${TEST} on both`], ['Tries', 'No limit']])}<p class="ink">${isFull() ? 'Pass it and every order opens.' : `Pass it and you skip ahead. Orders ${FREE + 1} to ${ORDERS.length} still come with the full shop.`}</p><div class="ten"><p><span></span><button class="lk" type="button" id="bk">Back to the orders</button></p></div>`;
  $('sheet').querySelector('dl').style.marginTop = '14px'; $('bk').onclick = () => show('orders'); go(next === 'tee' ? 'Weld the T joint' : 'Weld the V-groove', { kind: 'test', joint: next, way: 'line' });
}
function go(label, spec, other, see = spec) { act = { spec, other, see }; $('go').dataset.t = label; label === 'wait' || ($('go').textContent = $('go').dataset.hold || label); }
export const pressed = () => act;
export function draw(how) {
  const t = tools(path.p), s = $('sheet'); $('tabs').hidden = !(t.has('medals') || t.has('scrap')) || tab === 'test';
  $('tabs').querySelector('[data-t=rush]').hidden = !t.has('medals') || !joints(path.p).length; $('tabs').querySelector('[data-t=scrap]').hidden = !t.has('scrap');
  $('tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); $('tabs').querySelector('[data-t=rush]').textContent = book.day === today().day ? 'Rush order' : 'Rush order ●';
  ({ orders, rush, scrap, test: tests })[tab](); const see = $('see'); if (see) see.onclick = () => watch(); const run = $('run'); if (run) run.onclick = () => { medalOn = joint(ORDERS[i]); show('rush', true); }; const tst = $('tst'); if (tst) tst.onclick = () => show('test');
  s.querySelectorAll('[data-i]').forEach(b => b.onclick = () => turn(+b.dataset.i)); s.classList.remove('flip', 'flop'); if (how) { snd.page(); void s.offsetWidth; s.classList.add(how); }
}
let watch = () => { }, sell = () => { }; export const onWatch = f => { watch = f; }; export const onSell = f => { sell = f; };
export const show = (t, run) => { tab = t; if (!run) medalOn = null; draw('flip'); };
export const turn = n => { if (n === i || n < 0 || n >= ORDERS.length) return; const how = n > i ? 'flip' : 'flop'; i = n; draw(how); };
export const toCurrent = () => { tab = 'orders'; medalOn = null; i = current(path.p); };
export const goTo = id => { tab = 'orders'; medalOn = null; i = at(id); };
export const where = () => tab;
$('tabs').querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.t !== tab || medalOn) show(b.dataset.t); }; });
{ let a = null; const s = $('sheet'); s.addEventListener('pointerdown', e => { a = [e.clientX, e.clientY]; }); s.addEventListener('pointerup', e => { if (!a || tab !== 'orders') return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a = null; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.6) { swiped = performance.now(); turn(i + (dx < 0 ? 1 : -1)); } }); s.addEventListener('pointercancel', () => { a = null; }); s.addEventListener('click', e => { if (performance.now() - swiped < 350) { e.preventDefault(); e.stopPropagation(); } }, true); }
let swiped = -1e9;

/* ---------- the inspection slip ---------- */
export function slip(r) {
  $('dScore').textContent = r.score; $('dName').textContent = r.name; $('dBest').textContent = r.best; $('dStamp').textContent = r.stamp[0]; $('dStamp').className = 'stamp ' + r.stamp[1]; $('dNote').textContent = r.note; $('dNote').className = 'ink' + (r.good ? '' : ' red');
  $('dOpen').hidden = !r.open; $('dOpen').textContent = r.open || ''; $('dNext').textContent = r.next; $('dAgain').textContent = r.again || 'Weld it again'; $('dAgain').hidden = r.again === ''; $('dRule').style.display = r.dabs ? '' : 'none';
  $('slip').hidden = false; $('slip').classList.remove('in'); void $('slip').offsetWidth; $('slip').classList.add('in'); if (r.dabs) ruler(r.dabs, r.end);
}
// Every dab you laid, to scale, stop end on the left like it sits on the bench. Red ones landed too close or too far from the last one
function ruler(d, end) {
  const s = $('dRule'), w = s.clientWidth || 340, X = x => (4 + (w - 8) * (1 - (x - X0) / (X1 - X0 + .1))).toFixed(1); let h = `<path d="M4 29H${w - 4}" stroke="#9a9c9f" stroke-width="1.500"/>`;
  for (let n = 0; n <= 20; n++) { const x = X(X0 + n / 8); h += `<path d="M${x} 29v${n % 8 ? n % 4 ? -4 : -6 : -9}" stroke="#9a9c9f" stroke-width="1.500"/>`; }
  d.forEach((x, n) => { const g = n ? x - d[n - 1] : .085, bad = g < .052 || g > .128; h += `<ellipse cx="${X(x)}" cy="11" rx="8.500" ry="10" fill="${bad ? '#f0b8ab' : '#fbfaf5'}" stroke="${bad ? '#b4281b' : '#23262b'}" stroke-width="1.800"/>`; }); s.setAttribute('viewBox', `0 0 ${w} 32`); s.innerHTML = h;
}

/* ---------- my welds ---------- */
const box = $('book'), body = $('entries'); $('bookX').onclick = () => box.close(); box.addEventListener('click', e => { if (e.target === box) box.close(); });
export const openBook = (t, n) => { $('bookT').textContent = t; $('bookN').textContent = n; body.replaceChildren(); box.showModal(); box.scrollTop = 0; };
export function wall() {
  const p = path.p, l = ORDERS.filter(o => p.best[o.id] || pics.get(o.id)).map(o => ({ key: o.id, name: o.name, n: p.best[o.id], rank: !o.way && !o.job && o.id !== 'first' ? book[o.joint]?.rank : 0 })); for (const [k, n] of Object.entries(PLAN)) if (records[k] != null || pics.get(k)) l.push({ key: k, name: n, n: records[k] });
  openBook('My welds', l.length ? 'Your best one of each. Beat it and the picture changes.' : 'Nothing on the wall yet. Pass an order and its picture goes up here.'); body.className = 'wall';
  body.innerHTML = l.map(o => { const u = pics.get(o.key); return `<figure>${u ? `<img alt="Your best ${esc(o.name)}" src="${u}">` : '<div class="none">Weld it for<br>a picture</div>'}${o.rank ? medal(o.rank) : ''}<figcaption><span>${esc(o.name)}</span><b>${o.n ?? ''}</b></figcaption></figure>`; }).join('');
}
// Help, privacy and licenses. It's the same page the App Store links to, read in here so the game doesn't have to close
export async function about() {
  openBook('Help', 'Privacy and licenses are further down.'); body.className = 'about';
  try { const r = await fetch('about.html?v=10'), d = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main'); body.replaceChildren(...d.children); } catch { $('bookN').textContent = 'It didn’t load. Check your signal and try again, or email fwcreates@icloud.com.'; }
}
const pct = v => Math.round(100 * Math.min(1, Math.max(0, v))) + '%';
export function report(r, name, beat) {
  openBook('Inspection report', name); body.className = ''; const rows = [], row = (n, v, k) => rows.push(`<div class="r"><span>${n}</span>${k == null ? '<span></span>' : `<span class="bar${k < .75 ? ' low' : ''}"><i style="width:${pct(k)}"></i></span>`}<b>${v}</b></div>`);
  if (beat) { row('Even dabs in a row', beat.longest); row('Arc held steady', beat.hold + '%', beat.hold / 100); }
  if (r.free) { row('Welded', r.inches.toFixed(1) + '"'); if (r.cov != null && G.segs.length) { row('Line covered', pct(r.cov), r.cov); row('Off the line', pct(r.off)); } row('Burn-throughs', r.holes); row('Crater cracks', r.cracks); }
  else { row('Finished', pct(r.part), r.part); row(r.tube ? 'Full pen' : 'Root fused', pct(r.root), r.root); if (r.tube) row('Tied in', r.tied ? 'Yes' : 'No'); for (const [n, k] of [['Size', r.sSize], ['Shape', r.sProf], ['Crater', r.crater]]) row(n, pct(k), k); }
  if (!r.free || r.dabs) row(r.bare && !r.starved ? 'Even speed' : 'Even dabs', pct(r.sDimes), r.sDimes); row('Color', pct(r.sColor), r.sColor); row('Tungsten dips', r.dips); body.innerHTML = rows.join('');
}
export const unlocked = l => l.length ? `New: ${l.map(k => TOOLS[k]).join(' and ')}.` : '';
