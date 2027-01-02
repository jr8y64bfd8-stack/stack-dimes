// Room for Trouble: from what got drawn to what you see.
//
// The place gets drawn into a picture of its own first, one that knows how bright things really are (a lamp is brighter than white paint) and how
// far away everything is. Then this file makes a photo out of it: shade where things touch (ambient occlusion), a lens that's sharp where you're
// looking (depth of field), and the colors of the line you're on (grading). Smooth edges come from the same picture, so the page itself needs none.
//
// `rich` says how much of that a phone has to do. 1: all of it. 0: only the colors.
// The title and the dressing room don't want any of this. They get their smooth edges here and nothing else (plain).
import * as THREE from 'three';

export const HANDS = .1; // how much of the depth is kept for what you hold. It's always in front, never blurry, and throws no shade on the room
const AO = { reach: .5, looks: 9, far: 30 }, LENS = { size: .0088, most: .0105, looks: 20 };

// ---------- the looks ----------
// lo and hi: what the dark and the bright parts lean towards (1 is as it was). con: contrast. sat: color. exp: light. vig: darker corners
const look = (lo, hi, o = {}) => ({ lo, hi, con: 1.1, sat: 1.06, exp: 1.3, vig: .3, ...o });
export const LOOKS = {
  lines: [
    look([.90, 1.05, 1.06], [1.05, 1.01, .93]),                // the green line: cold shade, old bulbs
    look([.86, 1.00, 1.18], [1.07, 1.01, .92]),                // blue: night shift
    look([1.06, .95, .99], [1.07, 1.00, .91]),                 // red: something's always warm down here
    look([.96, 1.02, 1.00], [1.10, 1.02, .84], { sat: 1.08 }), // yellow: everything's been lit by the same bulb for years
    look([.99, .92, 1.16], [1.04, 1.00, .97])                  // purple
  ],
  out: look([.92, .97, 1.15], [1.07, 1.00, .92], { con: 1.08, sat: 1.1, vig: .24 })
};

const FULL = 'varying vec2 v,v0;void main(){v=v0=uv;gl_Position=vec4(position.xy,0.,1.);}';
// how far away a spot is, in meters along the view. What you hold: less than zero
const FAR = `uniform highp sampler2D tFar;uniform vec4 uLens;float far(vec2 u){float d=textureLod(tFar,u,0.).r;return d<${(HANDS - .0001).toFixed(4)}?-1.:uLens.w/((d-${HANDS.toFixed(1)})*${(2 / (1 - HANDS)).toFixed(6)}-1.+uLens.z);}vec3 at(vec2 u,float z){return vec3((u*2.-1.)*z/uLens.xy,-z);}`;
// how blurry something z meters away is, in parts of the height of the screen. Up close, only what's nearer than an arm's length goes soft, so what you carry never does
const BLUR = `uniform vec2 uFocus;float blur(float z){if(z<0.)return 0.;float k=z>uFocus.x?1./uFocus.x-1./z:.55*max(0.,1./z-1./min(uFocus.x,.8));return min(k*${LENS.size.toFixed(4)},${LENS.most.toFixed(4)})*uFocus.y;}`;

