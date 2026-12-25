// Room for Trouble: deep space, all around you. It turns with your head and never gets any closer.
import * as THREE from 'three';

const NOISE = `float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// drawn behind everything, no matter how far away everything is
const VERT = `varying vec3 vDir; varying vec3 vN; varying vec3 vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vDir = w.xyz; vL = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * w.xyz, 1.)).xyww; }`;
const OUT = `\n#include <colorspace_fragment>\n`;

export function makeSky(R, st, sunDir) {
  const g = new THREE.Group(), t = { value: 0 }, sun = { value: sunDir }, back = { depthWrite: false, depthFunc: THREE.LessEqualDepth };
  const add = (m, order) => { m.renderOrder = order; m.frustumCulled = false; g.add(m); return m; };

  // the gas clouds get painted once onto the inside of a box, then it's one easy lookup for each spot on the screen
  const cube = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: false }), paint = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; ${NOISE}
    float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * n(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }
    void main(){ vec3 v = normalize(d); float w = fbm(v * 2.3 + fbm(v * 3.1) * 1.4), b = dot(v, normalize(vec3(-.55, .62, .56))) + (w - .5) * .62, band = exp(-b * b * 7.);
      vec3 c = mix(vec3(.008, .012, .024), vec3(.010, .014, .036), .5 + .5 * v.y);
      c += vec3(.060, .070, .150) * (band * .8 + .2) * pow(w, 2.2) * 1.5; c += vec3(.012, .120, .130) * pow(fbm(v * 3.3 + 4.), 3.) * (band + .3) * 1.6; c += vec3(.62, .25, .13) * pow(fbm(v * 4.1 - 7.), 5.) * band * 3.2;
      c *= 1. - .62 * smoothstep(.47, .72, fbm(v * 4.6 + 11.)) * band; gl_FragColor = vec4(sqrt(max(c * .8, 0.)), 1.); }` }));
  { const sc = new THREE.Scene(), eye = new THREE.CubeCamera(.1, 10, cube); sc.add(paint); R.setScissorTest(false); eye.update(R, sc); R.setRenderTarget(null); }
  add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), st(new THREE.ShaderMaterial({ ...back, side: THREE.BackSide, uniforms: { map: { value: cube.texture }, sun }, vertexShader: VERT, fragmentShader: `varying vec3 vDir; uniform samplerCube map; uniform vec3 sun;
    void main(){ vec3 v = normalize(vDir), c = textureCube(map, v).rgb; c *= c; float s = max(dot(v, sun), 0.); c += vec3(.92, .95, 1.) * (smoothstep(.9988, .9993, s) * 1.6 + pow(s, 900.) * .55 + pow(s, 60.) * .16 + pow(s, 8.) * .05); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 420.; gl_FragColor = vec4(c, 1.);${OUT}}` }))), 10);

  // stars: thicker along the clouds, a few of them twinkle
  { let q = 9; const r = () => (q = (q * 48271) % 2147483647) / 2147483647, p = [], c = [], s = [], ax = [-.55, .62, .56], k = new THREE.Color(); while (s.length < 2600) { const y = r() * 2 - 1, a = r() * 6.2832, e = Math.sqrt(1 - y * y), v = [Math.cos(a) * e, y, Math.sin(a) * e], b = (v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2]); if (r() > .34 + .66 * Math.exp(-b * b * 9)) continue; const m = r() ** 7; p.push(...v); k.setHex([0xffffff, 0xc9dcff, 0xffe6c4, 0xffd0a8][r() * 4 | 0]).multiplyScalar(.22 + m * 1.1 + r() * .2); c.push(k.r, k.g, k.b); s.push(1 + m * 1.5 + (r() < .012 ? 1.1 : 0)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setAttribute('size', new THREE.Float32BufferAttribute(s, 1));
    add(new THREE.Points(geo, st(new THREE.ShaderMaterial({ ...back, blending: THREE.AdditiveBlending, uniforms: { t, px: { value: 1 } }, vertexShader: `attribute vec3 color; attribute float size; uniform float t, px; varying vec3 vC; void main(){ vC = color * (size > 2.05 ? .75 + .25 * sin(t * 1.7 + position.x * 90.) : 1.); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; gl_PointSize = size * px; }`, fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.);${OUT}}` }))), 11); }

  // worlds: a big banded one with rings, and a small rough moon
  const ball = (dir, size, frag, more = {}) => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), st(new THREE.ShaderMaterial({ ...back, uniforms: { t, sun, ...more }, vertexShader: VERT, fragmentShader: `varying vec3 vDir; varying vec3 vN; varying vec3 vL; uniform vec3 sun; uniform float t; ${NOISE}\nvoid main(){ vec3 N = normalize(vN), V = normalize(-vDir), P = normalize(vL); float d = dot(N, sun), lit = smoothstep(-.18, .75, d), rim = pow(1. - max(dot(N, V), 0.), 3.); vec3 c; ${frag} gl_FragColor = vec4(c, 1.);${OUT}}` }))), 13); m.position.copy(dir).multiplyScalar(10); m.scale.setScalar(10 * size); return m; };
  const at = (az, el) => new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), P = at(.40, .60), big = ball(P, .235, `float y = P.y * 1. + (n(P * vec3(3., 9., 3.) + vec3(t * .004, 0., 0.)) - .5) * .09, b = n(vec3(y * 9., 1.5, 0.)) * .6 + n(vec3(y * 23., 7.5, 0.)) * .4; c = mix(vec3(.20, .085, .055), vec3(.56, .27, .15), smoothstep(.25, .6, b)); c = mix(c, vec3(.86, .60, .40), smoothstep(.58, .82, b) * .85); c *= .025 + .92 * lit; c += vec3(.95, .46, .24) * rim * (.06 + lit * .55);`);
  big.rotation.set(.42, 0, -.36);
  const ringGeo = new THREE.RingGeometry(1.32, 2.15, 96, 1).rotateX(-Math.PI / 2), halves = [-1, 1].map(side => { const m = add(new THREE.Mesh(ringGeo, st(new THREE.ShaderMaterial({ ...back, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { sun, c0: { value: P.clone().multiplyScalar(10) }, side: { value: side }, size: { value: 2.35 } }, vertexShader: VERT, fragmentShader: `varying vec3 vDir; varying vec3 vL; uniform vec3 sun, c0; uniform float side, size; ${NOISE}
    void main(){ vec3 q = vDir - c0; if (dot(q, normalize(c0)) * side > 0.) discard; float r = length(vL.xz), a = smoothstep(1.32, 1.37, r) * smoothstep(2.15, 2.08, r) * (.30 + .62 * n(vec3(r * 21., 3., 3.))) * (1. - .85 * smoothstep(.02, .0, abs(r - 1.83) - .02)); float along = dot(q, sun), off = length(q - sun * along); float dark = along < 0. ? smoothstep(size * 1.04, size * .92, off) : 0.; gl_FragColor = vec4(mix(vec3(.80, .66, .48), vec3(.62, .56, .50), smoothstep(1.4, 2.1, r)) * (1. - .93 * dark), a);${OUT}}` }))), side > 0 ? 14 : 12); m.position.copy(big.position); m.scale.copy(big.scale); m.rotation.copy(big.rotation); return m; });
  ball(at(-.62, .30), .042, `float k = n(P * 5.) * .5 + n(P * 13.) * .3; c = vec3(.60, .62, .64) * (.55 + k * .75) * (.03 + lit); c -= .12 * smoothstep(.62, .7, n(P * 4. + 3.)) * lit; c = max(c, 0.);`);
  ball(at(2.5, .42), .10, `float k = n(P * vec3(4., 7., 4.)) * .6 + n(P * 11.) * .4; c = mix(vec3(.10, .42, .46), vec3(.62, .92, .80), smoothstep(.35, .75, k)) * (.03 + lit); c += vec3(.4, .9, .95) * rim * (.08 + lit * .5);`);
  return { g, map: cube.texture, live(now, px) { t.value = now; g.children[1].material.uniforms.px.value = px; } };
}
