// Room for Trouble: who you meet at the newer places outside, all out of boxes: three ducks with scorecards, and Kevin.
// Also numbers made of little bars, for the cards, the scoreboard and the clock at Track 2.
import * as THREE from 'three';
import { grp, bit, mir } from './parts.js';
import { due } from './express.js';
import { CARD, NEXT, HOLD } from './places.js';
import { DUCKS, CLOCK } from './world.js';

const DK = 0x2b2320, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- numbers ----------
const BARS = { a: [0, 1, 1, 0], b: [-1, .5, 0, 1], c: [1, .5, 0, 1], d: [0, 0, 1, 0], e: [-1, -.5, 0, 1], f: [1, -.5, 0, 1], g: [0, -1, 1, 0] }, ON = ['abcefg', 'cf', 'acdeg', 'acdfg', 'bcdf', 'abdfg', 'abdefg', 'acf', 'abcdefg', 'abcdfg'];
// room for so many digits in a row, in the middle of to. h: how tall
export function numbers(to, many, h, color, { t = h * .13, gap = h * .22, deep = .03 } = {}) {
  const w = h * .5, slots = Array.from({ length: many }, () => { const q = grp(to), bars = Object.fromEntries(Object.entries(BARS).map(([k, [x, y, flat, tall]]) => [k, bit(q, [[x * w / 2, y * h / 2, 0, flat ? w - t * .5 : t, tall ? h / 2 - t * .5 : t, deep, color]])])), dots = bit(q, [[0, h * .2, 0, t, t, deep, color], [0, -h * .2, 0, t, t, deep, color]]); return { q, bars, dots }; }); let was = null;
  return { set(text) { text = String(text); if (text === was) return; was = text; const wide = [...text].map(c => c === ':' ? t : w), all = wide.reduce((a, b) => a + b, 0) + gap * (text.length - 1); let x = -all / 2; slots.forEach((s, i) => { const c = text[i]; s.q.visible = !!c && c !== ' '; if (c === undefined) return; s.q.position.x = x + wide[i] / 2; x += wide[i] + gap; s.dots.visible = c === ':'; const on = ON[c] || ''; for (const k in s.bars) s.bars[k].visible = on.includes(k); }); } };
}

// ---------- the judges ----------
function duck(to, [x, y, z, h], i) {
  const Y = 0xf6c832, Y2 = 0xe0ab20, O = 0xee7a22, g = grp(to, x, y, z), b = grp(g); b.scale.setScalar(h);
  bit(b, [[0, .24, -.02, .6, .36, .82, Y], [0, .44, -.06, .5, .1, .66, Y], [0, .08, 0, .5, .1, .66, Y2], [0, .5, -.42, .26, .2, .2, Y], [0, .6, -.5, .16, .12, .12, Y], [0, .3, .36, .46, .3, .16, Y], ...mir([[.31, .3, -.08, .06, .24, .46, Y2], [.32, .36, -.3, .05, .14, .16, Y2]])]);
  const head = grp(b, 0, .56, .16); bit(head, [[0, .16, 0, .4, .36, .4, Y], [0, .36, -.02, .28, .06, .28, Y], [0, .39, -.08, .06, .08, .1, Y2], ...mir([[.115, .22, .2, .085, .12, .03, DK], [.135, .25, .216, .03, .035, .012, 0xffffff]])]); const beak = [bit(head, [[0, .11, .28, .24, .055, .2, O]]), bit(head, [[0, .065, .26, .2, .04, .15, 0xd8641a]])];
  if (i === 0) bit(b, [[0, .47, .45, .1, .1, .06, 0xb0342a], ...mir([[.11, .47, .44, .13, .15, .05, 0xc8402c]])]); // a bow tie
  if (i === 1) bit(head, [[0, .23, .225, .42, .13, .03, 0x16171a], [0, .29, .2, .44, .03, .05, 0x16171a], ...mir([[.21, .27, .08, .02, .03, .26, 0x16171a]])]); // she's too famous for this
  if (i === 2) { for (const k of [-1, 1]) { const q = bit(head, [[0, 0, 0, .15, .045, .04, DK]], k * .115, .315, .21); q.rotation.z = k * .42; } bit(g, [[0, -.14, 0, .8, .26, .9, 0x8a3326], [0, -.4, 0, .9, .26, 1, 0x2c4f7c], [.02, -.14, .455, .7, .16, .01, 0xf0e4c8], [.02, -.4, .505, .8, .16, .01, 0xf0e4c8]]); } // (on two phone books)
  const card = grp(to, x, y, z + .1), n = grp(card, 0, .62, .06); bit(card, [[0, -.5, -.02, .08, 1.3, .08, 0xc9a46a], [0, .62, 0, 1.5, 1.16, .06, 0xf6f0e0], [0, .62, -.04, 1.58, 1.24, .03, 0x9c2a22]]); const num = numbers(n, 2, .84, DK, { deep: .02 }); card.visible = false;
  return { g, b, head, beak, card, num, up: 0, v: 0, squash: 0, h, top: y + h * .92 };
}
// The smallest judge puts a little too much effort into raising his score.
// Use the dive clock so a dropped frame or a second dive cannot strand the card.
function looseCard(all, age) {
  if (age <= 0 || age >= 1.26) return;
  const small = all[2], flight = clamp((age - .1) / .86, 0, 1);
  const lift = 4 * flight * (1 - flight);
  const recoil = Math.sin(PI * clamp((age - .96) / .3, 0, 1));
  small.card.position.y += 2.15 * lift - .32 * recoil;
  small.card.rotation.z = .24 * Math.sin(2 * PI * flight) - .09 * recoil;
  small.b.scale.y *= 1 - .39 * recoil;
  // Two heads turn to watch him. He stares straight up until it comes down.
  for (let i = 0; i < 3; i++) {
    const head = all[i].head, k = clamp(lift * 2 - (2 - i) * .25, 0, 1);
    head.rotation.x += ((i === 2 ? -1.1 : -.5) - head.rotation.x) * k;
    if (i < 2) head.rotation.y += (1.3 - head.rotation.y) * k;
  }
}

