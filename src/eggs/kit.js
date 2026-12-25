// Toy-film toolkit: materials, sculpted geometry, noodle limbs, humans, skies, particles, camera director.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PI = Math.PI, TAU = PI * 2;
export const { sin, cos, abs, min, max, floor, sqrt, pow, hypot, exp } = Math;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeOut = k => 1 - pow(1 - clamp(k), 3);
export const easeIn = k => pow(clamp(k), 3);
export const back = k => { k = clamp(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
export const win = (t, a, b, f = 0.35) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
export const bump = (t, c, w) => exp(-(((t - c) / w) ** 2));
export function rng(seed = 1) { let a = seed * 7919 + 13; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - floor(n); };
export function noise(x, y = 0, z = 0) {
  const xi = floor(x), yi = floor(y), zi = floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = lerp;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}
export const fbm = (x, y, z = 0, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };

// ---------- materials (cached per session, merged by class in bake()) ----------
const CLS = {
  cloth: () => new THREE.MeshPhysicalMaterial({ roughness: .82, sheen: .32, sheenRoughness: .45, sheenColor: new THREE.Color(.55, .5, .5) }),
  matte: () => new THREE.MeshStandardMaterial({ roughness: .9 }),
  skin: () => new THREE.MeshPhysicalMaterial({ roughness: .52, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(1, .45, .3), clearcoat: .12, clearcoatRoughness: .5 }),
  gloss: () => new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8, clearcoatRoughness: .15 }),
  satin: () => new THREE.MeshStandardMaterial({ roughness: .48 }),
  metal: () => new THREE.MeshStandardMaterial({ roughness: .24, metalness: 1 }),
  brushed: () => new THREE.MeshStandardMaterial({ roughness: .45, metalness: .9 }),
  glow: () => new THREE.MeshBasicMaterial({}),
};
let cache = new Map();
export function resetMaterials() { cache = new Map(); }
export function mat(cls, color = '#fff', k = 1, extra) {
  const key = cls + color + k;
  if (!extra && cache.has(key)) return cache.get(key);
  const m = CLS[cls](); m.color.set(color); if (k !== 1) m.color.multiplyScalar(k);
  m.userData.cls = cls;
  if (extra) { Object.assign(m, extra); m.userData.cls = null; } else cache.set(key, m);
  return m;
}
export const cloth = (c, e) => mat('cloth', c, 1, e), skin = (c, e) => mat('skin', c, 1, e), gloss = (c, e) => mat('gloss', c, 1, e),
  matte = (c, e) => mat('matte', c, 1, e), metal = (c, e) => mat('metal', c, 1, e), satin = (c, e) => mat('satin', c, 1, e),
  brushed = (c, e) => mat('brushed', c, 1, e), glow = (c, k = 2) => mat('glow', c, k);
const vcMat = cls => { const key = 'vc:' + cls; if (!cache.has(key)) { const m = CLS[cls](); m.vertexColors = true; cache.set(key, m); } return cache.get(key); };

// ---------- mesh helpers ----------
export function mesh(geo, m, p, r, s) {
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true;
  if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s);
  return o;
}
export const group = (p, r, ...kids) => { const g = new THREE.Group(); if (p) g.position.set(...p); if (r) g.rotation.set(...r); kids.length && g.add(...kids); return g; };
export const dyn = o => { o.userData.dyn = true; return o; };
export const ball = (r, m, p, s, rot) => mesh(new THREE.SphereGeometry(r, r > .2 ? 32 : r < .05 ? 14 : 20, r > .2 ? 24 : r < .05 ? 10 : 14), m, p, rot, s);
export const cap = (r, l, m, p, rot, s) => mesh(new THREE.CapsuleGeometry(r, l, 8, 18), m, p, rot, s);
export const box = (w, h, d, r, m, p, rot) => mesh(new RoundedBoxGeometry(w, h, d, 4, min(r, w / 2.01, h / 2.01, d / 2.01)), m, p, rot);
export const cyl = (r0, r1, h, m, p, rot, seg = 32) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, p, rot);
export const torus = (R, r, m, p, rot, arc = TAU, s) => mesh(new THREE.TorusGeometry(R, r, 12, 48, arc), m, p, rot, s);
export const disc = (r, m, p, rot) => mesh(new THREE.CircleGeometry(r, 48), m, p, rot);
export function profile(pts, n = 36) { const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))); const o = c.getPoints(n); o.forEach(p => p.x = max(p.x, 0)); return o; }
export function latheGeo(pts, { n = 36, seg = 40, start = 0, len = TAU, sharp } = {}) { return new THREE.LatheGeometry(sharp ? pts.map(p => new THREE.Vector2(p[0], p[1])) : profile(pts, n), seg, start, len); }
export const lathe = (pts, m, p, rot, o) => mesh(latheGeo(pts, o), m, p, rot);
// torso shell: lathe squashed in depth, with a forward belly
export function torsoGeo(pts, { depth = .72, belly = 0, bellyY = .12, bellyW = .16, open = 0, back = 0, seg = 48 } = {}) {
  const g = latheGeo(pts, { seg, start: open, len: TAU - open * 2 }), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i) * depth; const r = hypot(x, z) + 1e-6;
    if (z > 0 && belly) z += belly * bump(y, bellyY, bellyW) * pow(max(z, 0) / r, .8) * min(1, r / .08);
    if (z < 0 && back) z -= back * bump(y, .38, .16) * (-z / r);
    P.setXYZ(i, x, y, z);
  }
  fixNormals(g); return g;
}
export function fixNormals(g) { // recompute normals and weld the uv seam
  g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, map = new Map();
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; (map.get(k) || map.set(k, []).get(k)).push(i); }
  for (const a of map.values()) if (a.length > 1) { let x = 0, y = 0, z = 0; for (const i of a) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const l = hypot(x, y, z) || 1; for (const i of a) N.setXYZ(i, x / l, y / l, z / l); }
  return g;
}
// sculpt a sphere: bumps = [x,y,z,amp,width] (mirrored if x != 0 and no 6th arg)
export function blob([sx, sy, sz], bumps = [], fn, w = 48, h = 36) {
  const g = new THREE.SphereGeometry(1, w, h), P = g.attributes.position, v = V();
  const all = []; for (const b of bumps) { all.push(b); if (b[0] && !b[5]) all.push([-b[0], ...b.slice(1)]); }
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); let r = 1; for (const [x, y, z, a, s] of all) r += a * exp(-((v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2) / (s * s));
    const q = v.clone().multiplyScalar(r); q.set(q.x * sx, q.y * sy, q.z * sz); fn && fn(q, v); P.setXYZ(i, q.x, q.y, q.z);
  }
  return fixNormals(g);
}
export function sculpt(g, fn) { const P = g.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); fn(v, i); P.setXYZ(i, v.x, v.y, v.z); } return fixNormals(g); }

