// What the shop foreman says. live() is the line on the weld screen, fault() is the one thing to fix on the finished weld.
// Words only, worked out from the weld model's own numbers, so tests/next.mjs can check them.

const f32 = v => { let a = Math.max(1, Math.round(v * 32)), b = 32; while (a % 2 === 0 && b > 1) { a /= 2; b /= 2; } const w = Math.floor(a / b), r = a % b; return b === 1 ? String(a) : w ? `${w}-${r}/${b}` : `${a}/${b}`; };
export const inch = v => (Math.abs(v - 1) < .02 ? '1 inch' : f32(v) + ' inch');
export const FAST = { butt: 6, vee: 7, tee: 6, lap: 5, corner: 4.7, edge: 5 };      // in/min where the bead starts coming up short at the printed heat, measured on the weld model
export const GOOD = { butt: 5, vee: 5, tee: 5, lap: 4.5, corner: 4, edge: 4 };       // and the speed to tell them

/* ---------- while the arc is on ---------- */
// c: { ask, amps, lesson, near, PW, blow, marks, heat, fed }. Returns [text, is it a warning]
export function live(m, c) {
  const { PW, blow, near } = c, J = m.joint, going = m.dabs.length > 0 || m.noRod && m.path > .2, mph = m.vt * 60;
  if (!m.everOn) return [c.lesson.torch ? 'Watch the puddle form' : c.cold ? `Slide the heat up to ${m.ask}, then tap Strike` : 'Tap Strike'];
  if (!m.on) return ['Hold still. Gas is covering the crater'];
  if (c.lesson.torch && !m.dabs.length && PW >= .15) return ['Puddle’s ready. Tap Filler'];      // he has the torch, so it isn't on you to move
  if (PW > blow * .88 * m.soft) return ['About to blow through. Move!', 1];
  if (m.gap < .032) return ['Too tight. You’re about to dip it', 1];
  if (near < .03) return [c.lesson.stop ? 'That’s the line. Hold still' : 'At the line. Tap Stop and hold still'];
  if (m.gap > .175) return ['Long arc. Pull the stick down', 1];
  if (PW > blow * .76) return [c.lesson.heat ? 'Puddle’s wide. Get moving' : 'Puddle’s wide. Move, or less heat', 1];
  if (PW < .085) return going ? [c.lesson.heat ? 'Puddle’s dying. Slow down' : 'Puddle’s dying. Slow down or more heat', 1] : m.t > 6 && !c.lesson.heat && c.amps < m.ask * .8 ? [`Not enough heat. Slide it up to ${m.ask}`, 1] : ['Hold still. Let the puddle form'];
  if (m.noRod) { if (mph > 8) return ['Too fast. Slow down', 1]; return [near < .22 ? 'Here comes the line' : m.path < .1 && m.vt < .004 ? 'Puddle’s ready. Push the stick left' : '']; }
  if (!m.dabs.length) return [c.lesson.torch ? 'Puddle’s ready. Tap Filler' : 'Tap Filler, then push the stick left'];
  if (c.lesson.torch) { if (c.wait) return ['Waiting on you. Tap Filler', 1]; return [near < .22 ? 'Almost there' : m.dabs.length < 4 ? 'Tap each time a red mark reaches the puddle' : c.chain >= 5 ? 'That’s it. Keep that beat' : '']; }
  if (c.quick > .45) return ['Too fast. Slow down', 1];
  if (near < .22) return ['Here comes the line'];
  if (m.t - m.lastDab > 2.1) return [c.marks ? 'You’re missing marks. Tap Filler' : 'Needs filler. Tap it in', 1];
  if (m.vt < .004 && m.t - c.moved > 1.8) return ['Keep it moving', 1];
  return [m.dabs.length < 4 && c.marks ? 'Tap Filler on every red mark' : ''];
}
export function liveWeave(m, c) {
  const { PW, near, blow } = c, going = m.dabs.length || m.noRod && m.path > .2;
  if (!m.everOn) return ['Tap Strike']; if (!m.on) return ['Hold still. Gas is covering the crater'];
  if (c.close) return ['About to blow through. Move!', 1]; if (near < .03) return ['At the line. Tap Stop and hold still'];
  if (PW < .12) return going ? ['Puddle’s dying. Slow down or more heat', 1] : ['Hold still. Let the puddle form'];
  if (!m.dabs.length && !m.noRod) return ['Puddle’s ready. Hold Filler down']; if (m.noRod && m.path < .05) return ['Puddle’s ready. Start rocking'];
  if (!m.noRod && m.t - c.fed > 1.2) return ['Don’t let go of Filler. Hold it the whole way', 1]; if (!m.noRod && m.bead.rv.length < 3) return ['Keep holding. Rock the stick up and down'];
  if (m.t - c.swung > 1.6) return ['Rock the stick up and down. That moves it ahead'];
  if (c.pace > 4.5) return ['Too fast. Slow your rocks down', 1]; if (m.path > .25 && c.pace < 1.7) return ['Rock it a little quicker', 1]; return [near < .22 ? 'Here comes the line' : ''];
}
export function liveTube(m, c) {
  const { PW, left } = c, J = m.J, going = m.dabs.length || m.noRod && m.path > .2;
  if (!m.everOn) return ['Tap Strike']; if (!m.on) return [m.done ? '' : m.x > m.X1 - .2 ? 'Hold still. Gas is covering the crater' : m.offT > .7 ? 'You’re not around yet. Strike again and keep going' : ''];
  if (m.done) return ['']; if (PW > J.max * .9) return ['About to blow through. Move!', 1]; if (m.gap < .032) return ['Too tight. You’re about to dip it', 1];
  if (m.x > m.X1 - .03) return ['Tied in. Tap Stop and hold still']; if (m.gap > .175) return ['Long arc. Pull the stick down', 1]; if (PW > J.max * .80) return ['Puddle’s wide. Move, or less heat', 1];
  if (PW < .085) return going ? ['Puddle’s dying. Slow down or more heat', 1] : ['Hold still. Let the puddle form'];
  if (left < .02) return ['That’s your start. Run over it a little']; if (left < .45) return ['Here comes your start. Weld right over it'];
  if (!m.noRod && !m.dabs.length) return ['Tap Filler, then push the stick left']; if (m.noRod && m.path < .1 && m.vt < .004) return ['Puddle’s ready. Push the stick left'];
  if (!m.noRod && m.t - m.lastDab > 2.1) return ['Needs filler. Tap it in', 1]; if (c.quick > .45) return ['Too fast. Slow down', 1]; if (m.vt < .004 && m.t - c.moved > 2) return ['Keep it moving', 1];
  const tk = m.tacks.find(x => x > m.x) - m.x; return [tk > 0 && tk < .22 ? 'Tack coming up. Weld right over it' : ''];
}
export function liveFree(m, c) {
  if (m.area > .10 && m.on) return ['About to blow through. Move!', 1];
  if (!m.on) { if (c.live) return ['']; if (!m.everOn) return [c.lines ? 'You’re on stroke 1. Tap Strike' : 'Pick a spot, then tap Strike']; return [m.offT < .8 ? '' : c.lines ? (c.onLine ? 'On the line. Tap Strike' : 'Move to the next stroke, or tap Done') : 'Move anywhere and strike, or tap Done']; }
  if (c.PW < .12) return [m.t - c.moved < .5 && m.path > .2 ? 'Puddle’s small. Slow down or more heat' : 'Let the puddle form']; if (c.PW > .29) return ['Puddle’s wide. Move, or less heat', 1];
  return !m.noRod && m.t - m.lastDab > 2.4 && m.rod < .5 ? ['Needs filler. Tap it in'] : [''];
}

