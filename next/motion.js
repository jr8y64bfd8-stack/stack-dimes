// Steady hand changes the two input targets, never the metal or the score.
// Feed fresh steering targets before each 60 Hz tick, then step the weld twice.
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const neutral = .102; // inches, same as the stringer stick at rest

export class SteadyHand {
  constructor() { this.reset(); }

  reset() {
    this.clock = this.speed = this.drift = this.rise = this.trim = 0;
    this.level = null;
  }

  step(m, dt, tilt = null) {
    if (m.kind !== 'line' || m.done || !(dt > 0)) return;
    if (!m.on) {
      // Reposition normally and pick up the player's pitch at each strike.
      this.reset();
      this.speed = m.vt;
      return;
    }

    // Buttons, stick and tilt already have dead zones. Ease toward commanded
    // travel (in/s), braking quicker than accelerating to keep stop marks fair.
    const brake = m.vt * this.speed <= 0 || Math.abs(m.vt) < Math.abs(this.speed);
    this.speed += (m.vt - this.speed) * ease(dt, brake ? .05 : .11);
    m.vt = Math.abs(this.speed) < .0001 ? 0 : this.speed;

    // Adapt the two-frequency wind and velocity damping of Don't Spook It's
    // acorn balance. A braced hand has a restoring force rather than an
    // unstable curved log. Start the same phase on every run for fair retries.
    this.clock += dt;
    const wind = (Math.sin(this.clock * 1.1) + .7 * Math.sin(this.clock * 1.9 + 2)) * .38;
    const target = .045 * wind;
    // Exact critically damped spring for this tick's target, positions in
    // inches, rise in in/s. Positive drift lengthens the arc.
    const delta = this.drift - target, rate = 8, decay = Math.exp(-rate * dt);
    const push = this.rise + rate * delta;
    this.drift = target + (delta + push * dt) * decay;
    this.rise = (this.rise - rate * push * dt) * decay;

    // Roll controls travel. Pitch trims height with 3° of slack at center.
    // Wrap at ±180° so that a sensor crossing the seam won't jerk the torch.
    let height = m.zt;
    if (tilt) {
      const pitch = tilt.raw?.[1];
      let want = 0;
      if (Number.isFinite(pitch)) {
        this.level ??= pitch;
        const angle = (pitch - this.level + 540) % 360 - 180;
        want = Math.sign(angle) * clamp(Math.abs(angle) - 3, 0, 10) * .004;
      }
      this.trim += (want - this.trim) * ease(dt, .08);
      height = neutral + this.trim;
    }
    m.zt = clamp(height + this.drift, 0, .30);
  }
}