// tapered smooth tube through points with rounded ends. rad: number | [r...] | fn(s)
const radFn = rad => typeof rad === 'function' ? rad : Array.isArray(rad) ? s => { const x = s * (rad.length - 1), i = min(floor(x), rad.length - 2); const k = x - i; return lerp(rad[i], rad[i + 1], k * k * (3 - 2 * k)); } : () => rad;
export class Noodle {
  constructor(m, rad, { seg = 20, rs = 12, flat = 1, round = true, rough } = {}) {
    this.rough = rough; this.seg = seg; this.rs = rs; this.rad = radFn(rad); this.flat = flat; this.round = round;
    const g = this.geo = new THREE.BufferGeometry(), n = (seg + 1) * (rs + 1);
    this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); const uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; uv[k * 2] = j / rs; uv[k * 2 + 1] = i / seg; if (i < seg && j < rs) idx.push(k, k + 1, k + rs + 1, k + 1, k + rs + 2, k + rs + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = mesh(g, m); this.mesh.frustumCulled = false; this.mesh.userData.dyn = true;
    this.pts = Array.from({ length: seg + 1 }, () => V());
  }
  set(ctrl) { new THREE.CatmullRomCurve3(ctrl, false, 'centripetal').getPoints(this.seg).forEach((p, i) => this.pts[i].copy(p)); this.sweep(); return this; }
  sweep(n0) {
    const { pts, seg, rs, P, N } = this, T = V(), A = (n0 ? n0.clone() : V(1, 0, 0)), B = V();
    for (let i = 0; i <= seg; i++) {
      T.subVectors(pts[min(i + 1, seg)], pts[max(i - 1, 0)]).normalize(); if (!isFinite(T.x) || T.lengthSq() < .5) T.set(0, 1, 0);
      A.addScaledVector(T, -A.dot(T)); if (A.lengthSq() < 1e-4) A.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); A.normalize(); B.crossVectors(T, A);
      const s = i / seg; let r = this.rad(s), nT = 0; if (this.round) { const e = (this.round === 'start' ? s : min(s, 1 - s)) * seg; if (e < 2) { const q = 1 - e / 2; r *= sqrt(max(0.0001, 1 - q * q)); nT = (s < .5 ? -1 : 1) * q; } }
      for (let j = 0; j <= rs; j++) {
        const a = j / rs * TAU, c = cos(a), d = sin(a) * this.flat, k = (i * (rs + 1) + j) * 3, p = pts[i];
        const rr = this.rough ? r * this.rough(i, j % rs, s) : r, nx = A.x * c + B.x * d, ny = A.y * c + B.y * d, nz = A.z * c + B.z * d;
        P[k] = p.x + nx * rr; P[k + 1] = p.y + ny * rr; P[k + 2] = p.z + nz * rr;
        const w = sqrt(1 - nT * nT * .98); N[k] = nx * w + T.x * nT; N[k + 1] = ny * w + T.y * nT; N[k + 2] = nz * w + T.z * nT;
      }
    }
    if (this.rough) this.geo.computeVertexNormals();
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
export function tube(ctrl, rad, m, o = {}) { const n = new Noodle(m, rad, { seg: 24, rs: 10, ...o }); n.set(ctrl.map(p => p.isVector3 ? p : V(...p))); n.mesh.userData.dyn = false; n.mesh.frustumCulled = true; return n.mesh; }

// two-bone limb with a soft bend, solved in its parent's space
const _d = V(), _p = V(), _e = V(), _n = V(), _a = V(), _b = V();
export class Limb extends Noodle {
  constructor(m, l1, l2, rad, o = {}) { super(m, rad, { seg: 18, rs: 12, round: 'start', ...o }); this.l1 = l1; this.l2 = l2; this.elbow = V(); this.dir = V(); this.soft = o.soft ?? .38; }
  solve(a, b, pole) {
    let { l1, l2 } = this; _d.subVectors(b, a); let d = _d.length() || .001; _d.divideScalar(d);
    const L = l1 + l2; if (d > L * .995) { const k = d / (L * .995); l1 *= k; l2 *= k; } d = max(d, abs(l1 - l2) + .01);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - x * x));
    _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-5) _p.set(.01, 0, 1); _p.normalize();
    const e = this.elbow.copy(a).addScaledVector(_d, x).addScaledVector(_p, h); _n.crossVectors(_d, _p).normalize();
    this.dir.subVectors(b, e).normalize(); const c = this.soft; _a.lerpVectors(e, a, c); _b.lerpVectors(e, b, c);
    for (let i = 0; i <= this.seg; i++) {
      const s = i / this.seg, p = this.pts[i];
      if (s < .33) p.lerpVectors(a, _a, s / .33); else if (s > .67) p.lerpVectors(_b, b, (s - .67) / .33);
      else { const k = (s - .33) / .34, q = 1 - k; p.set(0, 0, 0).addScaledVector(_a, q * q).addScaledVector(e, 2 * q * k).addScaledVector(_b, k * k); }
    }
    this.sweep(_n);
  }
}

