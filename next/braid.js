// How a weave or a walked cup freezes. The puddle runs from toe to toe, and every spot keeps the mark of the last time the puddle left it.
// So each swing leaves a lobe at its toe that laps over the one before it and ducks under the one after, two rows deep, like a braid.
// This only decides where the lines between lobes fall in the drawing. bead.js still says what melted, when, and how hot, and nothing in here touches the weld or the score.
export const N = 256, LONG = 3.6;                               // most lobes kept, and inches of joint the lookup covers
export const LOOK = { round: .315, pitch: .142, lean: .10, lines: 7 };      // size of a lobe's round end and how far apart they set, both as a part of the bead's width. lean = one swing steps farther than the other. lines = faint ripples across a lobe
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Braid {
  constructor(d) { this.d = d; this.T = new Float32Array(N * 4 * 4); this.uv = [0, 0, 1e9, 9]; this.ov = [0, 0, 1e9, 9]; this.send = true; this.fresh(); }      // T: this pass, where to look in it, the pass under it, where to look in that. uv, ov: [lobes, first deposit, last deposit, ripples]
  fresh() { this.p = []; this.n0 = -1; this.amp = this.h = this.last = this.quiet = this.seen = this.uv[0] = 0; this.uv[2] = 1e9; this.wide = .3; this.live = false; this.dirty = true; }
  next() {                                                      // another pass. What's there stays on the part under it
    if (this.p.length > 2) { this.T.copyWithin(N * 8, 0, N * 8); for (let i = 0; i < 4; i++) this.ov[i] = this.uv[i]; this.send = true; } this.fresh(); this.n0 = this.d.bead.n + 20;
  }
  add(x, side, e) { if (this.p.length < N - 2) { this.p.push({ x, side, e, lo: null, hi: null }); this.dirty = true; } }
  step(dt) {
    const { m, bead } = this.d; if (m.kind !== 'weave') return; const p = this.p, rv = bead.rv;
    if (!m.on) { if (this.live) { this.live = false; this.uv[2] = bead.n + .98; } return; } if (m.nl <= 60 || m.pw < .1) return;      // the crater freezes in rings, so lobes stop where the arc did
    if (!this.live) { this.live = true; this.uv[2] = 1e9; this.seen = rv.length; this.add(m.x, p.length % 2 ? 1 : -1, 0); return; }
    // how you're really swinging: how wide, and how far ahead each one gets you
    let turn = 0; this.quiet += dt;
    if (rv.length > this.seen) {
      const a = rv[rv.length - 1], b = rv[rv.length - 2]; this.seen = rv.length; this.quiet = 0;
      if (b) { this.last = Math.abs(a.x - b.x); this.amp += (clamp(Math.abs(a.y - b.y) / 2 / (m.J ? m.J.swing : .1), 0, 1) - this.amp) * .6; this.h += (this.last - this.h) * (this.h ? .35 : 1); turn = a.y > b.y ? 1 : -1; }
    }
    if (this.quiet > 1.6) this.amp *= 1 - Math.min(1, dt * 2);    // stopped swinging, so the lobes run out to the full width and it's back to plain ripples
    while (p.length > 1 && p[p.length - 1].x > m.x + .03) { p.pop(); this.dirty = true; }      // backed up over it, so that part melts again
    const z = p[p.length - 1], go = m.x - z.x, base = clamp(this.wide * LOOK.pitch, .030, .075), e = clamp((this.amp - .12) / .45, 0, 1), side = -z.side;
    if (m.pulse && m.pulse.pps <= 6) { if (m.pulses !== this.pn) { this.pn = m.pulses; if (go > base * .6) this.add(m.x, side, e); } return; }      // slow pulse: the puddle lets go when it drops to background, so that's when a lobe sets
    if (this.h > base * .74) { if (turn && turn === side && go > .018 || go > base * 2.4) this.add(m.x, side, e); return; }      // slow, wide swings: every one of yours is a lobe
    const lean = 1 + side * LOOK.lean * (m.walk ? 1.8 : 1), off = this.h ? clamp(this.last / this.h - 1, -.5, .5) * .5 : 0;      // quick little ones melt back into each other, so a lobe sets when the puddle has moved on far enough. Ragged swings, ragged lobes
    if (go >= base * lean * (1 + off)) this.add(m.x, side, e);
  }
  toes(x) {                                                     // how wide this pass really is at x: [one toe, the other], from the seam
    const { m, bead } = this.d, { FX, FY, DF, YC } = m, c = clamp(x / DF | 0, 4, FX - 5); let lo = 0, hi = 0, n = 0;
    for (const i of [c - 4, c, c + 4]) { let a = -1, b = -1; for (let j = 8; j < FY - 8; j++) if (bead.ph[j * FX + i] > this.n0) { if (a < 0) a = j; b = j; } if (a >= 0) { lo += a * DF - YC; hi += (b + 1) * DF - YC; n++; } } return n ? [lo / n, hi / n] : null;
  }
  pack() {                                                      // once per drawn frame. True if the table changed
    const { m, bead } = this.d, p = this.p, T = this.T, send = this.send; this.send = false; if (!p.length || !this.dirty && !this.live) return send;
    let ch = this.dirty; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; if (q.lo !== null && q.x < m.x - .32) break; const t = this.toes(q.x); if (t) { [q.lo, q.hi] = t; ch = true; } }      // still near the puddle, so it can still get wider
    if (!ch) return send; this.dirty = false; const w = p.slice(-9).filter(q => q.lo !== null).map(q => q.hi - q.lo); if (w.length) this.wide += (w.reduce((a, b) => a + b, 0) / w.length - this.wide) * .3;
    for (let i = 0; i < p.length; i++) { const q = p[i], o = i * 4, lo = q.lo ?? -.1, hi = q.hi ?? .1, W = hi - lo, r = W / 2 * (1 - (1 - 2 * LOOK.round) * q.e); T[o] = q.x; T[o + 1] = (lo + hi) / 2 + q.side * (W / 2 - r); T[o + 2] = r; }
    { const o = p.length * 4; T[o] = Math.max(T[o - 4], m.x); T[o + 1] = T[o - 3]; T[o + 2] = T[o - 2]; }
    for (let b = 0, j = -1; b < N; b++) { while (j + 1 < p.length && p[j + 1].x <= b / N * LONG) j++; T[(N + b) * 4] = j; }
    this.uv[0] = p.length; this.uv[1] = this.n0; this.uv[3] = m.pulse ? clamp(m.pulse.pps * this.wide * LOOK.pitch / Math.max(.02, bead.sp || .05), 2, 14) : LOOK.lines; return true;
  }
}

