import * as T from 'three';
import { group } from './tour.js';
// Reuse a unit cube and instance colors per district. Aisles are kept clear
// along the four diagonals, including room for two vehicles to pass.
const cube = new T.BoxGeometry();
const mat = new T.MeshStandardMaterial({ roughness: 0.63, metalness: 0.28 });
const glow = new T.MeshBasicMaterial({ toneMapped: false });
export function avenue(parent, i, color, x, z) {
  const town = group(parent),
    layers = [[], []],
    stone = ['#802c41', '#14475d', '#533269', '#6c3744'][i],
    ink = '#16182f';
  const heading = Math.atan2(-x, -z);
  town.rotation.y = heading;
  const b = (x, y, z, w, h, d, c, lit = false, roll = 0) => layers[+lit].push([x, y, z, w, h, d, c, roll]);
  // A tram stop with an illuminated marquee, tactile curbs and a sunken service strip.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const lane = side * (8.4 + j * 0.22),
        Z = -5 + j * 7.4,
        F = 2 + ((j * 3 + i + (side > 0 ? 2 : 0)) % 5),
        H = F * 2.6 + 3;
      b(lane, H / 2, Z, 6, H, 6.55, j % 2 ? ink : stone);
      b(lane, H + 0.18, Z, 6.3, 0.36, 6.7, color);
      b(lane, H + 0.78, Z, 3.5, 0.85, 2.8, ink);
      b(lane - side * 3, 2.68, Z, 1.4, 0.25, 6.52, color, true);
      for (let l = 0; l < F; l++)
        for (let q = -2; q <= 2; q++) {
          const on = (l + q + j + i) % 3 !== 0;
          b(
            lane - 3 * side,
            4.2 + l * 2.6,
            Z + 1.15 * q,
            0.12,
            1.5,
            0.76,
            on ? (q % 2 ? '#ffd99c' : color) : '#282444',
            on,
          );
          b(lane + q * 1.13, 4.2 + l * 2.6, Z + 3.3, 0.74, 1.5, 0.1, on ? '#ffd694' : ink, on);
        }
      for (let k = -3; k <= 3; k++)
        b(
          lane - side * 3.26,
          2.37,
          Z + k * 0.86,
          0.93,
          0.22,
          0.85,
          k % 2 ? '#fff4da' : color,
          false,
          0.18 * side,
        );
      b(lane - 3.05 * side, 1, Z, 0.09, 1.8, 4.4, '#6bacc6');
      for (let k = -1; k <= 1; k++) b(lane - side * 3.15, 1, Z + k * 2.2, 0.14, 2, 0.15, ink);
      b(lane - 3.5 * side, 0.08, Z, 1.75, 0.17, 7.35, '#827ba1');
    }
    for (let k = 0; k < 5; k++) {
      const Z = -4 + k * 6;
      b(side * 4.35, 2.45, Z, 0.15, 4.9, 0.16, ink);
      b(side * 4, 4.8, Z, 0.85, 0.2, 0.24, ink);
      b(side * 3.7, 4.61, Z, 0.74, 0.22, 0.41, '#ffdf99', true);
      b(side * 4.35, 0.32, Z, 0.33, 0.64, 0.33, color);
    }
    b(4 * side, 2.7, 0, 0.34, 5.45, 0.35, stone);
    b(4 * side, 2.7, 0.2, 0.1, 5.45, 0.1, color, true);
  }
  b(0, 5.04, -0.3, 8.48, 0.12, 0.17, color, true);
  for (let k = -4; k <= 4; k++) b(k * 0.89, 0.155, 5, 0.44, 0.05, 1.75, '#faf4d5');
  // Silhouettes unique to each street.
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const X = side * (16 + k * 2),
        h = 8 + 3 * ((i + k) % 4);
      b(X, h / 2, -6, 3.8, h, 9, stone);
      for (let n = 0; n < h; n += 2) b(X, n + 1, -1.45, 3.45, 0.28, 0.16, color, true);
      b(X, h + 1, -6, 0.17, 2.6, 0.17, color, true);
      if (i === 1) b(X - side, h + 2, -6, 5, 0.25, 0.25, '#ffb461', false, 0.17 * side);
      if (i === 2) b(X, h + 1, -6, 3, 0.25, 3, '#cd9aff', true);
      if (i === 3) b(X, h + 0.3, -6, 4.1, 0.38, 9.1, '#ffcc40');
    }
  layers.forEach((items, l) => {
    const mesh = new T.InstancedMesh(cube, l ? glow : mat, items.length);
    const tmp = new T.Object3D();
    items.forEach(([x, y, z, w, h, d, c, roll], j) => {
      tmp.position.set(x, y, z);
      tmp.rotation.z = roll;
      tmp.scale.set(w, h, d);
      tmp.updateMatrix();
      mesh.setMatrixAt(j, tmp.matrix);
      mesh.setColorAt(j, new T.Color(c));
    });
    town.add(mesh);
  });
  return town;
}
export function laneWall(p, v, stops, r) {
  for (const [x, z] of stops) {
    const dx = p.x - x,
      dz = p.z - z;
    if (Math.abs(dx) > 27 || Math.abs(dz) > 27) continue;
    const a = Math.atan2(-x, -z),
      c = Math.cos(a),
      s = Math.sin(a),
      X = dx * c - dz * s,
      Z = dx * s + dz * c;
    let hit = false;
    for (const [u, w, A, B] of [
      [0, -9, 4, 3.6],
      [8.7, 6.1, 3.42, 14.6],
      [-8.7, 6.1, 3.42, 14.6],
    ]) {
      const ix = A + r - Math.abs(X - u),
        iz = B + r - Math.abs(Z - w);
      if (ix <= 0 || iz <= 0) continue;
      const n = ix < iz ? Math.sign(X - u) || 1 : 0,
        h = ix < iz ? 0 : Math.sign(Z - w) || 1;
      const nx = n * c + h * s,
        nz = -n * s + h * c;
      p.x += nx * Math.min(ix, iz);
      p.z += nz * Math.min(ix, iz);
      if (v) {
        const speed = Math.min(0, v.x * nx + v.z * nz);
        v.x -= 1.42 * speed * nx;
        v.z -= 1.42 * speed * nz;
      }
      hit = true;
    }
    if (hit) return true;
  }
  return false;
}