// merge rigid children: plain materials of one class become a single vertex-coloured mesh
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), kill = [];
  const walk = o => {
    if (o !== g && o.userData.dyn) return; for (const c of o.children) walk(c);
    if (!o.isMesh || o.isInstancedMesh || o === g || o.userData.keep) return;
    const cls = o.material.userData.cls, key = cls || o.material.uuid;
    let q = o.geometry; q = q.index ? q.clone() : (() => { const c = q.clone(); c.setIndex([...Array(q.attributes.position.count).keys()]); return c; })();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', ...(cls ? [] : ['color'])].includes(k)) q.deleteAttribute(k);
    q.morphAttributes = {}; q.clearGroups();
    const n = q.attributes.position.count; if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!q.attributes.normal) q.computeVertexNormals();
    const M = inv.clone().multiply(o.matrixWorld); q.applyMatrix4(M);
    if (M.determinant() < 0) { const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const s = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = s; } }
    if (cls) { const c = new Float32Array(n * 3), k = o.material.color; for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    if (!by.has(key)) by.set(key, { m: cls ? vcMat(cls) : o.material, a: [], cast: false }); const e = by.get(key); e.a.push(q); e.cast ||= o.castShadow; kill.push(o);
  };
  walk(g); kill.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
  for (const { m, a, cast } of by.values()) { const r = mesh(a.length > 1 ? mergeGeometries(a) : a[0], m); r.castShadow = cast; g.add(r); }
  const prune = o => { for (const c of [...o.children]) { if (!c.userData.dyn) prune(c); if (c.isGroup && !c.children.length && !c.userData.dyn && !c.userData.keep) o.remove(c); } }; prune(g);
  return g;
}
export function instanced(geo, m, list, { shadow = false } = {}) { // list of [x,y,z, ry=0, s=1, color?]
  const o = new THREE.InstancedMesh(geo, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color();
  list.forEach((p, i) => { E.set(p[6] || 0, p[3] || 0, p[7] || 0); Q.setFromEuler(E); const s = p[4] ?? 1; M.compose(V(p[0], p[1], p[2]), Q, Array.isArray(s) ? V(...s) : V(s, s, s)); o.setMatrixAt(i, M); if (p[5]) o.setColorAt(i, c.set(p[5])); });
  o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; return o;
}
export function freeze(g) { g.traverse(o => { if (o !== g) o.userData.dyn = false; }); return bake(g); } // rigidify a posed character
export const floorMat = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: .5, specularIntensity: .22, envMapIntensity: .7, ...o });
export function mergeAll(o) { const g = new THREE.Group(); g.add(o); bake(g); return g.children[0]; } // single class -> single mesh

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
export const FONT = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
export function sign(text, { w = 1, h = .5, bg = '#fff', fg = '#111', px = 256, size = .6, font = FONT, border, emissive = 0, lines, weight = 900, side = THREE.FrontSide, round = 0 } = {}) {
  const L = lines || String(text).split('\n');
  const tex = canvasTex(round_(px * w / h), px, (g, W, H) => {
    if (bg) { g.fillStyle = bg; if (round) { g.beginPath(); g.roundRect(0, 0, W, H, round * H); g.fill(); } else g.fillRect(0, 0, W, H); }
    if (border) { g.strokeStyle = border; g.lineWidth = H * .05; g.strokeRect(H * .05, H * .05, W - H * .1, H - H * .1); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = H * size / L.length; g.font = `${weight} ${s}px ${font}`;
    const mw = max(...L.map(l => g.measureText(l).width)); if (mw > W * .9) { s *= W * .9 / mw; g.font = `${weight} ${s}px ${font}`; }
    L.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * s * 1.15 + s * .04));
  });
  const m = emissive ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(emissive, emissive, emissive), transparent: !bg || !!round, side }) : new THREE.MeshStandardMaterial({ map: tex, roughness: .7, transparent: !bg || !!round, side });
  const o = mesh(new THREE.PlaneGeometry(w, h), m); o.castShadow = !!bg; return o;
}
const round_ = Math.round;
export const stripes = (a, b, n = 6, repeat) => canvasTex(16, 128, (g, W, H) => { for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * H / n / 2, W, H / n / 2 + 1); } }, { repeat });
export const dots = (bg, fg, repeat = [4, 3], r = .2) => canvasTex(128, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = fg; for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, r * 128, 0, TAU); g.fill(); } }, { repeat });
export const clothMap = (map, e) => { const m = CLS.cloth(); m.map = map; m.userData.cls = null; e && Object.assign(m, e); return m; };
export const gradeTex = (...stops) => canvasTex(4, 256, (g) => { const G = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(0, 0, 4, 256); });

// ---------- faces ----------
const vc = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export function eyeballGeo(r, iris = '#4a6b8a', { white = '#fbf7f0', irisA = .56, pupilA = .28, slit } = {}) {
  const c = (rr, a, col, sc = 1) => { const g = new THREE.SphereGeometry(rr, 24, 6, 0, TAU, 0, a); g.scale(sc, 1, 1); g.rotateX(PI / 2); return vc(g, col); };
  const dark = '#' + new THREE.Color(iris).multiplyScalar(.35).getHexString();
  const hl = new THREE.SphereGeometry(r * .13, 10, 8); hl.translate(r * .3, r * .36, r * .9); 
  return mergeGeometries([vc(new THREE.SphereGeometry(r, 24, 18), white), c(r * 1.008, irisA * 1.12, dark), c(r * 1.016, irisA, iris), c(r * 1.024, pupilA, '#050508', slit ? .35 : 1)].concat(hl ? [vc(hl, '#ffffff')] : []));
}
let eyeMat; const getEyeMat = () => { const k = 'eye'; if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1, clearcoatRoughness: .04 })); return cache.get(k); };
// pair of eyes with lids. returns {group, look(x,y), blink(k 0 open..1 shut), squint(k)}
export function makeEyes({ r = .03, gap = .1, iris, lid = '#e8b48f', lidMat, toe = .1, open = .8, glowK = 0, single, lash, ...rest } = {}) {
  const g = dyn(group()), balls = [], tops = [], bots = [], L = lidMat || skin(lid), eg = eyeballGeo(r, iris, rest);
  const hemi = new THREE.SphereGeometry(r * 1.09, 22, 9, 0, TAU, 0, PI / 2);
  const em = glowK ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, emissive: new THREE.Color(rest.white || iris).multiplyScalar(glowK) }) : getEyeMat();
  for (const s of single ? [0] : [1, -1]) {
    const e = group([s * gap / 2, 0, 0], [0, s * toe, 0]); const b = mesh(eg, em); b.castShadow = false;
    const T = group(null, null, mesh(hemi, L)), B = group(null, null, mesh(hemi, L, null, [PI, 0, 0]));
    if (lash) T.add(torus(r * 1.09, r * .09, matte(lash), null, [PI / 2, 0, 0]));
    T.children[0].castShadow = B.children[0].castShadow = false; if (lash) bake(T); e.add(b, T, B); g.add(e); balls.push(b); tops.push(T); bots.push(B);
  }
  const E = { group: g, balls, open, _b: 0, _s: 0, tilt: 0,
    look(x, y) { balls.forEach(b => b.rotation.set(-y, x, 0)); return E; },
    lids(b = E._b, s = E._s) { E._b = b; E._s = s; tops.forEach((q, i) => { q.rotation.set(lerp(-open, .12, b), 0, (i ? -1 : 1) * E.tilt); }); bots.forEach(q => q.rotation.x = lerp(1.0, .05, max(s * .75, b * .5))); return E; },
    auto(t, seed = 0, base = 0, sq = 0) { const p = (t * .31 + seed * .37) % 1; const b = p < .035 ? sin(p / .035 * PI) : 0; return E.lids(max(base, b), sq); } };
  return E.lids(0, 0);
}
const dee = v => { if (v.y > 0) v.y *= .32; };
export function makeMouth({ w = .05, d = .02, lip = '#b8604f', teeth = 1, tongue = '#d9626b', closed = '#7a3a34', curve = 1, fang } = {}) {
  const g = dyn(group()), op = dyn(group()), k = .6;
  op.add(mesh(sculpt(new THREE.SphereGeometry(1, 28, 20), dee), matte('#2a0b10'), null, null, [w, w * k * 2, d]));
  if (lip) op.add(mesh(sculpt(new THREE.TorusGeometry(1, .11, 10, 36), dee), satin(lip), [0, 0, d * .35], null, [w, w * k * 2, w * .7]));
  if (teeth) { const T = mesh(sculpt(new THREE.SphereGeometry(1, 24, 16), v => { v.y = v.y > 0 ? v.y * .25 : v.y * .28; }), satin('#fffaf0'), [0, w * .1, d * .22], null, [w * .84, w * k * 2, d * .95]); op.add(T); }
  if (fang) for (let i = -2; i <= 2; i++) op.add(mesh(new THREE.ConeGeometry(w * .17, w * .7, 8), gloss('#fff6d8'), [i * w * .33, -w * .28, d * .8], [PI, 0, 0]));
  op.add(ball(1, satin(tongue), [0, -w * .8, d * .42], [w * .55, w * .36, d * .8]));
  bake(op); const a = 1.0; const sm = dyn(torus(w * 1.15, w * .085, satin(closed), [0, w * .75 * curve, d * .6], [0, 0, -PI / 2 - a], a * 2)); if (curve < 0) sm.rotation.z += PI, sm.position.y = -w * 1.6; sm.castShadow = false;
  g.add(op, sm); op.visible = false;
  return { group: g, smile: sm, set(open, wide = 1) { op.visible = open > .06; sm.visible = !op.visible; op.scale.set(wide * (1 - open * .12), max(open, .05), 1); return this; } };
}

