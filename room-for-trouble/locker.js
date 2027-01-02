// Room for Trouble: the gear screen. You on a stand out in deep space, or your gun up close. Drag to turn it, tap to try it. And everybody's portrait, for the buttons.
import * as THREE from 'three';
import { Pool, grp } from './parts.js';
import { SHOT, makeGun, makeBody } from './gear.js';
import { makeGoof, makeCoat, isGoof } from './goofs.js';

export function makeLocker(R, env, film = { plain: f => f() }) {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .02, 300), rand = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  sc.background = new THREE.Color(0x0b1022);
  // stars, a ringed planet and a small moon
  for (const [n, size] of [[1300, 1.3], [170, 2.3]]) { const p = [], c = [], k = new THREE.Color(); for (let i = 0; i < n; i++) { const y = rand() * 2 - 1, a = rand() * 6.283, r = Math.sqrt(1 - y * y), b = .2 + rand() ** 4 * 1.1; p.push(Math.cos(a) * r * 120, y * 120, Math.sin(a) * r * 120); k.setHex([0xffffff, 0xbfd4ff, 0xffe2b8][rand() * 3 | 0]).multiplyScalar(b); c.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sc.add(new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true }))); }
  // two faint clouds of gas
  for (const [x, y, z, w, c, a] of [[-26, 16, -100, 90, '150,90,210', .34], [30, -14, -100, 100, '60,130,190', .26]]) { const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'), f = g.createRadialGradient(64, 64, 4, 64, 64, 63); f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(.5, `rgba(${c},${a * .38})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(q), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); sc.add(m); }
  const world = grp(sc, -5.4, 8.2, -62); world.scale.setScalar(.46); const bands = document.createElement('canvas'); bands.width = 4; bands.height = 128;
  { const g = bands.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 128); [[0, '#5b4a8f'], [.18, '#7a62b8'], [.3, '#b58ac4'], [.4, '#8a6cbf'], [.52, '#e0a6b8'], [.6, '#a67cc2'], [.74, '#6b57a8'], [1, '#3f376f']].forEach(q => f.addColorStop(...q)); g.fillStyle = f; g.fillRect(0, 0, 4, 128); const map = new THREE.CanvasTexture(bands); map.colorSpace = THREE.SRGBColorSpace;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), new THREE.MeshStandardMaterial({ map, roughness: 1 })), ring = new THREE.Mesh(new THREE.RingGeometry(11.5, 17.5, 72), new THREE.MeshBasicMaterial({ color: 0xc7b3e6, side: THREE.DoubleSide, transparent: true, opacity: .34 })), thin = new THREE.Mesh(new THREE.RingGeometry(18.1, 18.8, 72), ring.material); ring.rotation.x = thin.rotation.x = Math.PI / 2; const tilt = grp(world); tilt.rotation.set(.42, 0, -.36); tilt.add(ball, ring, thin);
    const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 2), new THREE.MeshStandardMaterial({ color: 0xa8b2c4, roughness: 1, flatShading: true })); moon.position.set(27, -3, 6); world.add(moon); }
  // the stand
  const stand = grp(sc), disc = new THREE.Mesh(new THREE.CylinderGeometry(.82, .9, .12, 56), new THREE.MeshStandardMaterial({ color: 0x323b4d, roughness: .5, metalness: .4, envMap: env, envMapIntensity: .7 })); disc.position.y = -.06; stand.add(disc);
  SHOT.forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.84, .014, 8, 60, Math.PI * .96), new THREE.MeshBasicMaterial({ color: c })); m.rotation.set(Math.PI / 2, 0, i * Math.PI + .06); m.position.y = -.004; stand.add(m); });
  const dark = document.createElement('canvas'); dark.width = dark.height = 64; { const g = dark.getContext('2d'), f = g.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(0,0,0,.75)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); } const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dark), transparent: true, depthWrite: false })); shade.position.y = .003; stand.add(shade);
  const lamps = () => { const key = new THREE.DirectionalLight(0xfff1dc, 2.3), rim = new THREE.DirectionalLight(0x8fb2ff, 2.1); key.position.set(2.4, 3.4, 4); rim.position.set(-3.2, 2.2, -3); return [key, rim, new THREE.HemisphereLight(0xcdd8ff, 0x3a3350, .75)]; }; sc.add(...lamps());
  // where the portraits get taken
  const booth = new THREE.Scene(), eye = new THREE.PerspectiveCamera(15, 132 / 160, .1, 30), passe = makeCoat(m => m, env), snap = new Pool(new THREE.MeshStandardMaterial({ roughness: .72, metalness: 0, envMap: env, envMapIntensity: .55 }), 240), was = new THREE.Vector4(); booth.add(snap.mesh, ...lamps());
  const pool = new Pool(new THREE.MeshStandardMaterial({ roughness: .72, metalness: 0, envMap: env, envMapIntensity: .55 }), 240); sc.add(pool.mesh);

  const turn = { gun: { y: .7, x: .22, v: 0 }, you: { y: Math.PI - .5, x: 0, v: 0 } }, shelf = grp(sc, 0, 1.18, 0), spin = grp(shelf), stage = grp(sc); const coat = makeCoat(m => m, env); let tab = 'gun', piece = null, toy = null, body = null, t = 0, idle = 9, mix = 0, hop = 0, next = 0; const f = { kick: [0, 0], spin: 0, spinV: 0 }, home = new THREE.Vector3(), room = [.36, .33]; // home: puts the middle of the tool in the middle of the picture. room: how much of the picture it needs
  const junk = o => o && o.traverse(q => q.geometry?.dispose());
  return {
    // put on what's picked: { gun, look, paint, suit, skin } with the colors already looked up
    wear(g) {
      junk(piece?.g); junk(toy?.g); piece?.g.removeFromParent(); body?.g.removeFromParent();
      piece = makeGun(g.gun, g.paint); piece.g.position.set(0, 0, 0); piece.g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(piece.g), size = box.getSize(new THREE.Vector3()); box.getCenter(home).negate(); room[0] = Math.max(.36, size.z * 1.25); room[1] = Math.max(.33, size.y * 1.5); piece.g.position.copy(home); spin.add(piece.g); body?.junk?.(); body = isGoof(g.look) ? makeGoof(g.look, g.suit, { gun: g.gun, mini: false, smooth: .85, coat }) : makeBody(g.look, g.suit, g.skin, g.gun, g.paint); if (body.mini) body.mini.visible = false; stage.add(body.g); toy = makeGun(g.gun, g.paint); const big = body.big || 1.28; toy.g.scale.setScalar(big); toy.g.position.set(...toy.hold.R.at.map(v => -v * big)); if (!body.big) toy.g.position.y += .02; body.hand.add(toy.g);
    },
    show(which) { if (which !== tab) idle = 9; tab = which; },
    drag(dx, dy) { const q = turn[tab]; q.y += dx * .011; q.v = dx * .011 * 60; q.x = Math.max(-.5, Math.min(1, q.x + dy * .006)); idle = 0; },
    // the gun fires, you do a flip
    tap() { idle = 0; if (tab === 'gun') { f.kick[next] = 1; f.spinV = 26; next = 1 - next; return 'shot'; } if (!hop) { hop = .0001; return 'flip'; } },
    get next() { return next; },
    tick(dt) {
      t += dt; idle += dt; for (const q of Object.values(turn)) { if (idle > .02) { q.y += q.v * dt; q.v *= Math.exp(-3.2 * dt); } } if (idle > 2.6) turn[tab].y += dt * .32 * Math.min(1, idle - 2.6); mix += ((tab === 'you' ? 1 : 0) - mix) * (1 - Math.exp(-9 * dt));
      f.kick = f.kick.map(k => k * Math.exp(-9 * dt)); f.spinV *= Math.exp(-2.6 * dt); f.spin += f.spinV * dt; const st = { ...f, next, t }; piece.live(dt, st); toy.live(dt, { ...st, kick: [0, 0] });
      const k = Math.max(...f.kick); shelf.visible = mix < .6; spin.rotation.set(turn.gun.x, turn.gun.y, 0, 'XYZ'); spin.position.set(0, Math.sin(t * 1.3) * .004, 0); piece.g.position.z = home.z + k * .02; stand.visible = stage.visible = mix > .02;
      let up = 0, roll = 0; if (hop) { hop += dt; const q = hop / .85; if (q >= 1) hop = 0; else { up = Math.sin(Math.PI * q) * .3; roll = (q * q * (3 - 2 * q)) * Math.PI * 2; } }
      const deep = body.live({ walk: 0, go: 0, air: up ? Math.min(1, up * 4) : 0, pitch: -.05 + Math.sin(t * .8) * .03, t, h: up ? 1.6 - Math.min(.5, up) : 1.6 }); body.g.rotation.set(0, 0, 0); stage.position.set(0, up + .9 * (1 - Math.cos(roll)) , 0); stage.rotation.set(0, turn.you.y, 0); body.g.position.set(0, .9 * (Math.cos(roll) - 1) * 0, 0); if (roll) { body.g.position.y = 0; body.g.rotation.x = roll; stage.position.y = up + .9 - .9 * Math.cos(roll); body.g.position.z = -.9 * Math.sin(roll); } shade.material.opacity = 1 - Math.min(.7, up * 1.2);
      stand.rotation.y = t * .12; world.rotation.y = Math.sin(t * .02) * .06;
    },
    // somebody's portrait, painted onto a button. It gets drawn in a corner of the screen first, right before the real picture goes over it
    portrait(to, look, color, skin) {
      const b = isGoof(look) ? makeGoof(look, color, { smooth: .5, coat: passe, seed: 2 }) : makeBody(look, color, skin, 'cans', 0), W = 66, H = 80, k = R.getPixelRatio(), full = R.domElement; if (b.mini) b.mini.visible = false; b.g.rotation.y = Math.PI - .42; booth.add(b.g); b.live({ t: 1.3, pitch: .02, h: 1.6 }); booth.updateMatrixWorld(true); snap.fill(isGoof(look) ? null : b.g);
      eye.position.set(0, 1.15, 7.4); eye.lookAt(0, isGoof(look) ? .8 : .92, 0); film.plain(() => { R.getViewport(was); R.setViewport(0, 0, W, H); R.setScissor(0, 0, W, H); R.setScissorTest(true); R.setClearColor(0x2b4038); R.clear(true, true, true); R.render(booth, eye); R.setClearColor(0x24494a); R.setScissorTest(false); R.setViewport(was); });
      const g = to.getContext('2d'); g.clearRect(0, 0, to.width, to.height); g.drawImage(full, 0, full.height - H * k, W * k, H * k, 0, 0, to.width, to.height); b.g.removeFromParent(); b.junk?.();
    },
    // pad: how much of the screen the controls cover
    draw(vw, vh, pad) {
      const top = 30, W = vw - pad.right, H = vh - pad.bottom - top, tan = Math.tan(cam.fov * Math.PI / 360), fit = (w, h) => Math.max(h * vh / H, w * vh / W) / (2 * tan), far = fit(...room) * (1 - mix) + fit(1.5, 2.3) * mix; // far enough back to fit
      cam.aspect = vw / vh; cam.setViewOffset(vw, vh, pad.right / 2, (pad.bottom - top) / 2, vw, vh); cam.position.set(0, 1.2 + (1.02 - 1.2) * mix + far * .05, far); cam.lookAt(0, 1.2 + (.94 - 1.2) * mix, 0); cam.updateProjectionMatrix();
      sc.updateMatrixWorld(); pool.fill(stage.visible ? body.g : null); film.plain(() => { R.setScissorTest(false); R.setViewport(0, 0, vw, vh); R.clear(true, true, true); R.render(sc, cam); });
    }
  };
}
