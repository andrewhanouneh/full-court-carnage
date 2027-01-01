import * as T from 'three';

// Keep the rigs as articulated nodes, with no individual draw calls. Stamp
// their world matrices and colours into shared geometry once per rendered frame.
const matrix = new T.Matrix4();
const dimensions = (x, y, z) => new T.Vector3(x, y, z);
const shapes = {
  box: () => new T.BoxGeometry(),
  oval: () => new T.SphereGeometry(0.5, 12, 8),
  tube: () => new T.CylinderGeometry(0.5, 0.5, 1, 16),
  shadow: () => new T.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2),
};
const gauges = [0.016, 0.027, 0.047, 0.075, 0.108, 0.155, 0.225, 0.32, 0.48, 0.71];

class Batch {
  constructor(kit, type) {
    this.kit = kit;
    const build = shapes[type];
    this.geometry = build
      ? build()
      : new T.TorusGeometry(1, gauges[Number(type.slice(1))], 7, 32).rotateX(-Math.PI / 2);
    this.type = type;
    this.count = 0;
    this.grow(type === 'box' ? 1024 : type === 'oval' ? 512 : type === 'tube' ? 256 : 32);
  }
  grow(capacity) {
    const { kit, mesh: old } = this;
    const dark = this.type === 'shadow';
    const m = (this.mesh = new T.InstancedMesh(this.geometry, dark ? kit.shade : kit.surface, capacity));
    this.capacity = capacity;
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0, kit.white);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.receiveShadow = !dark;
    m.castShadow = kit.shadows && !dark;
    m.renderOrder = dark ? 1 : 0;
    if (old) {
      m.instanceMatrix.array.set(old.instanceMatrix.array);
      m.instanceColor.array.set(old.instanceColor.array);
      old.removeFromParent();
      old.dispose();
    }
    kit.scene.add(m);
  }
  stamp(node) {
    const n = this.count++;
    if (n >= this.capacity) this.grow(this.capacity * 2);
    matrix.copy(node.matrixWorld).scale(node.dimensions);
    this.mesh.setMatrixAt(n, matrix);
    this.mesh.setColorAt(n, node.tint);
  }
  flush() {
    const m = this.mesh,
      n = (m.count = this.count);
    m.visible = !!n;
    if (n) {
      for (const buffer of [m.instanceMatrix, m.instanceColor]) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, n * buffer.itemSize);
        buffer.needsUpdate = true;
      }
    }
    this.count = 0;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.geometry.dispose();
  }
}
function visit(node, world) {
  if (!node.visible || !node.scale.x || !node.scale.y || !node.scale.z) return;
  if (node.matrixAutoUpdate) node.updateMatrix();
  if (world) node.matrixWorld.multiplyMatrices(world, node.matrix);
  else node.matrixWorld.copy(node.matrix);
  if (node.batch) node.batch.stamp(node);
  if (node.plane) {
    node.plane.visible = true;
    node.plane.matrix.copy(node.matrixWorld);
    node.plane.matrixWorldNeedsUpdate = true;
  }
  for (const child of node.children) visit(child, node.matrixWorld);
}

export class Kit {
  constructor(scene, shadows = false) {
    this.scene = scene;
    this.shadows = shadows;
    this.surface = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: false });
    this.shade = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.32, toneMapped: false });
    this.tables = new Map();
    this.signs = [];
    this.white = new T.Color(0xffffff);
    this.root = new T.Object3D();
    this.colors = new Map();
  }
  group(parent, x = 0, y = 0, z = 0) {
    const a = new T.Object3D();
    a.position.set(x, y, z);
    (parent || this.root).add(a);
    return a;
  }
  tint(color) {
    if (!this.colors.has(color)) this.colors.set(color, new T.Color(color));
    return this.colors.get(color);
  }
  part(type, parent, color, x, y, z, w, h, d) {
    const a = this.group(parent, x, y, z);
    if (!this.tables.has(type)) this.tables.set(type, new Batch(this, type));
    a.batch = this.tables.get(type);
    a.tint = this.tint(color);
    a.dimensions = dimensions(w, h, d);
    return a;
  }
  box(...args) {
    return this.part('box', ...args);
  }
  tube(...args) {
    return this.part('tube', ...args);
  }
  oval(...args) {
    return this.part('oval', ...args);
  }
  shadow(parent, w, d) {
    return this.part('shadow', parent, '#130f32', 0, 0.069, 0, w, 1, d);
  }
  ring(parent, color, x, y, z, radius, thickness) {
    const ratio = thickness / radius;
    let gauge = 0;
    while (gauge + 1 < gauges.length && ratio > (gauges[gauge] + gauges[gauge + 1]) * 0.5) gauge++;
    return this.part('r' + gauge, parent, color, x, y, z, radius, thickness / gauges[gauge], radius);
  }
  sign(parent, text, fg, bg, x, y, z, w, h) {
    const a = this.group(parent, x, y, z);
    if (typeof document === 'undefined') return a;
    const canvas = document.createElement('canvas');
    canvas.height = 128;
    canvas.width = Math.max(128, Math.min(1536, Math.round((128 * w) / h)));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, 128);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '1000 100px Impact, "Arial Black", system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(text, canvas.width / 2, 61, canvas.width * 0.93);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    plane.matrixAutoUpdate = false;
    plane.frustumCulled = false;
    a.plane = plane;
    this.signs.push(plane);
    this.scene.add(plane);
    return a;
  }
  flush() {
    for (const p of this.signs) p.visible = false;
    visit(this.root, null);
    for (const t of this.tables.values()) t.flush();
  }
  dispose() {
    for (const p of this.signs) {
      p.material.map.dispose();
      p.material.dispose();
      p.geometry.dispose();
      p.removeFromParent();
    }
    for (const t of this.tables.values()) t.dispose();
    this.surface.dispose();
    this.shade.dispose();
    this.tables.clear();
    this.colors.clear();
    this.signs = [];
    this.root.clear();
  }
}