// ---------- humans ----------
export function handGeo(pose = 'relaxed') { // points down -y, palm toward -x (left hand). ~0.17 long
  const m = new THREE.MeshBasicMaterial(), g = group(); const c = { relaxed: .45, open: .08, fist: 1.5, hold: .95, point: 1.5 }[pose] ?? .3;
  g.add(mesh(blob([.02, .046, .04], [], null, 20, 16), m, [0, -.045, 0]));
  for (let i = 0; i < 4; i++) {
    const z = .028 - i * .0185, a = pose === 'point' && i === 0 ? .03 : c, sp = pose === 'open' ? (1.5 - i) * .16 : 0, L = [.032, .036, .034, .026][i];
    const p0 = V(0, -.078 + abs(i - 1.2) * .003, z), p1 = V(-sin(a) * L, -cos(a) * L, sin(sp) * L).add(p0), p2 = V(-sin(a * 1.9) * L, -cos(a * 1.9) * L, sin(sp) * L).add(p1);
    g.add(tube([p0, p1, p2], [.0105, .0098, .0085], m, { seg: 8, rs: 8 }));
  }
  const ta = pose === 'open' ? 1 : .45; g.add(tube([[-.004, -.02, .022], [-.014, -.045, .022 + .03 * ta], [-.02 - c * .006, -.066 - ta * .004, .024 + .04 * ta]], [.013, .012, .009], m, { seg: 8, rs: 8 }));
  bake(g); return g.children[0].geometry;
}
const handCache = {}; const getHand = p => (handCache[p] ||= handGeo(p));
export function shoeGeo(L = .27, W = .1, H = .1, toe = 0) {
  return blob([W / 2, H / 2, L / 2], [], (q, v) => { if (v.y < 0) q.y = max(q.y, -H * .36); const f = smooth(-.1, 1, v.z); if (v.y > 0) q.y *= 1 - f * .45 + toe * f; q.x *= 1 + f * .12 + toe * f * .35; }, 28, 20);
}
export const soleGeo = (L, W, h, toe = 0) => { const g = shoeGeo(L * 1.03, W * 1.07, .1, toe); return sculpt(g, v => { v.y = clamp(v.y * 3, -.5, .5) * h; const k = 1.05; v.x *= k; }); };
export function makeHuman(o = {}) {
  const D = { hip: .9, chest: .06, neck: .5, sh: .185, shY: .42, legW: .085, ua: .27, la: .25, ul: .43, ll: .42, armR: [.052, .046, .034], legR: [.085, .066, .05], hand: 1, foot: 1, footW: .1, ...o.dims };
  const r = { D, root: group(), hips: dyn(group([0, D.hip, 0])), chest: dyn(group([0, D.chest, 0])), neck: dyn(group([0, D.neck, 0])), head: dyn(group()), jig: [] };
  r.root.add(r.hips); r.hips.add(r.chest); r.chest.add(r.neck); r.neck.add(r.head);
  const sk = o.skinMat || skin(o.skin || '#e8b48f'), sleeve = o.sleeve || cloth('#ddd'), pants = o.pants || cloth('#445'); r.skin = sk;
  r.aL = new Limb(sleeve, D.ua, D.la, D.armR, o.limb); r.aR = new Limb(sleeve, D.ua, D.la, D.armR, o.limb); r.lL = new Limb(pants, D.ul, D.ll, D.legR, o.limb); r.lR = new Limb(pants, D.ul, D.ll, D.legR, o.limb);
  r.root.add(r.aL.mesh, r.aR.mesh, r.lL.mesh, r.lR.mesh);
  r.hL = V(.25, -.02, .08); r.hR = V(-.25, -.02, .08); r.fL = V(.1, .08, 0); r.fR = V(-.1, .08, 0); r.mL = r.mR = 'chest';
  r.pL = V(.5, -.35, -.8); r.pR = V(-.5, -.35, -.8); r.kL = V(.15, 0, 1); r.kR = V(-.15, 0, 1); r.wL = new THREE.Euler(); r.wR = new THREE.Euler();
  const hand = (s) => { const g = dyn(group()); const setPose = p => { if (g.userData.p === p) return; g.userData.p = p; g.children[0].geometry = getHand(p); }; const h = mesh(getHand('relaxed'), o.gloveMat || sk, null, null, [s * D.hand, D.hand, D.hand]); g.add(h); if (o.cuff) g.add(cyl(.045, .05, .035, o.cuff, [0, .008, 0])); g.userData.setPose = setPose; r.root.add(g); return g; };
  r.handL = hand(1); r.handR = hand(-1); r.poseL = p => r.handL.userData.setPose(p); r.poseR = p => r.handR.userData.setPose(p);
  const foot = (s) => { const g = dyn(group()), q = group([0, 0, 0]); if (o.shoe) q.add(o.shoe(s)); else { q.add(mesh(shoeGeo(.28, .105, .11), o.shoeMat || gloss('#2a1c16'), [0, -.045, .06])); q.add(mesh(soleGeo(.28, .105, .024), matte('#181210'), [0, -.075, .06])); } bake(q); dyn(q); q.scale.setScalar(D.foot); g.add(q); r.root.add(g); return g; };
  r.footL = foot(1); r.footR = foot(-1); if (o.shaft) for (const g of [r.footL, r.footR]) { const q = dyn(o.shaft()); bake(q); g.add(q); g.userData.shaft = q; }
  const a = V(), b = V(), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), W = new THREE.Matrix4();
  if (!o.noDelt) for (const q of [1, -1]) r.chest.add(ball(D.armR[0] * 1.06, sleeve, [q * (D.sh - D.armR[0] * .42), D.shY - D.armR[0] * .1, 0], [1, 1, 1]));
  r.done = () => { bake(r.head); bake(r.neck); bake(r.chest); bake(r.hips); r.update(0); return r; };
  r.addJig = (obj, amp = .5, k = 90, d = 7) => { dyn(obj); r.jig.push(new Jiggle(obj, amp, k, d)); return obj; };
  r.update = (dt = .016) => {
    r.hips.updateMatrix(); r.chest.updateMatrix(); M.multiplyMatrices(r.hips.matrix, r.chest.matrix); const wantW = r.mL === 'world' || r.mR === 'world' || r.fw; if (wantW) { r.root.updateWorldMatrix(true, false); W.copy(r.root.matrixWorld).invert(); }
    Z.set(0, 0, 1).transformDirection(M); const fwd = Z.clone();
    for (const [s, lim, h, mode, pole, hg, we] of [[1, r.aL, r.hL, r.mL, r.pL, r.handL, r.wL], [-1, r.aR, r.hR, r.mR, r.pR, r.handR, r.wR]]) {
      a.set(s * (D.sh - D.armR[0] * .42), D.shY - D.armR[0] * .1, 0).applyMatrix4(M); b.copy(h); if (mode === 'chest') b.applyMatrix4(M); else if (mode === 'world') b.applyMatrix4(W);
      const L = (D.ua + D.la) * 1.03; X.subVectors(b, a); if (X.length() > L && !r.stretch) b.copy(a).addScaledVector(X.normalize(), L);
      X.copy(pole).transformDirection(M); lim.solve(a, b, X); hg.position.copy(b);
      Y.copy(lim.dir).negate(); Z.copy(fwd).addScaledVector(Y, -fwd.dot(Y)); if (Z.lengthSq() < .04) Z.set(0, 1, 0).transformDirection(M).addScaledVector(Y, -Y.y); Z.normalize(); X.crossVectors(Y, Z);
      hg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); if (we.x || we.y || we.z) hg.quaternion.multiply(Q2.setFromEuler(we));
    }
    for (const [s, lim, f, pole, fg] of [[1, r.lL, r.fL, r.kL, r.footL], [-1, r.lR, r.fR, r.kR, r.footR]]) { a.set(s * D.legW, -.02, 0).applyMatrix4(r.hips.matrix); b.copy(f); lim.solve(a, b, X.copy(pole).applyQuaternion(r.hips.quaternion)); fg.position.copy(b); const sf = fg.userData.shaft; if (sf) { X.copy(lim.dir).negate().applyQuaternion(Q.copy(fg.quaternion).invert()); sf.quaternion.setFromUnitVectors(Y.set(0, 1, 0), X); } }
    for (const j of r.jig) j.update(dt);
  };
  return r;
}
export const setV = (v, x, y, z) => v.set(x, y, z);

