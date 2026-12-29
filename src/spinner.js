import { Box3, Ray, Vector3 as V } from 'three';
import { group, shape } from './tour.js';
const y = new V(0, 1, 0);
const angle = (t, k) => t * (k ? -0.48 : 0.57);
const pieces = [
  [-1.55, 1.2, -2, 2.9, 2.4, 0.3],
  [1.55, 1.2, -2, 2.9, 2.4, 0.3],
  [-3, 1.2, 0, 0.3, 2.4, 4],
  [3, 1.2, 0, 0.3, 2.4, 4],
  [-1.1, 0.55, -0.9, 1.6, 1.1, 1],
  [1.4, 1, 0.1, 0.75, 2, 0.75],
  [-2.3, 1.2, 2, 1.5, 2.4, 0.3],
  [2.3, 1.2, 2, 1.5, 2.4, 0.3],
].map(([x, y, z, w, h, d]) => new Box3().setFromCenterAndSize(new V(x, y, z), new V(w, h, d)));
const centers = [new V(-7, 0, -6), new V(7, 0, 6)];
export function rotatingStores(w, col) {
  return centers.map((p) => {
    const root = group(w, p.x, 0, p.z);
    pieces.forEach((box, i) => {
      const pos = box.getCenter(new V()),
        size = box.getSize(new V());
      const part = group(root, ...pos.toArray());
      shape(part, i === 4 ? '#f9ac29' : i === 5 ? '#ed3966' : '#242d53', 0, 0, 0, ...size.toArray());
      shape(part, col, 0, size.y * 0.39, 0, size.x + 0.04, 0.14, size.z + 0.04);
      if (i === 4) for (const x of [-0.4, 0, 0.4]) shape(part, '#ffe7bd', x, 0.68, 0, 0.23, 0.23, 0.23, 1);
      if (i === 5) shape(part, '#53ffff', 0, 0.45, 0.4, 0.54, 0.38, 0.1);
    });
    return root;
  });
}
export function turnStores(a, p) {
  const q = a.s.why;
  a.stores?.forEach((root, k) => {
    const theta = angle(a.t, k);
    root.rotation.y = theta;
    const v = p.pos.clone().sub(root.position).applyAxisAngle(y, -theta);
    root.children.forEach((node, j) => {
      const index = k * 8 + j;
      node.visible = !q.shattered[index];
      if (!node.visible || v.y > pieces[j].max.y) return;
      const point = pieces[j].clampPoint(v, new V()),
        out = v.clone().sub(point),
        r = out.length();
      if (r >= 0.49) return;
      if (r < 0.001) out.copy(v).sub(pieces[j].getCenter(new V())).setY(0);
      if (out.lengthSq() < 0.0001) out.x = 1;
      out.normalize();
      v.addScaledVector(out, 0.5 - r);
      const normal = out.applyAxisAngle(y, theta);
      p.vel.addScaledVector(normal, Math.max(0, 2 - p.vel.dot(normal)));
    });
    p.pos.copy(v.applyAxisAngle(y, theta)).add(root.position);
  });
}
export function shootStore(a, id, o, d, limit) {
  const q = a.s.why;
  if (!a.stores) return false;
  let j = -1,
    hit;
  centers.forEach((p, k) => {
    const theta = angle(a.t, k);
    const ray = new Ray(o.clone().sub(p).applyAxisAngle(y, -theta), d.clone().applyAxisAngle(y, -theta));
    pieces.forEach((box, i) => {
      if (q.shattered[8 * k + i]) return;
      const point = ray.intersectBox(box, new V());
      if (!point) return;
      const range = point.distanceTo(ray.origin);
      if (range < limit) {
        limit = range;
        j = 8 * k + i;
        hit = point.applyAxisAngle(y, theta).add(p);
      }
    });
  });
  if (j < 0) return false;
  q.shattered[j] = true;
  a.m.emit('blast', { at: hit.toArray(), r: 1.8 });
  a.m.s.players[id].cash += 8;
  if (j % 8 === 5) {
    a.warn('pop', hit, 5, 1, 65, id);
    a.headline('Vending machine demands exact change');
  }
  if (j % 8 === 4) a.signal('heal', { n: 16 });
  return true;
}