export function makeFilm(R) {
  const gl = R.getContext(), props = R.properties, state = R.state, tap = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new THREE.Scene(), sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); sheet.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(sheet); quad.frustumCulled = false; quad.matrixAutoUpdate = false; stage.add(quad); stage.matrixWorldAutoUpdate = false;
  const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const wide = gl.getExtension('EXT_color_buffer_float'), half = wide || gl.getExtension('EXT_color_buffer_half_float');
  // brighter than white takes a special kind of picture. The small one costs no more than an ordinary one
  const KINDS = { film: wide ? { in: gl.R11F_G11F_B10F, format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { in: gl.RGBA16F, format: THREE.RGBAFormat, type: THREE.HalfFloatType }, plain: { in: gl.RGBA8, format: THREE.RGBAFormat, type: THREE.UnsignedByteType } };
  const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), u = { far: { value: null }, color: { value: null }, ao: { value: null }, soft: { value: null }, lens: { value: new THREE.Vector4(1, 1, 1, 1) }, focus: { value: new THREE.Vector2(9, 0) }, px: { value: new THREE.Vector2(1, 1) }, shade: { value: 1 } };
  let now = null, on = null, small = null, warmed = false; const out = { ok: !!half, rich: 1, focus: 9, open: false, why: '' };

  // ---------- the pictures ----------
  function toss() { if (!now) return; gl.deleteFramebuffer(now.fb); gl.deleteRenderbuffer(now.c); gl.deleteRenderbuffer(now.d); now.to.depthTexture?.dispose(); now.to.dispose(); now = null; }
  function tossSmall() { if (small) for (const t of Object.values(small)) t.dispose(); small = null; }
  function make(name) {
    const w = R.domElement.width, h = R.domElement.height; if (now && now.name === name && now.w === w && now.h === h) return now; toss(); const K = KINDS[name];
    const c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, K.in, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH24_STENCIL8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    state.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, d); const fine = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; state.bindFramebuffer(gl.FRAMEBUFFER, null);
    // ms: what three.js thinks it draws into. It must not try to finish the picture after every little thing it draws, so it never hears about the smooth edges
    const ms = new THREE.WebGLRenderTarget(w, h, { samples: 0, stencilBuffer: true }); ms.isXRRenderTarget = name === 'plain'; ms.texture.colorSpace = name === 'plain' ? THREE.SRGBColorSpace : THREE.NoColorSpace; R.setRenderTargetFramebuffer(ms, fb);
    const flat = { format: K.format, type: K.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: name === 'film', depthBuffer: name === 'film' }; if (name === 'film') { const t = flat.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); t.format = THREE.DepthStencilFormat; t.minFilter = t.magFilter = THREE.NearestFilter; }
    const to = new THREE.WebGLRenderTarget(w, h, flat); R.initRenderTarget(to); now = { name, w, h, c, d, fb, ms, to }; u.px.value.set(1 / w, 1 / h); if (!fine) { out.ok = false; out.why = 'no such picture on this phone'; toss(); } return now;
  }
  function halves() { const w = Math.ceil(now.w / 2), h = Math.ceil(now.h / 2); if (small && small.a.width === w && small.a.height === h) return small; tossSmall(); const t = (type, o = {}) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); return small = { a: t(THREE.UnsignedByteType, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), b: t(THREE.UnsignedByteType), soft: t(THREE.HalfFloatType) }; }
  const run = (mat, to) => { quad.material = mat; R.setRenderTarget(to); R.setScissorTest(false); if (!to) R.setViewport(0, 0, R.domElement.width / R.getPixelRatio(), R.domElement.height / R.getPixelRatio()); R.clear(true, !to, !to); R.render(stage, tap); };

  // ---------- shade where things touch ----------
  // For every second spot: how much is there in the half ball in front of it? Its neighbors ask in other directions, and then they compare notes
  const shade = pass(`varying vec2 v0;uniform vec2 uPx;${FAR}vec2 mid(vec2 u){return(floor(u/uPx)+.5)*uPx;}
    void main(){vec2 v=mid(v0-uPx*.25);float z=far(v);vec2 k=z<0.?vec2(0.):vec2(floor(min(z,63.9)*4.),0.);k=vec2(k.x/255.,fract(min(max(z,0.),63.9)*4.));if(z<0.||z>${AO.far.toFixed(1)}){gl_FragColor=vec4(1.,k,1.);return;}
      vec3 P=at(v,z);vec2 x=vec2(uPx.x,0.),y=vec2(0.,uPx.y);float l=far(v-x),r=far(v+x),b=far(v-y),t=far(v+y);vec3 X=abs(l-z)<abs(r-z)?P-at(v-x,l):at(v+x,r)-P,Y=abs(b-z)<abs(t-z)?P-at(v-y,b):at(v+y,t)-P,N=normalize(cross(X,Y));
      float R=${AO.reach.toFixed(2)},size=min(R*uLens.y*.5/z,.2),turn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,sum=0.;
      for(int i=0;i<${AO.looks};i++){float q=(float(i)+.5)/${AO.looks.toFixed(1)},a=turn+float(i)*2.39996;vec2 w=mid(v+vec2(cos(a)*uLens.x/uLens.y,sin(a))*size*q);float s=far(w);if(s<0.||abs(w.x-.5)>.5||abs(w.y-.5)>.5)continue;vec3 D=at(w,s)-P;float d=dot(D,D);sum+=max(0.,dot(D,N)-.004*z-.008)/(sqrt(d)+.02)*max(0.,1.-d/(R*R));}
      float ao=clamp(1.-sum*${(4.2 / AO.looks).toFixed(4)},0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(${(AO.far * .55).toFixed(1)},${AO.far.toFixed(1)},z)),k,1.);}`, { tFar: u.far, uLens: u.lens, uPx: u.px });
  const even = pass(`varying vec2 v;uniform sampler2D tShade;uniform vec2 uPx;void main(){vec4 c=texture2D(tShade,v);float z=(c.g*255.+c.b)*.25,sum=c.r,n=1.;
      for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 s=texture2D(tShade,v+(vec2(float(x),float(y))-1.5)*uPx*2.);float w=max(0.,1.-abs((s.g*255.+s.b)*.25-z)*(6./(1.+z*.35)));sum+=s.r*w;n+=w;}gl_FragColor=vec4(vec3(sum/n),1.);}`, { tShade: { value: null }, uPx: u.px });
  // ---------- the lens ----------
  const lens = pass(`varying vec2 v;uniform sampler2D tColor;${FAR}${BLUR}
    void main(){float z=far(v),c=blur(z),n=1.,most=uFocus.y*${LENS.most.toFixed(4)},ring=most/${Math.sqrt(LENS.looks).toFixed(3)};vec3 sum=min(textureLod(tColor,v,0.).rgb,vec3(6.));float turn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,near=c;
      for(int i=0;i<${LENS.looks};i++){float r=sqrt((float(i)+.5)/${LENS.looks.toFixed(1)})*most,a=turn+float(i)*2.39996;vec2 w=v+vec2(cos(a)*uLens.x/uLens.y,sin(a))*r;float s=far(w),b=blur(s);if(s>z)b=min(b,c*2.);float k=s<0.?0.:smoothstep(r-ring*.6,r+ring*.6,b);vec3 q=min(textureLod(tColor,w,0.).rgb,vec3(6.));sum+=mix(sum/n,q,k);n+=1.;if(s<z)near=max(near,b*k);}
      gl_FragColor=vec4(sum/n,near);}`, { tFar: u.far, tColor: u.color, uLens: u.lens, uFocus: u.focus });
  // ---------- the photo ----------
  const G = { uLo: { value: new THREE.Vector3(1, 1, 1) }, uHi: { value: new THREE.Vector3(1, 1, 1) }, uTone: { value: new THREE.Vector4(1, 1, 1, 0) } }; // uTone: light, contrast, color, corners
  const photo = rich => pass(`varying vec2 v;uniform sampler2D tColor;uniform vec3 uLo,uHi;uniform vec4 uTone;uniform vec2 uPx;
    ${rich ? `uniform sampler2D tShade,tSoft;uniform float uShade;${FAR}${BLUR}` : ''}
    void main(){vec3 c=texture2D(tColor,v).rgb;${rich ? `float s=texture2D(tShade,v).r;if(uFocus.y>0.){vec4 q=texture2D(tSoft,v);float z=far(v);c=mix(c,q.rgb,z<0.?0.:smoothstep(.0011,.0032,max(blur(z),q.a)));}
      float bright=dot(c,vec3(.2126,.7152,.0722));c*=mix(1.,s,uShade*(1.-smoothstep(.55,1.5,bright)));` : ''}
      c*=uTone.x;float top=max(c.r,max(c.g,c.b));if(top>.62){float k=(top-.62)/.38,t=.62+.38*(1.-exp(-k*.92));c=mix(c*(t/top),vec3(t),.55*(1.-exp(-max(0.,k-1.)*.35)));} // (lamps run out of white slowly, and lose some color on the way)
      float y=dot(c,vec3(.2126,.7152,.0722)),w=smoothstep(.0,.55,sqrt(max(y,0.)));c*=mix(uLo,uHi,w);c=max(vec3(0.),mix(vec3(y),c,uTone.z));
      c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),(uTone.y-1.)*2.);vec2 e=(v-.5)*vec2(1.05,1.);c*=1.-uTone.w*smoothstep(.18,.78,dot(e,e)*2.);
      c+=(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`, { tColor: u.color, tFar: u.far, tShade: u.ao, tSoft: u.soft, uShade: u.shade, uLens: u.lens, uFocus: u.focus, uPx: u.px, ...G });
  const photos = [photo(false), photo(true)], copy = pass('varying vec2 v;uniform sampler2D tColor;void main(){gl_FragColor=vec4(texture2D(tColor,v).rgb,1.);}', { tColor: u.color });

  Object.assign(out, {
    // every step once, while the place gets built. Otherwise the phone puts the lens together the first time you walk up to a wall, and the picture stops for a moment
    warm() { if (!out.ok || warmed || !now || now.name !== 'film') return; warmed = true; const s = halves(), was = R.getRenderTarget(); u.color.value = now.to.texture; u.far.value = now.to.depthTexture; even.uniforms.tShade.value = s.a.texture; u.ao.value = s.b.texture; u.soft.value = s.a.texture; run(shade, s.a); run(even, s.b); run(lens, s.soft); run(photos[0], null); run(photos[1], null); run(copy, null); R.setRenderTarget(was); },
    grade(l) { G.uLo.value.set(...l.lo); G.uHi.value.set(...l.hi); G.uTone.value.set(l.exp, l.con, l.sat, l.vig); },
    // from here on everything gets drawn into the picture. name: 'film' for the place, 'plain' for the title and the dressing room
    start(name = 'film') { if (!out.ok || on) return; const p = make(name); if (!p) return; on = p; p.ms.viewport.set(0, 0, p.w, p.h); p.ms.scissor.set(0, 0, p.w, p.h); p.ms.scissorTest = false; R.setRenderTarget(p.ms); out.open = true; },
    // only what's left to do for shaders that get put together early: nothing gets shown
    drop() { if (!on) return; on = null; out.open = false; gl.depthRange(0, 1); R.setRenderTarget(null); },
    // the title and the dressing room: smooth edges, and the colors just as they were drawn
    plain(draw) { out.start('plain'); try { draw(); } finally { out.show(); } },
    // the world keeps its depth out of the hands' part. hands(): and now the other way around
    world() { if (on) gl.depthRange(HANDS, 1); }, hands() { if (on) gl.depthRange(0, HANDS * .99); }, whole() { gl.depthRange(0, 1); },
    // cam: who looked. calm: 0 to 1, less than 1 when you're about to walk through a door (its picture has no depth of its own, so the effects fade before you'd notice)
    show(cam, calm = 1) {
      if (!on) return; const p = on, film = p.name === 'film', rich = film && out.rich && !!cam; on = null; out.open = false; gl.depthRange(0, 1); R.setScissorTest(false);
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, p.fb); state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, props.get(p.to).__webglFramebuffer); gl.blitFramebuffer(0, 0, p.w, p.h, 0, 0, p.w, p.h, gl.COLOR_BUFFER_BIT | (rich ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT, gl.STENCIL_ATTACHMENT]); // (the big one has done its job)
      u.color.value = p.to.texture; if (!film) return run(copy, null); if (!rich) return run(photos[0], null);
      const e = cam.projectionMatrix.elements, s = halves(), k = calm * Math.max(0, Math.min(1, (7 - out.focus) / 3.5)); u.far.value = p.to.depthTexture; u.lens.value.set(e[0], e[5], e[10], e[14]); u.shade.value = .95 * calm; u.focus.value.set(Math.max(.45, out.focus), k);
      run(shade, s.a); even.uniforms.tShade.value = s.a.texture; run(even, s.b); u.ao.value = s.b.texture; if (k > .01) run(lens, s.soft); else u.focus.value.y = 0; u.soft.value = s.soft.texture; run(photos[1], null);
    },
    // does this phone really hand the depth over? A slanted sheet tells. If not: the colors still work
    // (and if the phone takes the 3D away right here, whoever waits for that has to hear about it)
    check() {
      if (!out.ok) return false; const cam = new THREE.PerspectiveCamera(60, 1, .01, 60), sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) })); m.position.z = -5; sc.add(m); cam.updateMatrixWorld(); sc.updateMatrixWorld(); const px = new Uint8Array(4), auto = R.autoClear; R.autoClear = false;
      try {
        out.start(); if (!on) return false; const p = on; R.setScissorTest(false); R.clear(true, true, true); out.world(); R.render(sc, cam); out.whole(); on = null; out.open = false; state.bindFramebuffer(gl.READ_FRAMEBUFFER, p.fb); state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, props.get(p.to).__webglFramebuffer); gl.blitFramebuffer(0, 0, p.w, p.h, 0, 0, p.w, p.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        const e = cam.projectionMatrix.elements, one = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), t = pass(`varying vec2 v;uniform sampler2D tColor;${FAR}void main(){gl_FragColor=vec4(far(vec2(.5))*.1,texture2D(tColor,vec2(.5)).r*.25,0.,1.);}`, { tColor: u.color, tFar: u.far, uLens: u.lens }); u.color.value = p.to.texture; u.far.value = p.to.depthTexture; u.lens.value.set(e[0], e[5], e[10], e[14]); run(t, one); R.readRenderTargetPixels(one, 0, 0, 1, 1, px); one.dispose(); t.dispose();
        const deep = Math.abs(px[0] - 127.5) < 6, hot = Math.abs(px[1] - 191) < 8; if (!deep || !hot) { out.why = `depth ${px[0]}, light ${px[1]}`; if (!hot) out.ok = false; else out.flat = true; }
      } catch (err) { if (gl.isContextLost()) throw err; out.ok = false; out.why = '' + err; } finally { on = null; out.open = false; R.setRenderTarget(null); R.autoClear = auto; m.geometry.dispose(); m.material.dispose(); } if (gl.isContextLost()) throw Error('3D is gone'); return out.ok;
    },
    // for a look at one step of it in the tests
    last() { return now && { to: now.to, small, focus: u.focus.value, shade: u.shade.value }; }, peek(name) { u.color.value = small[name].texture; run(copy, null); }
  });
  return out;
}