// spring secondary motion driven by world movement of the object's parent
export class Jiggle {
  constructor(o, amp = .5, k = 90, d = 7) { this.o = o; this.a = amp; this.k = k; this.d = d; this.base = o.rotation.clone(); this.p = null; this.v = V(); this.q = V(); this.qv = V(); }
  update(dt) {
    if (!(dt > 0)) return; dt = min(dt, .05); const w = V(); this.o.parent.updateWorldMatrix(true, false); w.setFromMatrixPosition(this.o.parent.matrixWorld);
    if (!this.p) { this.p = w; return; } const v = w.clone().sub(this.p).divideScalar(dt); this.p = w; if (v.length() > 25) return; const acc = v.clone().sub(this.v).multiplyScalar(1); this.v.copy(v);
    const q = new THREE.Quaternion(); this.o.parent.getWorldQuaternion(q).invert(); acc.applyQuaternion(q);
    for (let i = 0; i < 2; i++) { const h = dt / 2; this.qv.x += (-this.k * this.q.x - this.d * this.qv.x) * h; this.qv.y += (-this.k * this.q.y - this.d * this.qv.y) * h; this.qv.z += (-this.k * this.q.z - this.d * this.qv.z) * h; this.q.addScaledVector(this.qv, h); }
    this.qv.addScaledVector(acc, -this.a * 2); this.q.clampScalar(-.7, .7);
    this.o.rotation.set(this.base.x - this.q.z + this.q.y * .5, this.base.y, this.base.z + this.q.x);
  }
}
// scatter tufts of fur over a geometry. dir: bias direction the hair lies along
export function fur(geo, m, n, { len = .08, w = .018, down = .8, seed = 3, mask, curl = 0 } = {}) {
  const R = rng(seed), P = geo.attributes.position, N = geo.attributes.normal, I = geo.index, tris = I.count / 3, cum = new Float32Array(tris), a = V(), b = V(), c = V(); let tot = 0;
  for (let i = 0; i < tris; i++) { a.fromBufferAttribute(P, I.getX(i * 3)); b.fromBufferAttribute(P, I.getX(i * 3 + 1)); c.fromBufferAttribute(P, I.getX(i * 3 + 2)); tot += b.sub(a).cross(c.sub(a)).length(); cum[i] = tot; }
  const g0 = new THREE.ConeGeometry(w, len, 5, 3); g0.translate(0, len * .42, 0); sculpt(g0, v => { v.z -= curl * v.y * v.y / len; });
  const out = [], up = V(0, 1, 0), q = new THREE.Quaternion(), nn = V(), pp = V();
  for (let k = 0; k < n; k++) {
    const x = R() * tot; let lo = 0, hi = tris - 1; while (lo < hi) { const md = lo + hi >> 1; cum[md] < x ? lo = md + 1 : hi = md; } let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const A = I.getX(lo * 3), B = I.getX(lo * 3 + 1), C = I.getX(lo * 3 + 2); pp.set(0, 0, 0); nn.set(0, 0, 0);
    for (const [ix, wt] of [[A, 1 - u - v], [B, u], [C, v]]) { pp.addScaledVector(a.fromBufferAttribute(P, ix), wt); nn.addScaledVector(a.fromBufferAttribute(N, ix), wt); } nn.normalize(); if (mask && !mask(pp, nn)) continue;
    const d = nn.clone(); d.y -= down * (1 - abs(nn.y) * .5); d.x += (R() - .5) * .5; d.z += (R() - .5) * .5; d.normalize(); q.setFromUnitVectors(up, d); const s = .7 + R() * .6;
    const g = g0.clone(); g.applyMatrix4(new THREE.Matrix4().compose(pp, q, V(s, s, s))); const cnt = g.attributes.position.count, nor = g.attributes.normal; for (let i = 0; i < cnt; i++) nor.setXYZ(i, lerp(nor.getX(i), nn.x, .7), lerp(nor.getY(i), nn.y, .7), lerp(nor.getZ(i), nn.z, .7)); out.push(g);
  }
  return mesh(mergeGeometries(out), m);
}

