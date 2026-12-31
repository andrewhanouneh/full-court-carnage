import { TirePaint } from './tirePaint.js'
import { floorPrint } from './surface.js';
import * as T from 'three';
import { group as G, shape as B } from './tour.js';
import { arenas } from './disasterData.js';
import { tau, ground, sphereAt, clamp } from './disasterSpace.js';

export const ink = '#171939',
  white = '#fff4df',
  pink = '#ff325f',
  mint = '#47ffce',
  gold = '#ffce39',
  blue = '#429bf7',
  orange = '#ff7138';
const colors = [pink, gold, blue, mint, '#9d6af1', '#ff9245'];
const globe = new T.Matrix4(),
  east = new T.Vector3(),
  north = new T.Vector3(),
  up = new T.Vector3();
export function orient(node, x, z) {
  const a = (x * Math.PI) / 50,
    b = (z * Math.PI) / 50;
  east.set(Math.cos(a), -Math.sin(a), 0);
  up.set(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b));
  north.crossVectors(east, up);
  node.quaternion.setFromRotationMatrix(globe.makeBasis(east, up, north));
}
export function place(node, q, t, a, offset = 0) {
  const y = ground(q, a.x, a.z, t) + (a.h || 0) + offset;
  if (q.map === 3) {
    node.position.fromArray(sphereAt(a.x, a.z, y));
    orient(node, a.x, a.z);
  } else {
    node.position.set(a.x, y, a.z);
    node.quaternion.identity();
  }
}
export const hoop = (p, c, x, y, z, s) => {
  const a = B(p, c, x, y, z, s, s, s, 2);
  a.rotation.x = 1.571;
  return a;
};
const hill = (p, x, y, z, w, h, c) => B(p, c, x, y, z, w, h, w, 3);
export function house(p, c, scale = 1) {
  const a = G(p);
  a.scale.setScalar(scale);
  B(a, c, 0, 1, 0, 2.8, 2, 2.35);
  for (const i of [-1, 1]) {
    B(a, ink, 0.77 * i, 2.37, 0, 1.92, 0.24, 2.95).rotation.z = -i * 0.54;
    B(a, white, 0.84 * i, 1.29, 1.19, 0.65, 0.76, 0.06);
    B(a, blue, 0.84 * i, 1.3, 1.25, 0.51, 0.61, 0.06);
  }
  B(a, ink, 0, 0.71, 1.22, 0.72, 1.44, 0.13);
  B(a, gold, 0.19, 0.72, 1.31, 0.12, 0.12, 0.1, 1);
  B(a, pink, 0.86, 2.68, -0.55, 0.46, 1.23, 0.51);
  return a;
}
function tree(p, x, z, c = '#228e74') {
  const a = G(p, x, 0, z);
  B(a, '#79495c', 0, 1.4, 0, 0.64, 2.8, 0.64);
  B(a, c, 0, 3.6, 0, 3.4, 4.65, 3.4, 1);
  B(a, '#94d866', 0.8, 4.46, 0.22, 2.48, 2.92, 2.47, 1);
}
const edgeColors = [
  '#ffecae',
  '#f66b83',
  '#ede3c7',
  '#f7c78e',
  '#ffb74c',
  '#ffe37b',
  '#eeab54',
  '#85fbff',
  '#ff5a9f',
  '#fb9278',
  '#ffbb99',
  '#ff9631',
];
function tint(q, x, z) {
  const { map: i, size: s } = q;
  const edge =
    i === 1 || i === 6 || i === 11
      ? Math.hypot(x / s.x, z / s.z) > 0.93
      : Math.abs(x) > s.x - 1.3 || Math.abs(z) > s.z - 1.3;
  const alt = (Math.floor(x / 2) + Math.floor(z / 2)) % 2 === 0;
  if (i !== 3 && edge) return edgeColors[i];
  switch (i) {
    case 0:
      return Math.min(Math.abs(x), Math.abs(z)) < 3.5
        ? '#424762'
        : Math.min(Math.abs(x), Math.abs(z)) < 5
          ? '#d9cbad'
          : alt
            ? '#74c77c'
            : '#6bbe72';
    case 1:
      return Math.abs(x) < 5 ? (alt ? '#d45173' : '#cf4b69') : Math.abs(x) > 8 ? '#9f3d64' : '#b13b62';
    case 2:
      return Math.abs(z) < 3.2
        ? '#e8d9ae'
        : x < -12
          ? alt
            ? '#84b078'
            : '#71ad73'
          : x > 12
            ? alt
              ? '#93d5ef'
              : '#acdfe2'
            : alt
              ? '#bcb0a4'
              : '#988f97';
    case 3:
      return ground(q, x, z, 0) < -0.31
        ? '#2d96ce'
        : ground(q, x, z, 0) < 0
          ? '#f5cc7e'
          : alt
            ? '#81ca75'
            : '#73be70';
    case 4:
      return Math.abs(x % 8) < 0.8 || Math.abs(z % 8) < 0.8 ? '#464865' : alt ? '#8186a9' : '#777da1';
    case 5:
      return Math.abs(x) > 4 ? '#3e3757' : Math.abs(z % 10) < 1 ? '#543447' : alt ? '#b1694f' : '#bd765b';
    case 6:
      return Math.sin(x * 1.31) * Math.cos(z * 0.88) > 0.71 ? '#ce7729' : alt ? '#f1a529' : '#f8b638';
    case 7:
      return Math.abs(x) > 19 ? (alt ? '#ffac62' : '#ffd67d') : alt ? '#277eb3' : '#278dc7';
    case 8:
      return Math.abs(Math.hypot(x, z) - 23) < 2.5 ? '#824160' : alt ? '#625292' : '#6d5b9f';
    case 9:
      return ['#4c71a9', '#845b9e', '#397b87', '#ad6178'][(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)];
    case 10:
      return Math.abs(z) > 17 ? (alt ? '#e3a16a' : '#cd8657') : alt ? '#7091b1' : '#6588a6';
    case 11:
      return Math.abs(Math.sin(Math.atan2(x, z) * 3)) < 0.12 ? '#ff974b' : alt ? '#a64449' : '#ac4d51';
  }
}
// Join the surface at every tile edge. Holes use the same heights as the physics host.
export class Terrain {
  constructor(scene, q, low = false) {
    this.scene = scene;
    this.mat = new T.MeshStandardMaterial({
      map: floorPrint(q,low),
      vertexColors: true,
      flatShading: true,
      roughness: 0.86,
      side: T.DoubleSide,
    });
    this.geo = new T.BufferGeometry();
    this.mesh = new T.Mesh(this.geo, this.mat);
    scene.add(this.mesh);
    this.mesh.frustumCulled = false;
    const { x, z } = q.size,
      pts = [],
      colors = [],
      uv = [],
      corners = [];
    const sx = Math.ceil((2 * x) / 1.45),
      sz = Math.ceil((2 * z) / 1.45);
    this.cells = { sx, sz, index: new Int32Array(sx*sz).fill(-1) };
    for (let j = 0; j < sz; j++)
      for (let i = 0; i < sx; i++) {
        const a = x * ((2 * i) / sx - 1),
          b = z * ((2 * j) / sz - 1),
          w = (2 * x) / sx,
          l = (2 * z) / sz;
        if ([1, 6, 11].includes(q.map) && Math.hypot((a + w / 2) / x, (b + l / 2) / z) > 1.01) continue;
        this.cells.index[j*sx+i]=pts.length/3;
        const c = new T.Color(tint(q, a + w / 2, b + l / 2));
        for (const [u, v] of [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          pts.push(0, 0, 0);
          colors.push(c.r, c.g, c.b);
          corners.push(a + w * u, b + l * v);
          uv.push((i+u)/sx, 1-(j+v)/sz);
        }
      }
    this.corners = corners;
    this.geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    this.geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    this.geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    this.water = new T.Mesh(
      new T.PlaneGeometry(2 * x, 2 * z),
      new T.MeshStandardMaterial({
        color: q.map === 1 ? '#ee4a63' : '#30c8ff',
        transparent: true,
        opacity: 0.46,
        roughness: 0.14,
        metalness: 0.13,
        depthWrite: false,
      }),
    );
    this.water.rotation.x = -Math.PI / 2;
    scene.add(this.water);
    this.tracks=new TirePaint(scene,this,low);
  }
  update(q, t) {
    this.water.visible = q.tide > 0.1 && q.map !== 3;
    this.water.position.y = q.tide;
    const key = [q.pits.length, q.pits.at(-1)?.x, q.fold > t, q.map === 1 ? Math.floor(t * 14) : 0].join('/');
    if (this.last === key) return this.tracks.draw(q,t);
    this.last = key;
    const a = this.geo.attributes.position;
    for (let j = 0; j < a.count; j++) {
      const x = this.corners[2 * j],
        z = this.corners[2 * j + 1],
        y = ground(q, x, z, t);
      if (q.map === 3) a.setXYZ(j, ...sphereAt(x, z, y));
      else a.setXYZ(j, x, y, z);
    }
    a.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.tracks.draw(q,t);
  }
  dispose() {
    this.geo.dispose();
    this.mat.map?.dispose();
    this.tracks.dispose();
    this.mat.dispose();
    this.water.geometry.dispose();
    this.water.material.dispose();
    this.mesh.removeFromParent();
    this.water.removeFromParent();
  }
}
// Characters and illustrated machinery are composed from the same four reusable
// shapes. Submit them in four instanced draw calls, including their joint poses.
export class Batch {
  constructor(scene) {
    this.scene = scene;
    this.cache = new Map();
    this.mat = new T.MeshStandardMaterial({
      roughness: 0.6,
      metalness: 0.08,
      emissive: '#1d1635',
      emissiveIntensity: 0.24,
    });
  }
  add(mesh) {
    const geometry = mesh.geometry;
    let bucket = this.cache.get(geometry);
    if (!bucket) {
      bucket = { objects: [] };
      this.cache.set(geometry, bucket);
    }
    bucket.objects.push(mesh);
  }
  flush(root) {
    root.updateMatrixWorld(true);
    for (const b of this.cache.values()) b.objects.length = 0;
    root.traverseVisible((mesh) => {
      if (mesh.isMesh) this.add(mesh);
    });
    for (const [geo, b] of this.cache) {
      const n = b.objects.length;
      if (!b.mesh || b.cap < n) {
        if (b.mesh) {
          this.scene.remove(b.mesh);
          b.mesh.dispose();
        }
        b.cap = 2 ** Math.ceil(Math.log2(Math.max(32, n)));
        b.mesh = new T.InstancedMesh(geo, this.mat, b.cap);
        b.mesh.frustumCulled = false;
        b.mesh.castShadow = true;
        b.mesh.receiveShadow = true;
        b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        this.scene.add(b.mesh);
      }
      const m = b.mesh;
      m.count = n;
      for (let i = 0; i < n; i++) {
        const p = b.objects[i];
        m.setMatrixAt(i, p.matrixWorld);
        m.setColorAt(i, p.material.color);
      }
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    for (const b of this.cache.values()) {
      b.mesh.removeFromParent();
      b.mesh.dispose();
    }
    this.mat.dispose();
    this.cache.clear();
  }
}

export class Scenery {
  constructor(parent, q) {
    const stage = (this.root = G(parent)),
      i = q.map,
      { x: X, z: Z } = q.size;
    const box = (...a) => B(stage, ...a),
      updates = (this.updates = []);
    const arch = (x, z, w, c, h = 5) => {
      for (const s of [-1, 1]) box(c, x + w * s, h * 0.5, z, 0.55, h, 0.68);
      box(c, x, h, z, w * 2 + 0.65, 0.76, 0.75);
      for (let n = -2; n < 3; n++)
        box(n % 2 ? white : gold, x + n * w * 0.38, h, z + 0.41, w * 0.25, 0.44, 0.12);
    };
    if (i !== 3)
      for (let n = 0; n < 36; n++) {
        const d = 61 + (n % 13),
          a = n * 2.39996;
        if (n % 2 === 0 && i !== 1 && i !== 4)
          box(white, d * Math.cos(a), 6 + (n % 8), d * Math.sin(a), 11 + (n % 3), 3, 4, 1);
      }
    switch (i) {
      case 0:
        for (const sign of [-1, 1]) {
          for (let x = -30; x <= 30; x += 7) {
            const a = G(stage, x, -0.3, sign * 34);
            house(a, colors[Math.abs(x) % 6], 2.3);
            tree(stage, x + 3, sign * 30);
          }
          for (let z = -24; z <= 24; z += 6) {
            tree(stage, sign * 31, z);
            box(white, sign * 30, 1, z, 0.35, 1.2, 5.7);
          }
          for (let n = -27; n <= 27; n += 4) {
            box(gold, n, 0.07, 0.15 * sign, 1.92, 0.08, 0.12);
            box(gold, 0.15 * sign, 0.07, n, 0.12, 0.08, 1.92);
          }
        }
        for (let n = -3; n <= 3; n++) box(white, n * 0.84, 0.08, -5, 0.53, 0.1, 2.24);
        break;
      case 1: {
        for (let j = -42; j < 43; j += 6) {
          for (const sign of [-1, 1]) {
            const spine = G(stage, sign * (18 - Math.abs(j) * 0.129), 0.8, j);
            for (let k = 0; k < 5; k++)
              B(spine, '#ffdbad', sign * Math.sin(k * 0.75) * 2, k * 1.76, 0, 2.35, 2.66, 1.64, 1);
            B(spine, '#f58ca0', 0, -0.8, 0, 4.4, 5.5, 6.8, 1);
          }
        }
        const heart = G(stage, 0, 6, -34);
        for (const s of [-1, 1]) B(heart, '#ff375b', s * 1.48, 0, 0, 5, 7.3, 4.9, 1).rotation.z = -s * 0.51;
        updates.push((t) => heart.scale.setScalar(1 + 0.09 * Math.cos(t * 6)));
        for (let j = -4; j <= 4; j++) box(white, j * 1.54, 2, -40, 1.7, 4.2, 1.75, 3);
        break;
      }
      case 2:
        for (let x = -40; x <= 40; x += 8) {
          const c = x < -12 ? '#87d72d' : x > 12 ? '#4ff7f3' : gold;
          for (const z of [-23, 23]) {
            box(ink, x, 3.75, z, 7.75, 7.5, 1.5);
            box(c, x, 6.65, z, 7, 0.65, 1.74);
          }
          if (x % 16 === 0) arch(x, -18, 3, c);
          if (x < -12) {
            tree(stage, x, 16);
            box('#ec4c37', x, 2, -16, 4, 4, 4, 1);
            box('#508343', x, 4.1, -16, 0.43, 1.28, 0.41);
          } else if (x > 12)
            for (let y = 1; y < 6; y += 2) box('#d4ffff', x, y, 18, 2.1, 2.1, 2.1).rotation.y = y;
          else
            for (const s of [-1, 1]) {
              box('#ac827c', x, 3.5, s * 20, 4.5, 7, 3.5);
              hill(stage, x, 20 * s + 0, 8.1, 5, 2.4, '#65372a');
            }
        }
        for (let j = -2; j <= 2; j++) box(white, j * 17, 9, -21, 13, 0.25, 1.86);
        break;
      case 3:
        for (let n = 0; n < 74; n++) {
          const a = n * 2.4;
          box(
            n % 5 ? white : gold,
            64 * Math.cos(a),
            40 * Math.sin(n * 2.9),
            64 * Math.sin(a),
            0.4,
            0.4,
            0.4,
            1,
          );
        }
        for (let j = 0; j < 5; j++) {
          const m = G(stage);
          B(m, colors[j], 28 + j * 1.3, 0, 0, 2 + j, 2 + j, 2 + j, 1);
          B(m, white, 28 + j * 1.3, 0, 0, 4 + j, 4 + j, 0.48, 2).rotation.x = 0.85;
          updates.push((t) => {
            m.rotation.y = t * (0.05 + j * 0.03) + j * 2;
            m.rotation.z = j;
          });
        }
        break;
      case 4:
        for (let n = 0; n < 24; n++) {
          const a = n * 2.4,
            d = 33 + (n % 6) * 3,
            h = 20 + (n % 12) * 3;
          const tower = G(stage, Math.cos(a) * d, h / 2 - 33, Math.sin(a) * d);
          B(tower, n % 2 ? '#765789' : '#544573', 0, 0, 0, 7, h, 7);
          for (let y = 0; y < h; y += 4) B(tower, n % 3 ? gold : '#ff8766', 0, y - h / 2, 0, 7.2, 1, 7.2);
          updates.push((t, q) => {
            tower.position.y = h / 2 - 42 + ((151 - q.floorNo + 5 * n) % 28);
          });
        }
        for (let x = -16; x < 17; x += 8)
          for (const s of [-1, 1]) {
            box(orange, x, 3, s * 16, 0.82, 6, 0.84);
            box(gold, x, 5.6, s * 16, 7.94, 0.48, 0.59);
          }
        break;
      case 5: {
        box('#d4875f', 0, -4, 0, 160, 1, 175);
        for (let j = -70; j < 71; j += 5)
          for (const s of [-1, 1]) {
            box(ink, s * 4, -0.13, j, 0.36, 0.56, 5);
            box(gold, s * 3.62, 0.11, j, 0.11, 0.09, 4.5);
            box('#563858', s * 15, -2.9, j, 9, 0.34, 1.25);
            box(steel, s * 13, -2.4, j, 0.39, 0.28, 5);
            box(steel, s * 17, -2.4, j, 0.39, 0.28, 5);
            const post = G(stage, s * (26 + (Math.abs(j) % 8)), -4, j);
            B(post, '#539267', 0, 2.4, 0, 1, 5, 1);
            B(post, '#539267', 0.8, 3.4, 0, 1.1, 0.8, 0.8);
            updates.push((t) => (post.position.z = wrapZ(j + t * 18, 72)));
          }
        const train = G(stage);
        for (let j = 0; j < 10; j++) {
          B(train, j ? blue : pink, 0, 0.23, -j * 10, 6, 4.2, 9.5);
          B(train, ink, 0, 1.3, -j * 10, 6.2, 1.3, 9.25);
          B(train, gold, 0, 2.5, -j * 10, 6.3, 0.31, 9.64);
        }
        updates.push((t, q) => {
          train.position.x = q.tracks ? 15 : -15;
          train.position.z = wrapZ(t * 7 + 20, 120);
        });
        break;
      }
      case 6:
        for (let n = 0; n < 27; n++) {
          const a = n * 2.4;
          const m = G(stage, 38 * Math.cos(a), -0.6, 38 * Math.sin(a));
          m.rotation.y = a;
          B(m, n % 2 ? gold : '#ffa738', 0, 0, 0, 6, 6 + (n % 7), 5);
          for (let j = 0; j < 3; j++) B(m, '#bd6429', j * 1.57 - 1.4, 3 + (n % 7) / 2, 0, 1.2, 0.34, 1.6, 1);
        }
        box('#67bfde', -16, 20, -41, 23, 23, 23, 1);
        box('#a4db72', -16, 21, -32, 11, 10, 6, 1);
        break;
      case 7:
        for (let x = -33; x <= 33; x += 11)
          for (const s of [-1, 1]) {
            box('#133658', x, 4, 29 * s, 10.8, 10, 2);
            box(colors[Math.abs(x) % 5], x, 7.8, s * 27.7, 9.6, 1.4, 0.5);
            for (const j of [-1, 1]) box('#63dce9', x + j * 2.1, 4, s * 27.8, 3.8, 4, 0.47);
          }
        for (const s of [-1, 1]) {
          for (let j = 0; j < 11; j++) box(steel, s * (10 + j), 0.46 * j, 0, 1.04, 0.55, 5);
          const fish = G(stage, 0, 1.2, s * 9);
          B(fish, orange, 0, 0, 0, 3.2, 1.5, 1.12, 1);
          B(fish, white, -1.8, 0, 0, 1, 1.5, 0.33, 3).rotation.z = 1.57;
          B(fish, ink, 1, 0.36, 0.38, 0.29, 0.29, 0.29, 1);
          updates.push((t) => {
            fish.position.x = 15 * Math.cos(t * 0.8 + s);
            fish.rotation.y = Math.sin(t * 0.8 + s) > 0 ? Math.PI : 0;
          });
        }
        break;
      case 8: {
        const wheel = G(stage, -13, 12, -31);
        B(wheel, gold, 0, 0, 0, 21, 21, 2, 2);
        for (let n = 0; n < 12; n++) {
          const a = (n * Math.PI) / 6;
          B(wheel, white, 0, 0, 0, 20, 0.18, 0.24).rotation.z = a;
          const cab = G(wheel, 10.5 * Math.cos(a), 10.5 * Math.sin(a), 0.55);
          B(cab, colors[n % 6], 0, -0.51, 0, 2.7, 1.7, 1.8);
          updates.push((t) => (cab.rotation.z = -t * 0.36));
        }
        updates.push((t) => (wheel.rotation.z = t * 0.36));
        break;
      }
      case 9:
        for (let x = -24; x <= 24; x += 6)
          for (const s of [-1, 1]) {
            box(white, x, 4, s * 27, 1.3, 8, 1.28);
            box(gold, x, 8, s * 27, 1.8, 0.51, 1.85);
            box('#c99288', x, 9, s * 27, 6.1, 1.53, 2);
          }
        for (let j = 0; j < 4; j++) {
          const a = G(stage, (j & 1 ? 1 : -1) * 14, 5, j >= 2 ? 14 : -14);
          B(a, mint, 0, 0, 0, 0.54, 4, 0.54);
          B(a, white, 0, 2.7, 0, 1.95, 2.5, 1.95, 3);
          updates.push((t, q) => {
            a.rotation.z = (q.zones[j] * Math.PI) / 2;
            a.position.y = 5 + Math.sin(t + j);
          });
        }
        break;
      case 10: {
        box('#6d456d', 0, 8, -32, 95, 16, 2);
        box('#c8d5ef', -12, 10, -30, 15, 12, 1);
        for (let j = -40; j < 41; j += 10) {
          box('#9b5785', j, 8, -30, 0.83, 16, 1);
        }
        box('#694451', 21, 3, -21, 27, 7, 13);
        box('#fff5dd', 21, 8, -21, 27, 3, 13);
        box('#f2687a', 25, 9, -21, 20, 3, 13);
        const fan = G(stage, 0, 16, -4);
        for (let n = 0; n < 3; n++) {
          const p = G(fan);
          p.rotation.y = (tau * n) / 3;
          B(p, ink, 5, 0, 0, 10, 0.38, 2.1);
        }
        updates.push((t, q) => (fan.rotation.y = t * (q.fan ? 3 : 0.45)));
        break;
      }
      case 11:
        for (let n = 0; n < 22; n++) {
          const a = (n * tau) / 22;
          hill(stage, 31 * Math.sin(a), 31 * Math.cos(a), 1, 6, 5 + (n % 7), n % 2 ? '#e69357' : '#fbc160');
        }
        for (let n = 0; n < 6; n++) {
          const claw = G(stage);
          hill(claw, 0, 0, 0, 2.4, 7, white);
          updates.push((t, q) => {
            const a = (n * Math.PI) / 3 - q.fissure / 3;
            claw.position.set(
              13 * Math.sin(a),
              1 + Math.min(q.fissure * 2, 3) + Math.sin(t * 2 + n),
              13 * Math.cos(a),
            );
          });
        }
        break;
    }
  }
  tick(t, q) {
    for (const fn of this.updates) fn(t, q);
  }
}
const steel = '#7996aa',
  wrapZ = (v, r) => ((((v + r) % (2 * r)) + 2 * r) % (2 * r)) - r;
