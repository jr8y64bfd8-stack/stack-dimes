// Room for Trouble: the haze a shot leaves behind. A ribbon from the can to where the paint is right now, always facing you. It hangs in the
// air for a moment, gets wider and thinner, and is gone. Everything moves on the graphics chip: one draw, however many shots.
import * as THREE from 'three';
export const MANY = 4, LASTS = 1.15, STEPS = 28; // LASTS: seconds after the paint went by

export function makeHaze(st) {
  const V = () => Array.from({ length: MANY }, () => new THREE.Vector3()), uni = { uFrom: { value: V() }, uTo: { value: V() }, uTint: { value: Array.from({ length: MANY }, () => new THREE.Color()) }, uAge: { value: new Array(MANY).fill(9) }, uTrip: { value: new Array(MANY).fill(1) } }, n = MANY * STEPS * 6, at = new Float32Array(n * 3); let o = 0;
  for (let k = 0; k < MANY; k++) for (let j = 0; j < STEPS; j++) for (const [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) { at[o++] = (j + a) / STEPS; at[o++] = b; at[o++] = k; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const m = st(new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform vec3 uFrom[${MANY}],uTo[${MANY}],uTint[${MANY}];uniform float uAge[${MANY}],uTrip[${MANY}];varying vec4 v;varying vec3 vTint;varying float vFar;
      void main(){int k=int(position.z+.5);vec3 a=uFrom[k],b=uTo[k],d=b-a;float l=max(.01,length(d)),t=position.x,age=uAge[k]-t*uTrip[k];d/=l;vec3 p=a+(b-a)*t;
      float w=.1+.24*smoothstep(0.,.9,age);p+=vec3(sin(t*l*1.7+age*2.),cos(t*l*1.3+age*1.6)*.7+age*.25,cos(t*l*1.9-age*2.))*.07*smoothstep(0.,.7,age);
      vec4 e=modelViewMatrix*vec4(p,1.);vec3 s=cross(normalize((modelViewMatrix*vec4(d,0.)).xyz),normalize(e.xyz));float q=length(s);e.xyz+=s/max(q,.05)*w*position.y;
      v=vec4(t*l,position.y,age,position.z);vTint=uTint[k];vFar=t*l;gl_Position=projectionMatrix*e;if(uAge[k]>8.)gl_Position=vec4(0.,0.,2.,1.);}`,
    fragmentShader: `varying vec4 v;varying vec3 vTint;varying float vFar;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float f(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
      void main(){float age=v.z;if(age<0.||age>${LASTS.toFixed(2)})discard;float fade=1.-age/${LASTS.toFixed(2)},side=1.-v.y*v.y,puff=f(vec2(v.x*2.4+v.w*7.,v.y*1.4+age*1.6))*.65+f(vec2(v.x*6.+3.,v.y*3.-age*2.))*.35;
      float a=side*side*fade*mix(1.,smoothstep(.2,.75,puff),smoothstep(0.,.3,age))*smoothstep(0.,.3,vFar)*.95;gl_FragColor=vec4(mix(vTint,vec3(1.),.28*fade),a);\n#include <colorspace_fragment>\n}` })), mesh = new THREE.Mesh(G, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; let next = 0; const known = new Array(MANY).fill(null), live = new Array(MANY).fill(0);
  return { mesh, uni,
    // f: a shot from the rules (s.fly). It already knows where it comes from and where it's going
    add(f, hex) {
      if (known.includes(f)) return;
      // Launch replaces a paint shot of the same color. Keep the trail already
      // deposited but stop its tip at the last position the blob reached.
      for (let i = 0; i < MANY; i++) {
        const old = known[i];
        if (!old || old.which !== f.which || old.t >= uni.uTrip.value[i]) continue;
        uni.uTo.value[i].lerp(uni.uFrom.value[i], 1 - old.t / old.T);
        uni.uTrip.value[i] = old.t;
        live[i] = old.t + LASTS;
      }
      const k = next; next = (next + 1) % MANY; known[k] = f; live[k] = f.T + LASTS; uni.uFrom.value[k].set(...f.from); uni.uTo.value[k].set(...f.to); uni.uTint.value[k].setHex(hex); uni.uAge.value[k] = f.t; uni.uTrip.value[k] = f.T; mesh.visible = true; },
    tick(dt) { let any = false; for (let k = 0; k < MANY; k++) if (known[k]) { uni.uAge.value[k] += dt; if (uni.uAge.value[k] > live[k]) { known[k] = null; uni.uAge.value[k] = 9; } else any = true; } mesh.visible = any; },
    clear() { known.fill(null); uni.uAge.value.fill(9); mesh.visible = false; } };
}