// ---------- sky, env, particles ----------
export function makeEnv({ top = '#6a7fb0', mid = '#d8c8c0', bottom = '#3a3038', key = [.5, .6, .6], keyColor = '#fff2dd', keyPow = 7, keySize = .07, rim = [-.6, .3, -.7], rimColor = '#5a8cff', rimPow = 5 } = {}) {
  const W = 128, H = 64, d = new Uint16Array(W * H * 4), T = new THREE.Color(top), Mi = new THREE.Color(mid), B = new THREE.Color(bottom), K = new THREE.Color(keyColor), Rm = new THREE.Color(rimColor), k = V(...key).normalize(), r = V(...rim).normalize(), v = V(), c = new THREE.Color();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const el = ((y + .5) / H - .5) * PI, az = ((x + .5) / W - .5) * TAU; v.set(cos(el) * cos(az), sin(el), cos(el) * sin(az));
    v.y > 0 ? c.copy(Mi).lerp(T, pow(v.y, .6)) : c.copy(Mi).lerp(B, pow(-v.y, .35)); const kk = smooth(1 - keySize, 1 - keySize * .45, v.dot(k)) * keyPow, rr = smooth(1 - keySize * 1.3, 1 - keySize * .5, v.dot(r)) * rimPow;
    const i = (y * W + x) * 4; d[i] = THREE.DataUtils.toHalfFloat(c.r + K.r * kk + Rm.r * rr); d[i + 1] = THREE.DataUtils.toHalfFloat(c.g + K.g * kk + Rm.g * rr); d[i + 2] = THREE.DataUtils.toHalfFloat(c.b + K.b * kk + Rm.b * rr); d[i + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// stops: [[elevation -1..1, color, gain]]; sun: {dir,color,size,glow}
export function makeSky(stops, { sun, stars = 0, clouds, r = 900 } = {}) {
  const n = stops.length, u = { uE: { value: stops.map(s => s[0]) }, uC: { value: stops.map(s => { const c = new THREE.Color(s[1]); c.multiplyScalar(s[2] ?? 1); return V(c.r, c.g, c.b); }) }, uT: { value: 0 }, uSun: { value: V(...(sun?.dir || [0, -1, 0])).normalize() }, uSC: { value: V(...new THREE.Color(sun?.color || '#000').toArray()) }, uSz: { value: sun?.size ?? .03 }, uGl: { value: sun?.glow ?? .5 }, uSt: { value: stars }, uCl: { value: clouds ? V(...new THREE.Color(clouds.color).toArray()).multiplyScalar(clouds.gain ?? 1) : V() }, uCa: { value: clouds?.amount ?? 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform float uE[${n}]; uniform vec3 uC[${n}]; uniform vec3 uSun,uSC,uCl; uniform float uSz,uGl,uSt,uT,uCa;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+3.1;a*=.5;}return s;}
    void main(){ vec3 d=normalize(v); vec3 c=uC[0]; for(int i=1;i<${n};i++) c=mix(c,uC[i],smoothstep(uE[i-1],uE[i],d.y));
      float s=max(dot(d,uSun),0.); 
      if(uCa>0.&&d.y>0.){ vec2 q=d.xz/(d.y+.16)*vec2(1.1,2.2); float f=fb(q+uT*.012); float k=smoothstep(.62-uCa*.3,.85,f)*smoothstep(.0,.12,d.y); c=mix(c,uCl*(.55+.8*pow(s,3.))+uSC*.15*pow(s,12.),k*.8); }
      c+=uSC*(uGl*pow(s,18.)*.5+uGl*pow(s,160.)+6.*smoothstep(1.-uSz*uSz*.5,1.-uSz*uSz*.42,s));
      if(uSt>0.){ vec3 p=floor(d*170.); float q=h(p); vec3 f=fract(d*170.)-.5; c+=uSt*step(.9965,q)*smoothstep(.4,.0,length(f))*(.6+.6*sin(uT*2.+q*900.))*smoothstep(-.05,.3,d.y)*2.; }
      c+=(h2(gl_FragCoord.xy)-.5)/200.; gl_FragColor=vec4(c,1.); ${OUT} }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; o.userData.sky = u; return o;
}
const PARTY = ['#ff3d5a', '#ffd23d', '#38c6ff', '#6dff7c', '#ff8a2a', '#b56bff', '#ffffff'];
// confetti: mode 'fall' loops in a box; mode 'burst' explodes from origin at t0
export function confetti({ n = 400, box: B = [10, 8, 10], origin = [0, 0, 0], t0 = 0, colors = PARTY, size = .06, mode = 'fall', speed = 7, up = 1, gravity = 3.2, glow: gl = 1, shape = 'rect', life = 6, spread = 1 } = {}) {
  const R = rng(n + t0 * 10 + origin[0]), g = new THREE.InstancedBufferGeometry(), b = shape === 'rect' ? new THREE.PlaneGeometry(1, .55) : new THREE.IcosahedronGeometry(.5, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
  const o = new Float32Array(n * 3), v = new Float32Array(n * 4), c = new Float32Array(n * 3), k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    if (mode === 'fall') { o.set([(R() - .5) * B[0], R() * B[1], (R() - .5) * B[2]], i * 3); v.set([R() - .5, .6 + R() * .6, R() - .5, R()], i * 4); }
    else { const a = R() * TAU, e = R(), s = speed * (.35 + R() * .75); o.set([0, 0, 0], i * 3); v.set([cos(a) * s * e * spread, (.4 + R() * .8) * s * up, sin(a) * s * e * spread, R()], i * 4); }
    k.set(colors[floor(R() * colors.length)]).multiplyScalar(gl); c.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(v, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const u = { uT: { value: 0 }, uH: { value: B[1] }, uS: { value: size }, uG: { value: gravity }, uL: { value: life } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `attribute vec3 aO,aC; attribute vec4 aV; uniform float uT,uH,uS,uG,uL; varying vec3 vC; varying float vL;
    mat3 rot(vec3 a,float t){a=normalize(a);float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
    void main(){ float t=max(uT,0.); vec3 p; float vis=step(0.,uT); float w=aV.w*6.283;
      ${mode === 'fall' ? 'float fall=t*aV.y*1.3; p=aO; float y0=uH+aO.y; p.y=y0-fall; vis*=step(p.y,uH); p.y=mod(p.y,uH); if(y0-fall>uH) vis=0.; p.x+=sin(t*1.7+w)*.3+aV.x*.4*t*.2; p.z+=cos(t*1.3+w)*.3;'
      : 'float dg=1.6; float e=(1.-exp(-dg*t))/dg; p=aV.xyz*e; p.y-=uG*(t-e)/dg*1.4; p.x+=sin(t*2.+w)*.12*t; vis*=1.-smoothstep(uL*.75,uL,t+aV.w);'}
      mat3 M=rot(vec3(sin(w),cos(w*2.),sin(w*3.)+.3),t*(3.+aV.w*5.)+w); vec3 q=M*position*uS*vis; vec3 n=normalize(normalMatrix*(M*normal)); vL=.55+.65*abs(n.z)+.2*n.y; vC=aC; gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vL; void main(){ gl_FragColor=vec4(vC*vL,1.); ${OUT} }` });
  const q = new THREE.Mesh(g, m); q.position.set(...origin); q.frustumCulled = false; q.userData.tick = t => { u.uT.value = t - t0; q.visible = t >= t0 && (mode === 'fall' || t < t0 + life); }; return q;
}
// soft round sprites: dust, steam, bubbles, sparks. fn style chosen by params
export function motes({ n = 200, box: B = [10, 5, 10], origin = [0, 0, 0], color = '#ffffff', gain = 1, size = .05, rise = .1, drift = .3, add = true, opacity = .5, t0 = -99, t1 = 1e9, grow = 0, life = 0, bubble = 0 } = {}) {
  const R = rng(n * 3 + 1), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([(R() - .5) * B[0], R() * B[1], (R() - .5) * B[2]], i * 3); s.set([R(), .4 + R()], i * 2); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2)); const c = new THREE.Color(color).multiplyScalar(gain);
  const u = { uT: { value: 0 }, uC: { value: V(c.r, c.g, c.b) }, uH: { value: B[1] }, uZ: { value: size }, uR: { value: rise }, uD: { value: drift }, uO: { value: opacity }, uA: { value: 1 }, uGr: { value: grow } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `attribute vec2 aS; uniform float uT,uH,uZ,uR,uD,uGr; varying float vA; void main(){ vec3 p=position; float w=aS.x*6.283; p.y=mod(p.y+uT*uR*(.5+aS.y),uH); float k=p.y/uH; p.x+=sin(uT*.7*(.6+aS.x)+w)*uD; p.z+=cos(uT*.6+w*2.)*uD; vA=smoothstep(0.,.12,k)*(1.-smoothstep(.6,1.,k)); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(uZ*aS.y*(1.+uGr*k)*projectionMatrix[1][1]*540./max(-q.z,.1),400.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uO,uA; varying float vA; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; float a=${bubble ? 'smoothstep(1.,.92,r)*(.18+.9*smoothstep(.55,.95,r))+smoothstep(.22,.05,length(q-vec2(-.17,-.17)))*1.5' : 'pow(max(1.-r,0.),1.6)'}; if(a<.003) discard; gl_FragColor=vec4(uC,a*uO*uA*vA); ${OUT} }` });
  const o = new THREE.Points(g, m); o.position.set(...origin); o.frustumCulled = false; o.renderOrder = 5; o.userData.u = u; o.userData.tick = t => { u.uT.value = t + 20; u.uA.value = win(t, t0, t1, .5); o.visible = u.uA.value > .003; }; return o;
}
export function firework(origin, t0, color = '#ffb03d', { n = 260, speed = 9, size = .5, gain = 3 } = {}) {
  const R = rng(t0 * 100 + 3), g = new THREE.BufferGeometry(), v = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const a = R() * TAU, z = R() * 2 - 1, q = sqrt(1 - z * z), k = speed * (.75 + R() * .3); v.set([cos(a) * q * k, z * k, sin(a) * q * k], i * 3); s[i] = R(); }
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); const c = new THREE.Color(color).multiplyScalar(gain), u = { uT: { value: 0 }, uC: { value: V(c.r, c.g, c.b) }, uZ: { value: size } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aS; uniform float uT,uZ; varying float vA; void main(){ float t=max(uT,0.); float e=(1.-exp(-1.8*t))/1.8; vec3 p=position*e; p.y-=1.6*t*t*.5; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; vA=step(0.,uT)*(1.-smoothstep(.8+aS*.8,1.2+aS*1.3,t))*(.6+.4*sin(t*30.+aS*90.)); gl_PointSize=uZ*projectionMatrix[1][1]*540./max(-q.z,.1); }',
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-r,0.),2.); gl_FragColor=vec4(uC*(.6+2.*pow(max(1.-r,0.),6.)),a*vA); ${OUT} }` });
  const o = new THREE.Points(g, m); o.position.set(...origin); o.frustumCulled = false; o.userData.tick = t => { u.uT.value = t - t0; o.visible = t > t0 && t < t0 + 3; }; return o;
}
// volumetric light cone, apex at origin pointing to target
export function beam(from, to, r0, r1, color = '#fff2d0', op = .22) {
  const a = V(...from), b = V(...to), L = a.distanceTo(b), g = new THREE.CylinderGeometry(r0, r1, L, 48, 1, true); g.translate(0, -L / 2, 0); const c = new THREE.Color(color), u = { uC: { value: V(c.r, c.g, c.b) }, uO: { value: op }, uL: { value: L } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vK; varying vec3 vN,vP; uniform float uL; void main(){ vK=-position.y/uL; vec4 q=modelViewMatrix*vec4(position,1.); vP=q.xyz; vN=normalize(normalMatrix*vec3(position.x,0.,position.z)); gl_Position=projectionMatrix*q; }',
    fragmentShader: `uniform vec3 uC; uniform float uO; varying float vK; varying vec3 vN,vP; void main(){ float f=abs(dot(normalize(vN),normalize(vP))); float a=pow(f,2.2)*(1.-vK*.85)*smoothstep(0.,.04,vK)*uO; gl_FragColor=vec4(uC*1.4,a); ${OUT} }` });
  const o = new THREE.Mesh(g, m); o.position.copy(a); o.quaternion.setFromUnitVectors(V(0, -1, 0), b.sub(a).normalize()); o.renderOrder = 6; o.frustumCulled = false; o.userData.u = u; return o;
}
export function blobShadow(r = .5, op = .5) { const t = canvasTex(64, 64, g => { const G = g.createRadialGradient(32, 32, 2, 32, 32, 32); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false })); o.rotation.x = -PI / 2; o.position.y = .01; return o; }
export function basketball(r = .12) {
  const t = canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#e06a1c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(90,30,5,${Math.random() * .22})`; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); } g.strokeStyle = '#1c0e08'; g.lineWidth = 3.5; for (const x of [0, W / 2, W]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); for (const x of [W / 4, W * 3 / 4]) { g.beginPath(); g.ellipse(x, H / 2, W * .13, H * .36, 0, 0, TAU); g.stroke(); } });
  return mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }));
}