/* ---------- on the finished weld ---------- */
// The one thing that cost the most, which way it was off, and what to do about it.
// r = the grade. c: { ask, amps (average), ipm (average), gas, bigger (is there a bigger cup in the box), joint, way, dabs, len, x0, slow (in/min just before a hole) }
export function fault(r, c) {
  const J = c.joint, wv = c.way !== 'line', hot = c.amps > c.ask * 1.1, cold = c.amps < c.ask * .9, good = wv ? 3 : GOOD[J] || 5, quick = c.ipm > (wv ? 4.1 : FAST[J] || 6), slow = c.ipm > 0 && c.ipm < (wv ? 1.8 : good * .75), go = c.ipm ? Math.round(c.ipm * 2) / 2 : 0;
  const more = quick ? `You ran ${go} in/min. ${wv ? `Slow your rocks down to about ${good}` : `Slow to about ${good}`}.` : cold ? `Turn the heat up to about ${c.ask}.` : 'Slow down a little, or add a few amps.', pick = `You ran ${go} in/min. ${wv ? `Rock quicker and get it up to ${good}` : `Pick it up to about ${good}`}.`;
  const less = hot ? `Drop the heat to about ${c.ask}.` : slow ? pick : 'Move a little quicker, or drop a few amps.', piled = slow && (wv || r.mg < .07) ? `It piled up. ${pick}` : wv ? 'Rod went in lumpy. Hold Filler down and let it ride.' : '';
  if (r.hole) return { key: 'hole', text: c.slow < 1.5 ? 'You sat still too long and it fell through. Keep it moving.' : hot ? `Too hot. Drop to about ${c.ask}.` : 'Too much heat in one spot. Move quicker when the puddle gets wide.' };
  if (r.starved) return { key: 'rod', text: wv ? 'No filler in it. Hold Filler down the whole way.' : 'No filler in it. Tap Filler every 3/32 or so.' };
  if (r.part < .94) return { key: 'short', text: `You quit ${inch(Math.max(.1, (1 - r.part) * (c.len || 2.5)))} short of the line. Run it all the way out.` };
  const l = [];
  if (r.dips) l.push([r.sTung - .12 * r.dips, 'dip', `You dipped the tungsten${r.dips > 1 ? ` ${r.dips} times` : ''}. ${c.held ? 'Give it a little more gap.' : 'Ease the stick up a hair.'}`]);
  if (wv) l.push([r.sDimes, 'beat', r.n < 8 ? 'Not much weave in that one. Keep rocking the whole way.' : 'Weave’s uneven. Same size swing, same beat.']);
  else if (r.bare) l.push([r.sDimes, 'beat', r.ipm > 7.5 ? 'Too fast. Slow down and let it wet out.' : 'Your speed jumped around. Hold one steady speed.']);
  else l.push([r.sDimes, 'beat', dabs(r, c)]);
  if (wv && !r.bare && c.fed < .85) l.push([Math.min(r.sDimes, r.sSize, r.sProf) - .01, 'rod', 'You let up on Filler. Hold it down the whole way.']);
  const [s0, s1] = c.size || [0, 9];
  l.push([r.sSize, 'size', wv ? 'Width wandered. Same swing each side.' : r.size < s0 ? `Bead came up small. ${more}` : r.size > s1 ? `Bead ran fat. ${less}` : 'Width wandered. Hold one steady speed.']);
  l.push([r.sProf, 'shape', r.over ? piled || 'Too much rod. Quicker taps.' : r.high || c.prof && r.prof > c.prof[1] ? piled || 'It humped up in the middle. Less rod, or a little more heat.' : c.prof && r.prof < c.prof[0] ? wv ? 'It ran hollow. Hold Filler down the whole way.' : 'It ran hollow. Feed it more rod.' : 'It undercut at the edge. A little less heat, a little more rod.']);
  l.push([r.sRoot, 'root', `${r.passNo > 1 ? 'Didn’t tie in to the last pass.' : c.fillet ? 'Didn’t get all the way into the corner.' : 'Didn’t fuse the root.'} ${more}`]);
  l.push([r.sColor, 'color', !slow && !hot && c.bigger && c.gas < .5 && r.sColor > .55 ? 'It grayed out. A bigger cup covers more.' : `Cooked it. ${less}`]);
  l.push([r.crater * .9 + .1, 'crater', 'Crater cracked. Tap Stop and hold still while it tapers.']);
  const w = l.sort((a, b) => a[0] - b[0])[0]; return w[0] < .93 ? { key: w[1], text: w[2] } : null;
}
function dabs(r, c) {
  const d = c.dabs || [], n = r.n; if (n < 6) return `Only ${n} dab${n === 1 ? '' : 's'} in the whole weld. Tap about once a second.`;
  if (r.mg > .125) return `Dabs were ${f32(r.mg)} apart. Tap sooner, about every 3/32.`; if (r.mg < .055) return `Dabs were too close, about ${f32(r.mg)}. Let it move 3/32 between taps.`;
  const g = []; for (let i = 1; i < d.length; i++) g.push(d[i] - d[i - 1]); const h = g.length >> 1, mean = a => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length), a = mean(g.slice(0, h)), b = mean(g.slice(h));
  if (b > a * 1.35) return 'Dabs opened up in the second half. Keep the same beat to the end.'; if (a > b * 1.35) return 'Dabs crowded up toward the end. Keep the same beat all the way.';
  return 'Dabs were uneven. Pick a beat and hold it.';
}
export const praise = n => n >= 97 ? 'Nothing to fix. That one goes on the wall.' : n >= 90 ? 'Real nice. Do that every time.' : 'Good bead. Just keep it steady.';
const pc = v => Math.min(99, Math.round(v * 100)) + '%';
export function faultTube(r, c) {                               // the exhaust tube, all the way around
  if (r.hole) return { key: 'hole', text: 'Blew a hole in it. Tube this thin won’t take much, so keep it moving.' }; if (r.starved) return { key: 'rod', text: 'No filler in it. Tap Filler every 3/32 or so.' };
  if (r.part <= .985) return { key: 'short', text: `You made it ${pc(Math.min(r.part, c.around))} of the way around. Keep going until it ties in.` }; if (!r.tied) return { key: 'tie', text: 'It didn’t tie in. Run about 3/16 past where you started.' };
  if (r.cracks) return { key: 'crater', text: 'Crater crack. It’d leak right there. Tap Stop and hold still while it tapers.' };
  const l = [[r.sRoot, 'root', `Only got full pen on ${pc(r.root)} of it. A little more heat, or slow down.`], [r.sDimes, 'beat', r.bare ? 'Your speed jumped around. Hold one steady speed.' : r.n < 12 ? 'Not enough filler. Tap about once a second.' : r.mg > .135 ? `Dabs were ${f32(r.mg)} apart. Tap sooner, about every 3/32.` : 'Dabs were uneven. Pick a beat and hold it.'],
    [r.sSize, 'size', r.mw > .235 ? 'It ran wide. A little less heat, or keep it moving.' : r.mw < .15 ? 'It ran skinny. A little more heat, or slow down.' : 'Width wandered. Hold the same speed all the way around.'], [r.sProf, 'shape', r.prof > .05 ? 'Too much rod for tube this thin. Quicker taps.' : 'It ran hollow. Feed it a little more.'],
    [r.sColor, 'color', c.bigger && c.gas < .5 ? 'It grayed out. A bigger cup covers more.' : 'Cooked it. Move quicker, or a little less heat.'], [r.sTung, 'dip', 'You dipped the tungsten. Give it a little more gap.'], [r.crater, 'crater', 'Crater didn’t fill. Hold still while it tapers.']].sort((a, b) => a[0] - b[0])[0];
  return l[0] < .93 ? { key: l[1], text: l[2] } : null;
}
export function noteFree(r, has, bare) {                        // the scrap plate. Returns [what to say, is it good news]
  if (r.holes) return [`Blew through ${r.holes > 1 ? r.holes + ' times' : 'once'}. Corners soak up heat, so ease it down or keep moving.`]; if (r.inches < .3) return ['Barely got started on that one.'];
  if (!has) return r.cracks ? ['A crater or two cracked. Let it taper before you move.'] : ['Looks good from here.', 1]; if (r.cov < .9) return [`You got ${pc(r.cov)} of the line. Start each stroke right on it and run it to the end.`];
  if (r.off > .10) return ['Wandered off the line some. Slow down in the corners.']; if (!bare && r.sDimes < .75) return ['Right on the line. Now even out the dabs.']; if (r.sColor < .8) return ['Right on the line. It ran hot, so let it cool between strokes.'];
  if (r.dips) return ['Right on the line. Watch the tungsten.']; return ['Right on the line. Real nice.', 1];
}
