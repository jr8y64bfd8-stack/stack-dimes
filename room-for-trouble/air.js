// Room for Trouble: light you can see in the air. It's damp down here, so every lamp lights up the air around it, more under it than over it.
//
// Nothing gets drawn for that. Every wall already fades into the murk a bit, farther off a bit more. While it does, it also adds up how much lamplight
// there is between you and it: for one lamp that's a short sum with an exact answer. So it's right through a door too, and nothing glows through a wall.
//
// Only the lamps that matter get asked about, MANY at most for every look. CPU side: pick() says which. Before that, sees() leaves out those around a corner.
import * as THREE from 'three';
import * as S from './sim.js';

export const MANY = 6;
const at = Array.from({ length: MANY }, () => new THREE.Vector4(0, 1e5, 0, 1)), tint = Array.from({ length: MANY }, () => new THREE.Vector3()), V = new Float64Array(MANY + 1), W = new Int32Array(MANY + 1);
// uAirAt: where a lamp is, and how soft its middle is. uAirTint: how much air it lights up. uAirSun: which way the far light is, and how much of it hangs in the air
export const AIR = { uAirAt: { value: at }, uAirTint: { value: tint }, uAirSun: { value: new THREE.Vector4(0, 1, 0, 0) }, uAirSunTint: { value: new THREE.Vector3(1, 1, 1) }, uAirOn: { value: 1 }, uAirGate: { value: new THREE.Vector4(0, 0, 0, 1) } }; // uAirGate: the door you look out of. What's on its other side is wall, not air

// The murk is a piece of every material. This is the same piece with the lamps in it
export function thicken() {
  const C = THREE.ShaderChunk; if (C.fog_fragment.includes('uAirAt')) return; if (!/mix\( gl_FragColor\.rgb, fogColor, fogFactor \)/.test(C.fog_fragment)) return console.warn('three.js words this differently now: fog');
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\nvarying vec3 vAirRay;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\nvAirRay = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth;
    varying vec3 vAirRay;uniform vec4 uAirAt[${MANY}];uniform vec3 uAirTint[${MANY}];uniform vec4 uAirSun,uAirGate;uniform vec3 uAirSunTint;uniform float uAirOn;
    vec3 lampAir(){float l=max(length(vAirRay),.001),g=dot(uAirGate.xyz,cameraPosition)+uAirGate.w;vec3 d=vAirRay/l,eye=cameraPosition,sum=vec3(0.);if(g<0.){float t=min(l-.001,-g/max(.001,dot(uAirGate.xyz,d)));eye+=d*t;l-=t;}
      for(int i=0;i<${MANY};i++){vec3 q=uAirAt[i].xyz-eye;float b=dot(q,d),h=sqrt(max(dot(q,q)-b*b,0.)+uAirAt[i].w),a=atan(l*h,h*h-(l-b)*b)/h;vec3 c=d*clamp(b,0.,l)-q;float under=smoothstep(.35,-.85,c.y/(length(c)+.05));sum+=uAirTint[i]*(a*(.16+.84*under));}
      if(uAirSun.w>0.)sum+=uAirSunTint*(uAirSun.w*pow(max(0.,dot(d,uAirSun.xyz)),6.)*(1.-exp(-l*.012)));return sum;}`);
  C.fog_fragment = C.fog_fragment.replace(/gl_FragColor\.rgb = mix\( gl_FragColor\.rgb, fogColor, fogFactor \);/, '$&\n\tif( uAirOn > 0. ) gl_FragColor.rgb += lampAir();');
}
// every material that fades into the murk has to know where the lamps are
const WOVEN = new WeakSet();
export function weave(m) {
  if (WOVEN.has(m) || m.isShaderMaterial || m.fog === false) return; WOVEN.add(m); const was = m.onBeforeCompile; m.onBeforeCompile = function (sh, R) { Object.assign(sh.uniforms, AIR); return was.call(this, sh, R); }; const key = m.customProgramCacheKey; if (key === THREE.Material.prototype.customProgramCacheKey) m.customProgramCacheKey = () => was.toString(); // (three.js tells shaders apart by this text, and now all of them would look the same)
}

// ---------- which lamps ----------
// one: how much each lamp is there, 0 to 1. It comes and goes slowly, because a lamp that steps out from behind a pillar shouldn't pop
let list = [], one = null, want = null, clock = 0;
export function lights(lamps) { list = lamps.filter(L => !L.dull); one = new Float32Array(list.length); want = new Float32Array(list.length); clock = 0; for (const t of tint) t.set(0, 0, 0); }
const reach = L => L.r * 5 + 5;
// every now and then: which lamps can these eyes see? eyes: yours, and where the doors look out
export function look(eyes, dt, first = false) {
  if (!one) return; clock -= dt; if (clock <= 0 || first) { clock = .1; for (let i = 0; i < list.length; i++) { const L = list[i], p = L.p; let ok = 0; for (const e of eyes) { const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], l = S.len(d); if (l > reach(L)) continue; if (l < .4 || !S.castWalls(e, [d[0] / l, d[1] / l, d[2] / l], l - .3)) { ok = 1; break; } } want[i] = ok; if (first) one[i] = ok; } }
  const k = 1 - Math.exp(-5 * dt); for (let i = 0; i < one.length; i++) one[i] += (want[i] - one[i]) * k;
}
// before every look. e: where from. strong: how damp it is. zap: how bright the broken lamp is right now
export function pick(e, strong, zap = 1, door = null) {
  if (door) AIR.uAirGate.value.set(door.n[0], door.n[1], door.n[2], -S.dot(door.n, door.c)); else AIR.uAirGate.value.set(0, 0, 0, 1);
  let n = 0; if (one && strong > 0) for (let i = 0; i < list.length; i++) { if (one[i] < .01) continue; const L = list[i], d = Math.hypot(L.p[0] - e[0], L.p[1] - e[1], L.p[2] - e[2]), v = one[i] * L.r * Math.max(0, 1 - d / reach(L)) / (1 + d * .3); if (v <= 0) continue; let j; if (n <= MANY) j = n++; else if (v > V[MANY]) j = MANY; else continue; for (; j > 0 && V[j - 1] < v; j--) { V[j] = V[j - 1]; W[j] = W[j - 1]; } V[j] = v; W[j] = i; }
  const last = n > MANY ? V[MANY] : 0; for (let i = 0; i < MANY; i++) { if (i >= n || i >= MANY) { tint[i].set(0, 0, 0); continue; } const L = list[W[i]], d = Math.hypot(L.p[0] - e[0], L.p[1] - e[1], L.p[2] - e[2]), k = strong * L.r * one[W[i]] * Math.max(0, 1 - last / V[i]) * Math.min(1, Math.max(0, (1 - d / reach(L)) * 3)); at[i].set(L.p[0], L.p[1], L.p[2], .22); const z = L.zap ? zap : 1; tint[i].set(L.c[0] * k * z, L.c[1] * k * z, L.c[2] * k * z); }
}