// For the bead's shader. p = (along, across). Finds the lobe on top at p: which one, how far it is from its own edge (0) to the edge of the next one over it (1), and which way that runs
export const GLSL = `
uniform highp sampler2D uWt; uniform vec4 uWv, uWo;
float wId, wS, wU; vec2 wG;
float lobe(vec2 p,vec4 a,vec4 b,out vec2 g){ vec2 ab=b.xy-a.xy, q=p-a.xy; float h=clamp(dot(q,ab)/max(dot(ab,ab),1e-9),0.,1.); vec2 v=q-ab*h; float l=length(v); g=v/max(l,1e-6); return l-mix(a.z,b.z,h); }
bool braid(vec2 p,int row){
  int k=int(texelFetch(uWt,ivec2(clamp(int((p.x+.29)*${(N / LONG).toFixed(4)}),0,${N - 1}),row+1),0).x); wU=9.; if(k<0) return false; vec4 B=texelFetch(uWt,ivec2(k+1,row),0); float b=.17; vec2 gb=vec2(1.,0.);
  for(int i=0;i<13;i++){ int j=k-i; if(j<0) break; vec4 A=texelFetch(uWt,ivec2(j,row),0); vec2 g; float d=lobe(p,A,B,g); wU=min(wU,d);
    if(d<0.){ float a=-d, s=a+b; wId=float(j); wS=clamp(a/s,0.,.9999); wG=(-b*g-a*gb)/(s*s); return true; }
    if(d<b){ b=d; gb=g; } B=A; if(A.x<p.x-.30) break; }
  return false; }
`;
