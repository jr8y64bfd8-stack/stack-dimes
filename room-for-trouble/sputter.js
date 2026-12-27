// Only the model moves. A fresh trigger pull always gets its normal muzzle pose.
export function sputter() {
  let misses = 0, last = -Infinity, age = Infinity;
  function reset() { misses = 0; age = Infinity; last = -Infinity; }
  function hear(e, time) {
    if (e.k === 'shoot' || e.k === 'grab' || e.k === 'win') reset();
    if (e.k === 'launch') age = Infinity;
    if (e.k !== 'fizzle') return;
    misses = time - last > 2.5 ? 1 : misses + 1;
    last = time;
    if (misses === 3) { misses = 0; age = 0; }
  }
  function tick(dt, calm) {
    if (calm) age = Infinity;
    age += dt;
    if (age < .3 || age >= 1.35) return 0;
    // Two little shakes are over. Sag, hold, sneeze and do one tiny aftershock.
    if (age < .7) return -.22 * Math.min(1, ((age - .3) / .29) ** 2);
    if (age < .79) return -.22 + .5 * (age - .7) / .09;
    if (age < 1) return .28 * ((1 - age) / .21) ** 2;
    return age < 1.15 ? 0 : .09 * Math.sin(Math.PI * (age - 1.15) / .2);
  }
  return { hear, tick, reset };
}
