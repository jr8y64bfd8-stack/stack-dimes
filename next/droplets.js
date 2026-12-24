// Burn-through only. Adapt Stackday's falling offcuts to y-up world inches,
// then Will It Clear's staggered cargo landing, short bounce and spreading splat.
// Visual only: the TIG model already removed the metal that made the hole.
import * as THREE from './three.js?v=10';

const GRAVITY = 386.09, COUNT = 6;
const clamp = x => Math.max(0, Math.min(1, x));

// Height under a small splash outside the rim. The heavy drop passes through
// the hole to the bench (or the inside of the lower tube wall).
function surface(p, shape, half) {
  const z = Math.abs(p.z), x = Math.abs(p.x);
  if (shape.tube) {
    const r = shape.tube, radius = p.main ? r - shape.flat : r;
    if (x < radius) return (p.main ? -1 : 1) * Math.sqrt(radius * radius - x * x) - r;
  } else if (!p.main && x < half) {
    if (shape.key === 'corner') return Math.max(shape.floor, .12 * Math.SQRT2 - z);
    if (shape.key === 'vee') return Math.min(0, 1.303 * z - .155);
    if (z < (shape.key === 'edge' ? .12 : shape.key === 'free' ? 1.5 : 1)) return 0;
  }
  return shape.floor;
}

export class Droplets {
  constructor(scene) {
    const g = new THREE.IcosahedronGeometry(1, 1), normals = g.attributes.normal;
    const colors = [];
    for (let i = 0; i < normals.count; i++) {
      const light = .72 + .32 * normals.getY(i) + .11 * normals.getZ(i);
      colors.push(light, light, light);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = this.mesh = new THREE.InstancedMesh(g,
      new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), COUNT);
    mesh.frustumCulled = false;
    this.matrix = new THREE.Matrix4();
    this.tint = new THREE.Color();
    this.pool = Array.from({ length: COUNT }, () => ({}));
    this.clear();
    scene.add(mesh);
  }
  clear() { this.mesh.visible = false; this.mesh.count = 0; }
  spill(origin, shape, half, seed) {
    this.shape = shape;
    this.half = half;
    this.mesh.visible = true;
    this.pool.forEach((p, i) => {
      const a = seed + i * 2.4, speed = 4.7 + 2 * Math.cos(i * 3.5);
      p.age = -i * .012;
      p.main = i === 0;
      p.x = origin.x;
      p.y = origin.y;
      p.z = origin.z;
      p.vx = i ? speed * Math.cos(a) : 0;
      p.vy = i ? 9 + i * 1.7 : -1.4;
      p.vz = i ? speed * Math.sin(a) : 0;
      if (shape.turn && i) p.vz = Math.abs(p.vz) + 1; // clear the upright
      p.radius = i ? .017 + .007 * Math.cos(a) : .054;
      p.land = -1;
    });
    this.step(0);
  }
  step(dt) {
    const mesh = this.mesh;
    if (!mesh.visible) return;
    let n = 0;
    for (const p of this.pool) {
      p.age += dt;
      if (p.age < 0) continue;
      const heat = 1 - clamp(p.age / (.39 + 11 * p.radius));
      if (!heat) continue;
      // Short steps prevent a low frame rate from skipping first contact.
      let remaining = Math.min(dt, p.age);
      while (remaining > 0 && p.land < 0) {
        const h = Math.min(remaining, 1 / 240);
        remaining -= h;
        p.vy -= GRAVITY * h;
        p.y += p.vy * h;
        p.x += p.vx * h;
        p.z += p.vz * h;
        const y = surface(p, this.shape, this.half);
        if (p.vy < 0 && p.y <= y + p.radius) {
          p.y = y;
          p.land = p.age - remaining;
          p.rebound = p.main ? 0 : Math.min(.22, -p.vy * .012);
        }
      }
      const hit = p.land < 0 ? 0 : clamp((p.age - p.land) / .055);
      const bounce = hit > 0 && hit < 1 ? p.rebound * Math.sin(hit * Math.PI) : 0;
      const width = 1 + hit * .55, r = p.radius * Math.min(1, heat * 6);
      const height = r / (width * width);
      const y = p.land < 0 ? p.y : p.y + height + bounce * p.radius * 4;
      this.matrix.makeScale(r * width, height, r * width).setPosition(p.x, y, p.z);
      mesh.setMatrixAt(n, this.matrix);
      this.tint.setRGB(2 * heat, .75 * heat ** 4, .19 * heat ** 9);
      mesh.setColorAt(n++, this.tint);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
}