export function makeJudges(g) {
  const all = DUCKS.map((d, i) => duck(g, d, i)); let was = null; return (dt, s, t, talking) => {
    const e = s.p.e, near = Math.abs(e[0] - 49) + Math.abs(e[2] - 70) < 120, d = s.out.dive, hit = s.out.poked; if (hit && hit !== was) all[hit.i].squash = 1; was = hit; all.forEach((q, i) => {
      q.g.visible = near; if (!near) { q.card.visible = false; return; } const show = d && d.t > CARD + i * NEXT && d.t < HOLD - .5 ? 1 : 0; if (show && !q.show) { q.squash = 1; q.num.set(d.marks[i]); } q.show = show; q.v += ((show - q.up) * 190 - q.v * 15) * dt; q.up += q.v * dt; q.card.visible = q.up > .02; q.card.position.y = q.top - 1.3 + q.up * 1.3; q.squash = Math.max(0, q.squash - dt * 3.4);
      const at = [e[0] - q.g.position.x, e[1] - q.top, e[2] - q.g.position.z], far = Math.hypot(at[0], at[2]), yaw = clamp(Math.atan2(at[0], at[2]), -1.1, 1.1), pitch = clamp(-Math.atan2(at[1], far), -.9, .5), k = Math.min(1, dt * 5); q.head.rotation.y += (yaw - q.head.rotation.y) * k; q.head.rotation.x += (pitch - q.head.rotation.x) * k;
      const z = Math.sin(q.squash * PI) * .3, w = Math.sin(t * 1.7 + i * 2) * .012; q.b.scale.set(q.h * (1 + z * .4), q.h * (1 - z + w), q.h * (1 + z * .4)); q.beak[1].position.y = i === 2 && talking > 0 ? -Math.abs(Math.sin(t * 20)) * .05 : 0;
    });
    if (near) {
      all[2].card.rotation.z = 0;
      if (d) looseCard(all, d.t - CARD - 2 * NEXT);
    }
  };
}