// ---------- show: scene + lights + camera director ----------
export function safeTune(ctx, id, bpm = 120, fall) {
  let T = null; try { T = ctx.audio?.playTune?.(id) || null; } catch (e) { T = null; }
  const plain = t => max(0, t) * bpm / 60, beats = t => { if (T?.beats) try { const v = T.beats(max(0, t)); if (isFinite(v)) return t < 0 ? 0 : v + max(0, t - (T.duration || 1e9)) * 2; } catch { } return plain(t); };
  return { duration: T?.duration || 0, beats, syllables: T?.syllables?.length ? T.syllables : (fall ? fall() : []), stop() { try { T?.stop?.(); } catch { } } };
}
export function makeShow(ctx, { fog, sky, skyOpts, bg = '#000', env, envI = .5, key = {}, rims = [], hemi, tune, tuneAt = 0, bpm = 120, sylls, fov = 35 } = {}) {
  resetMaterials(); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, ctx.aspect || 16 / 9, .05, 2500); scene.background = new THREE.Color(bg); if (fog) scene.fog = fog.length > 2 ? new THREE.Fog(fog[0], fog[1], fog[2]) : new THREE.FogExp2(fog[0], fog[1]);
  const S = { scene, camera, ticks: [], T: null, beat: { n: 0, p: 0, x: 0 }, ctx };
  // the tune starts at tuneAt (or on the first frame); syllables are read up front and shifted to show time
  const silent = safeTune({}, null, bpm, sylls); let playing = null; S.t0 = tuneAt; if (tune) { const pr = safeTune(ctx, tune, bpm, sylls); if (tuneAt > 0) pr.stop(); else playing = pr; S.T = pr; } else S.T = silent;
  S.sylls = S.T.syllables.map(q => ({ ...q, t: q.t + (S.T.duration ? tuneAt : 0) }));
  scene.environment = makeEnv(env); scene.environmentIntensity = envI; S.add = (...o) => { scene.add(...o); for (const q of o) q.traverse(c => c.userData.tick && S.ticks.push(c.userData.tick)); return o[0]; };
  if (sky) { S.sky = makeSky(sky, skyOpts); scene.add(S.sky); }
  if (key) { const { color = '#fff0d8', I = 3, pos = [4, 8, 6], at = [0, 0, 0], size = 7, spot, far = 60, bias = -.0004, nb = .025 } = key; const L = spot ? new THREE.SpotLight(color, I, 0, spot, .6, 0) : new THREE.DirectionalLight(color, I); L.position.set(...pos); L.target.position.set(...at); L.castShadow = true; const q = ctx.quality === 'low' ? 1024 : 2048; L.shadow.mapSize.set(q, q); L.shadow.bias = bias; L.shadow.normalBias = nb; L.shadow.radius = 5; const c = L.shadow.camera; if (!spot) { c.left = c.bottom = -size; c.right = c.top = size; } c.near = .5; c.far = far; c.updateProjectionMatrix(); scene.add(L, L.target); S.key = L; }
  S.rims = rims.map(([c, i, p]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); return l; }); if (hemi) { S.hemi = new THREE.HemisphereLight(...hemi); scene.add(S.hemi); }
  S.on = f => (S.ticks.push(f), S); S.sfx = []; S.at = (t, name, o) => { S.sfx.push({ t, name, o }); return S; };
  let last = -1; const pv = V(), lv = V();
  // shot: {t, p, p2, l, l2, f, f2, e, hand, roll, fn}
  S.finish = ({ shots, captions, duration }) => ({
    scene, camera, captions: captions.map(([t, dur, text]) => ({ t, dur, text })), duration,
    update(t, dt = .016) {
      dt = clamp(dt || 0, 0, .1); if (tune && !playing && t >= S.t0) { playing = S.T = safeTune(ctx, tune, bpm, sylls); } if (playing && S.T.duration > 4 && t - S.t0 > S.T.duration && t < duration - 1.5) { S.T.stop(); S.base = (S.base || 0) + S.T.beats(S.T.duration); S.T = safeTune(ctx, tune, bpm, sylls); S.t0 = t; } const bx = (S.base || 0) + S.T.beats(t - (S.t0 || 0)); if (t < last) last = -1; S.beat.x = bx; S.beat.n = floor(bx); S.beat.p = bx - S.beat.n;
      for (const s of S.sfx) if (s.t > last && s.t <= t && t - s.t < .5) { try { ctx.audio?.sfx?.(s.name, s.o); } catch { } } last = t;
      if (S.sky) { S.sky.userData.sky.uT.value = t; }
      for (const f of S.ticks) f(t, dt, S.beat);
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1].t) i++; const s = shots[i], end = shots[i + 1]?.t ?? duration, k0 = clamp((t - s.t) / (end - s.t)), k = s.e === 'lin' ? k0 : s.e === 'out' ? easeOut(k0) : k0 * k0 * (3 - 2 * k0);
      pv.set(...s.p); lv.set(...s.l); if (s.p2) pv.lerp(V(...s.p2), k); if (s.l2) lv.lerp(V(...s.l2), k); let f = lerp(s.f || 35, s.f2 || s.f || 35, k), roll = lerp(s.roll || 0, s.roll2 ?? s.roll ?? 0, k);
      if (s.orbit) { const [cx, cz, a0, a1, rad, rad2 = rad] = s.orbit, a = lerp(a0, a1, k), R = lerp(rad, rad2, k); pv.x = cx + sin(a) * R; pv.z = cz + cos(a) * R; }
      if (s.fn) { const o = s.fn(k, t, pv, lv); if (o?.f) f = o.f; if (o?.roll) roll = o.roll; }
      const h = s.hand ?? .012; pv.x += noise(t * .9, 1, 0) * h * 2; pv.y += noise(t * .8, 5, 0) * h * 2; lv.x += noise(t * 1.1, 9, 0) * h; lv.y += noise(t * 1.2, 13, 0) * h;
      camera.position.copy(pv); camera.up.set(sin(roll), cos(roll), 0); camera.lookAt(lv);
      const asp = camera.aspect, ref = 16 / 9; camera.fov = asp < ref ? min(100, 2 * Math.atan(Math.tan(f * PI / 360) * lerp(1, ref / asp, .85)) * 360 / TAU) : f; camera.updateProjectionMatrix(); if (S.sky) S.sky.position.copy(pv);
    },
    dispose() {
      S.T.stop(); scene.environment?.dispose(); const seen = new Set(), kill = m => { if (!m || seen.has(m)) return; seen.add(m); for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); };
      scene.traverse(o => { if (o.geometry && !Object.values(handCache).includes(o.geometry)) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(kill); if (o.isInstancedMesh) o.dispose(); if (o.shadow?.map) o.shadow.map.dispose(); });
    },
  });
  return S;
}
// syllable driven mouth: returns 0..1 openness and vowel width
export function singer(sylls) {
  return t => { let o = 0, w = 1, txt = ''; for (const s of sylls) { if (t < s.t) break; if (t < s.t + s.dur + .08) { const k = (t - s.t) / max(s.dur, .08); o = clamp(k * 6) * (1 - smooth(.72, 1.05, k)) * .9 + .1; txt = s.text || ''; } }
    if (/[ou]/i.test(txt)) { w = .68; o *= .85; } else if (/[ei]/i.test(txt)) { w = 1.12; o *= .62; } return { open: o, wide: w, text: txt }; };
}
