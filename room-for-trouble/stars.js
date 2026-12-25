// Three stars for every stop: one for getting out, one for doing it quickly, one for not wasting paint.
//
// Stars never get stored. What's stored is your best time and the fewest doors you ever needed, and this works out the rest.
// So a goal in here can change later, and everybody's stars follow.

// [seconds, doors]. Somebody who knows the way has about twice as long as the test player takes. The doors are what it takes when no paint goes to waste
export const GOALS = {
  'Mind the gap': [15, 2], 'Look up': [15, 2], 'Fall fast': [15, 2], 'Heavy lifting': [25, 2], 'Boing': [40, 2],
  'Gertie': [45, 3], 'Duchess': [30, 2], 'Flop': [20, 2], 'Tiny': [20, 3], 'Everyone at once': [60, 3],
  'Hot floor': [15, 3], 'Fall forever': [25, 3], 'Keep going': [20, 2], 'Flop Airlines': [20, 2], 'Frequent flyer': [20, 4],
  'Step stool': [35, 2], 'Special delivery': [25, 2], 'Knock knock': [25, 3], 'Catapult': [25, 2], 'Good kitty': [30, 0],
  'Definitely a Block': [30, 2], 'Keep an eye on him': [35, 2], 'Batter up': [30, 2], 'Return to sender': [30, 2], 'Moving day': [70, 8]
};
// [out, quick, tidy]. saved: what the phone remembers
export const starsAt = (name, saved) => { const t = saved.best?.[name], d = saved.few?.[name], [sec, doors] = GOALS[name]; return [t !== undefined, t <= sec, t !== undefined && d <= doors]; };
export const count = stars => stars.filter(Boolean).length;
export const total = (names, saved) => names.reduce((n, k) => n + count(starsAt(k, saved)), 0);
// put a run away. Gives back what you had before it
export function bankRun(name, saved, time, doors) { const was = starsAt(name, saved); saved.best[name] = Math.min(saved.best[name] ?? Infinity, time); (saved.few ||= {})[name] = Math.min(saved.few[name] ?? Infinity, doors); return was; }

// ---------- how it's written ----------
export const seconds = t => `${(Math.ceil(t * 10 - 1e-6) / 10).toFixed(1)} s`; // rounded up, so 15.0 always means you made it
export const doorsText = n => (n ? `${n} door${n === 1 ? '' : 's'}` : 'No doors');
export const goalText = name => { const [sec, doors] = GOALS[name]; return [`in ${sec} s`, `with ${doorsText(doors).toLowerCase()}`]; };
// what goes under each star on the card at the end: this run, then what it takes. Or your best, if you already have that star and this run was worse
export function card(name, saved, time, doors) {
  const [, quick, tidy] = starsAt(name, saved), best = saved.best[name], few = saved.few[name];
  return [['Out', 'you made it'], [seconds(time), quick && time > best ? `best ${seconds(best)}` : `goal ${GOALS[name][0]} s`], [doorsText(doors), tidy && doors > few ? `best ${few || 'none'}` : `goal ${GOALS[name][1] || 'none'}`]];
}
// what's left to do here, for the button that starts it again
export const again = (name, saved) => { const [, quick, tidy] = starsAt(name, saved); return !quick ? 'Do it again, faster' : !tidy ? 'Do it again, fewer doors' : 'Do it again'; };