// ---------- Kevin from Escalators. Drawn facing +z, like everybody else ----------
export function kevinModel(time, talking) {
  const g = new THREE.Group(), b = grp(g, 0, -.28, 0), S = 0xc79f78, S2 = 0xa87f5c, H = 0xffc93a; b.rotation.y = PI;
  bit(b, [[0, .045, .02, .3, .09, .76, S], [0, .03, -.36, .2, .06, .12, S], [0, .02, .02, .34, .03, .7, S2]]); const shell = grp(b, 0, .3, -.12); bit(shell, [[0, 0, 0, .4, .46, .48, 0x8a5a3a], [0, .02, 0, .43, .36, .54, 0x7a4c30], ...mir([[.222, .01, 0, .012, .32, .34, 0xb98a5c], [.23, .01, 0, .012, .2, .2, 0x6d4328], [.238, .01, .01, .012, .09, .09, 0xb98a5c]]), [0, -.04, 0, .45, .09, .56, 0xe8641c], [0, -.04, 0, .455, .03, .565, 0xf4f0dc]]); // in a safety vest, more or less
  bit(shell, [[0, .29, -.02, .26, .13, .16, 0xb0342a], [0, .37, -.02, .14, .03, .03, 0x2a2d30], [.18, .26, -.02, .05, .05, .3, 0x9aa0a4]]); // his toolbox, and a wrench
  const neck = grp(b, 0, .1, .3), head = grp(neck, 0, .2, .06); bit(neck, [[0, .06, 0, .2, .24, .16, S]]); bit(head, [[0, .02, 0, .26, .18, .22, S], [0, -.05, .1, .2, .05, .04, S2]]); bit(head, [[0, .15, -.05, .26, .1, .22, H], [0, .105, -.03, .34, .025, .32, H], [0, .205, -.05, .07, .02, .2, 0xe0a820]]); const mouth = bit(head, [[0, -.035, .115, .1, .02, .012, 0x5a3a2a]]);
  const eyes = [-1, 1].map(k => { const q = grp(head, k * .085, .09, .1); bit(q, [[0, .07, 0, .04, .16, .04, S], [0, .17, 0, .1, .1, .09, 0xfffaf0], [0, .165, .046, .04, .055, .012, DK]]); return { q, lid: bit(q, [[0, .205, .006, .11, .045, .1, S2]]) }; });
  return { g, b, self(s, body) {
    const t = time.value, o = s.out, busy = o?.kevin === 'fix', held = body.held, slow = Math.sin(t * .8); b.position.y = -.28 + (busy ? Math.abs(Math.sin(t * 16)) * .05 : 0); head.rotation.z = busy ? Math.sin(t * 21) * .2 : slow * .06; head.rotation.x = busy ? .5 : held ? -.35 : 0; neck.scale.y = held ? 1.25 : 1 + slow * .03; shell.rotation.z = busy ? Math.sin(t * 24) * .08 : 0;
    eyes.forEach(({ q, lid }, i) => { q.rotation.z = Math.sin(t * .9 + i * 1.6) * .16 + (i ? -.1 : .1); q.rotation.x = Math.sin(t * .7 + i) * .12; const shut = t % 5.2 < .5; lid.position.y = shut ? -.045 : held || busy ? .03 : 0; lid.scale.y = shut ? 2.2 : 1; }); mouth.scale.y = talking() > 0 ? 1 + Math.abs(Math.sin(t * 15)) * 3.4 : 1; b.scale.z = 1 + (held || busy ? 0 : Math.sin(t * 1.4) * .035); // (that's him going as fast as he can)
  } };
}

// ---------- the clock at Track 2, and the scoreboard ----------
export function makeBoards(lights) {
  const c = grp(lights, CLOCK[0] - .3, CLOCK[1] - .04, CLOCK[2]), clock = numbers(c, 4, .62, 0xffa62e); c.rotation.y = -PI / 2; const y = grp(lights, -90.5 + 1, 10.44, 38.8 - .27), score = numbers(y, 3, .84, 0xffb03a); y.rotation.y = PI;
  return s => { const e = s.p.e; c.visible = Math.abs(e[0] - CLOCK[0]) + Math.abs(e[2] - CLOCK[2]) < 110; y.visible = Math.abs(e[0] + 90) + Math.abs(e[2] - 39) < 110; if (c.visible) { const n = Math.max(0, Math.ceil(due([10, 19, 112], s.time))); clock.set(`0:${String(Math.min(59, n)).padStart(2, '0')}`); } if (y.visible) score.set(Math.min(999, s.out.score)); };
}
