import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo;
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(l) || !Number.isFinite(dt) || dt <= 0 || l <= 0) return a;
  return lerp(a, b, 1 - Math.exp(-l * dt));
};
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => (Array.isArray(a) && a.length ? a[(Math.random() * a.length) | 0] : undefined);
export const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** One coloured primitive, transformed and ready to merge. */
export function P(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], m = 0 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (typeof s === 'number') s = [s, s, s];
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('mt', new THREE.BufferAttribute(new Float32Array(n).fill(m), 1)); // surface id, see real.js
  return g;
}
export const merge = (list) => {
  const valid = Array.isArray(list) ? list.filter(Boolean) : [];
  return valid.length ? mergeGeometries(valid, false) : null;
};

export const S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const C = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
export const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const T = (r, t, a = 6, b = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
export const K = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
export const Cap = (r, h, n = 10) => new THREE.CapsuleGeometry(r, h, 4, n);

/** Distance along ray (o, unit d) to a sphere, or Infinity. */
export function raySphere(o, d, cx, cy, cz, r) {
  if (!o || !d || !Number.isFinite(r) || r < 0) return Infinity;
  if (!Number.isFinite(o.x) || !Number.isFinite(o.y) || !Number.isFinite(o.z)) return Infinity;
  if (!Number.isFinite(d.x) || !Number.isFinite(d.y) || !Number.isFinite(d.z)) return Infinity;
  const dLenSq = d.x * d.x + d.y * d.y + d.z * d.z;
  if (!Number.isFinite(dLenSq) || dLenSq < 1e-12) return Infinity;
  const x = o.x - cx, y = o.y - cy, z = o.z - cz;
  const b = x * d.x + y * d.y + z * d.z, c = x * x + y * y + z * z - r * r;
  const h = b * b - c;
  if (!Number.isFinite(h) || h < 0) return Infinity;
  const t = -b - Math.sqrt(h);
  return t > 0 ? t : c < 0 ? 0 : Infinity;
}

export function canvasTex(w, h, draw) {
  const cw = Number.isFinite(w) ? Math.max(1, Math.floor(w)) : 1;
  const ch = Number.isFinite(h) ? Math.max(1, Math.floor(h)) : 1;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const ctx = c.getContext('2d');
  if (ctx && typeof draw === 'function') draw(ctx, cw, ch);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
