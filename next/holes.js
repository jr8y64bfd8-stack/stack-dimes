// Burn-through. When the puddle drops out, the metal left behind pulls back into a smooth rolled lip. The weld model only knows which spots are gone,
// so the shape you see is made here: one outline, used by the metal around it, the steel under it and the rim itself, so they always meet.
const TAU = Math.PI * 2, BASE = .126;
export const RIM = .050, MAXH = 6;
export const edge = (h, a) => h.r * (1 + .060 * Math.cos(2 * a) + .055 * Math.sin(2 * a + h.s) + .045 * Math.sin(3 * a + h.s * 1.7) + .016 * Math.sin(5 * a + h.s * 2.3));      // same numbers as GLSL below
export const GLSL = `
uniform vec4 uHo[${MAXH}]; uniform int uHn; uniform float uLb; vec2 hDir=vec2(0.);
float hole(vec2 p){ float d=9.; for(int i=0;i<${MAXH};i++){ if(i>=uHn) break; vec4 h=uHo[i]; vec2 q=p-h.xy; float l=length(q); if(l>.5) continue; float a=atan(q.y,q.x), r=h.z*(1.+.060*cos(2.*a)+.055*sin(2.*a+h.w)+.045*sin(3.*a+h.w*1.7)+.016*sin(5.*a+h.w*2.3)); if(l-r<d){ d=l-r; hDir=q/max(l,1e-4); } } return d; }
float lipUp(float d){ float k=max(d,0.)/${RIM.toFixed(3)}; return uLb*exp(-k*k); }
`;
const N = 64;
export class Holes {
  constructor(m, S) { this.m = m; this.l = []; this.seen = 0; this.S = S; }
  step() {                                                      // called right after the model, while the middle of the puddle is still where it let go
    const m = this.m; if ((m.holes || 0) <= this.seen) return; this.seen = m.holes; if (this.l.length >= MAXH) this.l.shift(); this.l.push({ x: m.hole.x, u: m.my - m.YC, r: BASE, s: (m.hole.x * 7.31 + m.my * 3.17) % TAU, z: new Float32Array(N), done: false }); this.fresh = true;
  }
  ring(h, hl) {                                                 // how high the metal stands around the outline, evened out
    const m = this.m, { FX, FY, DF, YC, zr, gone } = m, z = h.z, t = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i / N * TAU; let s = 0, n = 0; for (const o of [.035, .05, .065]) { const r = edge(h, a) + o, x = Math.max(0, Math.min(FX - 1, (h.x + Math.cos(a) * r) / DF | 0)), y = Math.max(0, Math.min(FY - 1, (h.u + YC + Math.sin(a) * r) / DF | 0)), k = y * FX + x; if (gone[k] === 1) continue; s += hl[k]; n++; } t[i] = n ? s / n : 0; }
    for (let p = 0; p < 3; p++) { const c = t.slice(); for (let i = 0; i < N; i++) t[i] = (c[(i + N - 2) % N] + 2 * c[(i + N - 1) % N] + 3 * c[i] + 2 * c[(i + 1) % N] + c[(i + 2) % N]) / 9; } let d = 0; for (let i = 0; i < N; i++) { d = Math.max(d, Math.abs(t[i] - z[i])); z[i] = t[i]; } return d;
  }
  up(h, a) { const q = ((a / TAU % 1) + 1) % 1 * N, i = q | 0, f = q - i; return h.z[i % N] * (1 - f) + h.z[(i + 1) % N] * f; }      // weld metal standing above bare steel there
  heal(R, hl, q) {                                              // what's drawn next to the rim runs smoothly into it, and the drop-out itself isn't drawn as a pit
    const m = this.m, { FX, FY, DF, YC, zr, gone } = m; for (const h of this.l) {
      const w = .24, i0 = Math.max(0, (h.x - w) / DF | 0), i1 = Math.min(FX, (h.x + w) / DF | 0), j0 = Math.max(0, (h.u + YC - w) / DF | 0), j1 = Math.min(FY, (h.u + YC + w) / DF | 0); if (i1 <= q[0] || i0 >= q[2] || j1 <= q[1] || j0 >= q[3]) continue; if (this.ring(h, hl) > .0015) this.fresh = true;
      for (let j = Math.max(j0, q[1]); j < Math.min(j1, q[3]); j++) for (let i = Math.max(i0, q[0]); i < Math.min(i1, q[2]); i++) { const x = (i + .5) * DF - h.x, u = (j + .5) * DF - YC - h.u, a = Math.atan2(u, x), d = Math.hypot(x, u) - edge(h, a), k = j * FX + i, e = Math.max(0, Math.min(1, (.045 - d) / .035)), s = e * e * (3 - 2 * e); if (gone[k] === 1) R[k * 4 + 2] = 1; if (s > 0 || gone[k] === 1) R[k * 4 + 3] += (zr[j] + this.up(h, a) - R[k * 4 + 3]) * (gone[k] === 1 ? 1 : s); }
    }
  }
  // the rim: from the top skin, rolled over the edge and back under. [positions, spot to take its color from, how far down inside] in model inches
  mesh(W, lift) {
    const S = this.S, m = this.m, K = 16, A = 96, n = this.l.length * A * (K + 1), P = new Float32Array(n * 3), C = new Float32Array(n * 2), G = new Float32Array(n * 2), X = [], zb = u => m.J ? m.J.zb(u) : 0, q = W(0, 0, 0).clone(); let k = 0;
    this.l.forEach((h, b) => { for (let i = 0; i < A; i++) { const a = i / A * TAU, ca = Math.cos(a), sa = Math.sin(a), r = edge(h, a), u0 = h.u + sa * r, top = zb(u0) + this.up(h, a), bot = S.flat ? -S.flat : zb(u0) - .165, sag = (S.flat ? .010 : .004) + .012 * Math.max(0, Math.sin(2 * a + h.s * 1.3)), hz = (top + lift - bot + sag) / 2, zc = (top + lift + bot - sag) / 2, e = Math.min(.040, hz * .62) * (1 + .14 * Math.sin(4 * a + h.s * 3) + .07 * Math.sin(7 * a + h.s));
      for (let j = 0; j <= K; j++, k++) { const f = (j - 1) / (K - 2) * Math.PI; let d, z; if (!j) { d = .016; z = top + lift * Math.exp(-((.016 / RIM) ** 2)) - .0012; } else if (j === K) { d = .016; z = bot + .0012; } else { d = -e * Math.sin(f); z = zc + hz * Math.cos(f); }
        const R = r + d, u = h.u + sa * R; W(h.x + ca * R, u, z + (j && j < K ? (zb(u) - zb(u0)) * Math.max(0, Math.cos(f)) : j ? 0 : zb(u) - zb(u0)), q); P[k * 3] = q.x; P[k * 3 + 1] = q.y; P[k * 3 + 2] = q.z; const c = r + .022; C[k * 2] = h.x + ca * c; C[k * 2 + 1] = h.u + sa * c; G[k * 2] = Math.max(0, Math.min(1, (j - 1) / (K - 2))); G[k * 2 + 1] = a;
        if (j < K) { const v = b * A * (K + 1), x = v + i * (K + 1) + j, y = v + (i + 1) % A * (K + 1) + j; X.push(x, x + 1, y, x + 1, y + 1, y); } } } }); return { P, C, G, X };
  }
}
