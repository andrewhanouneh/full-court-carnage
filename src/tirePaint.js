import * as T from 'three';
import { Treads } from './treads.js';
import { ground } from './disasterSpace.js';

// Submit every tyre mark in a single call. Sample the exact triangles used
// to render the terrain so a skid bends with the floor as it folds or caves in.
export class TirePaint {
  constructor(scene, terrain, small) {
    const capacity = small ? 146 : 352;
    this.history = new Treads(capacity);
    this.land = terrain;
    this.position = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage);
    this.ink = new T.BufferAttribute(new Float32Array(capacity * 16), 4).setUsage(T.DynamicDrawUsage);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', this.position);
    geo.setAttribute('color', this.ink);
    const index = [];
    for (let i = 0; i < capacity * 4; i += 4) index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
    geo.setIndex(index);
    geo.setDrawRange(0, 0);
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    mat.forceSinglePass = true;
    this.mesh = new T.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    this.wheel = this.line.bind(this);
    this.rigs = [];
  }
  at(n, x, z, water) {
    const q = this.q,
      grid = this.land.cells;
    if (water) {
      this.position.setXYZ(n, x, q.tide + 0.028, z);
      return true;
    }
    const u = (x / q.size.x + 1) * 0.5 * grid.sx,
      v = (z / q.size.z + 1) * 0.5 * grid.sz;
    if (u < 0 || v < 0 || u >= grid.sx || v >= grid.sz) return false;
    const i = Math.floor(u),
      j = Math.floor(v),
      base = grid.index[j * grid.sx + i];
    if (base < 0) return false;
    let a = u - i,
      b = v - j;
    const far = a + b > 1;
    if (far) {
      a = 1 - a;
      b = 1 - b;
    }
    const origin = base + (far ? 5 : 0),
      p = this.land.geo.attributes.position.array;
    const start = 3 * origin,
      dx = 3 * (base + (far ? 1 : 2)),
      dz = 3 * (base + (far ? 2 : 1));
    const pos = this.position.array;
    for (let k = 0; k < 3; k++) {
      const h = p[start + k] * (1 - a - b) + a * p[dx + k] + b * p[dz + k];
      pos[n * 3 + k] = q.map === 3 ? h * 1.0018 : h + (k === 1 ? 0.028 : 0);
    }
    return true;
  }
  line(x, z, u, v, width, fade, water) {
    const q = this.q;
    if (fade < 0.025 || (water && !(q.tide > 0.1))) return;
    const dx = u - x,
      dz = v - z,
      l = Math.hypot(dx, dz);
    if (l < 0.004 || l > 3) return;
    const a = (width * dz) / (2 * l),
      b = (-width * dx) / (2 * l),
      n = this.n;
    if (
      !this.at(n, x - a, z - b, water) ||
      !this.at(n + 1, x + a, z + b, water) ||
      !this.at(n + 2, u - a, v - b, water) ||
      !this.at(n + 3, u + a, v + b, water)
    )
      return;
    for (let i = n; i < n + 4; i++) {
      if (water) this.ink.setXYZW(i, 0.75, 0.97, 1, fade * 0.77);
      else this.ink.setXYZW(i, 0.024, 0.012, 0.045, fade * 0.54);
    }
    this.n += 4;
  }
  draw(q, t) {
    this.q = q;
    const rigs = this.rigs;
    rigs.length = 0;
    for (const b of Object.values(q.crew)) {
      if (!b.ride || b.ghost || b.left || b.deck || !b.rig) continue;
      const w = q.map !== 3 && q.tide > 0.1 && q.tide > ground(q, b.x, b.z, t) + 0.12;
      rigs.push({
        id: b.id,
        x: b.x,
        z: b.z,
        h: b.h,
        vx: b.vx,
        vz: b.vz,
        heading: b.rig.heading ?? b.face ?? 0,
        water: w,
        width: (b.rig.frame?.[0] || 105) * 0.018,
      });
    }
    this.history.update(t, rigs);
    this.n = 0;
    if (!q.celebrate) this.history.sample(t, this.wheel);
    if (this.n) {
      this.position.needsUpdate = true;
      this.ink.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, this.n * 1.5);
    this.mesh.visible = !!this.n;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
