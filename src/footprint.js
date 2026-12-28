import * as T from 'three';
import { shape, group, venues } from './tour.js';
import { batch } from './landmarks.js';

// Each survey line gives Z and the distances from the scoring axis to the
// left and right sidelines. The hoops and the vault stay in the central lane.
const profiles = [
  [
    [-33, 5],
    [-24, 12],
    [-9, 12],
    [-3, 30],
    [4, 30],
    [6, 12],
    [20, 12],
    [25, 18],
    [28, 6],
  ],
  Array.from({ length: 29 }, (_, n) => {
    const a = (n - 14) * 1.45;
    return [a, Math.sqrt(24 * 24 - a * a)];
  }),
  [
    [-21, 13, 13],
    [-10, 13, 13],
    [-9, 13, 24],
    [6, 13, 24],
    [7, 13, 12],
    [19, 13, 12],
  ],
  [
    [-27, 7, 10],
    [-18, 13, 18],
    [-11, 14, 26],
    [-1, 18, 14],
    [7, 28, 12],
    [15, 21, 15],
    [23, 12, 14],
    [29, 6, 5],
  ],
  [
    [-24, 23],
    [-14, 23],
    [-6, 12],
    [6, 12],
    [14, 23],
    [24, 23],
  ],
  [
    [-43, 12, 6],
    [-20, 12, 12],
    [-9, 12, 12],
    [-2, 19, 12],
    [8, 19, 12],
    [15, 12, 12],
    [32, 12, 12],
    [43, 6, 12],
  ],
  [
    [-30, 3],
    [-18, 12],
    [21, 33],
    [24, 30],
  ],
  [
    [-26, 11],
    [-11, 24],
    [11, 24],
    [26, 11],
  ],
  [
    [-30, 13],
    [-8, 13],
    [-7, 32],
    [7, 32],
    [8, 13],
    [30, 13],
  ],
  Array.from({ length: 41 }, (_, j) => {
    const z = (j - 20) * 1.6;
    const x = Math.sqrt(33 ** 2 - z * z);
    return [z, x * (0.9 + 0.1 * Math.cos(z * 0.42)), x * (0.9 - 0.1 * Math.cos(z * 0.42))];
  }),
  [
    [-20, 12, 12],
    [-13, 18, 12],
    [-6, 19, 13],
    [0, 18, 19],
    [9, 12, 21],
    [16, 12, 17],
    [20, 12, 12],
  ],
  [
    [-34, 5],
    [-17, 15],
    [-13, 30],
    [-6, 16],
    [0, 34],
    [6, 16],
    [13, 30],
    [17, 15],
    [34, 5],
  ],
];
export const layouts = [
  'Swept wings',
  'Round basin',
  'L-shaped den',
  'Serpent valley',
  'Hourglass',
  'Expressway',
  'Delta',
  'Octagon',
  'Crossroads',
  'Orbit',
  'Kidney bowl',
  'Six spires',
];
export function footprint(i) {
  const rows = profiles[i].map(([z, l, r = l]) => [z, l, r]);
  const start = rows[0][0],
    end = rows.at(-1)[0];
  const width = Math.max(...rows.flatMap((r) => r.slice(1)));
  function span(z, side) {
    const k = side < 0 ? 1 : 2;
    let j = 1;
    while (j < rows.length - 1 && z > rows[j][0]) j++;
    const a = rows[j - 1],
      b = rows[j],
      slope = (b[k] - a[k]) / (b[0] - a[0]);
    return { w: a[k] + (Math.max(start, Math.min(end, z)) - a[0]) * slope, slope };
  }
  const points = [
    ...rows.map(([z, l]) => [-l, z]),
    ...rows
      .slice()
      .reverse()
      .map(([z, , r]) => [r, z]),
  ];
  // Project onto the nearest polygon segment, including the end caps. The
  // inward normal is also used for velocity response on angled banks.
  function confine(p, v, r = 0.32, e = 0) {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      const side = p.x < 0 ? -1 : 1;
      const { w, slope } = span(p.z, side);
      if (p.z >= start + r && p.z <= end - r && Math.abs(p.x) <= w - r * Math.hypot(1, slope)) break;
      let best = Infinity,
        qx,
        qz,
        nx,
        nz;
      for (let j = 0; j < points.length; j++) {
        const [x, z] = points[j],
          [x1, z1] = points[(j + 1) % points.length];
        const a = x1 - x,
          b = z1 - z,
          len = Math.hypot(a, b);
        const u = Math.max(0, Math.min(1, ((p.x - x) * a + (p.z - z) * b) / (len * len)));
        const dx = x + u * a,
          dz = z + u * b,
          d = (p.x - dx) ** 2 + (p.z - dz) ** 2;
        if (d < best) {
          best = d;
          qx = dx;
          qz = dz;
          nx = b / len;
          nz = -a / len;
        }
      }
      p.x = qx + nx * (r + 0.005);
      p.z = qz + nz * (r + 0.005);
      const speed = v ? v.x * nx + v.z * nz : 0;
      if (speed < 0) {
        v.x -= (1 + e) * speed * nx;
        v.z -= (1 + e) * speed * nz;
        hit = true;
      }
    }
    // At acute tips the two plane constraints can compete. Keep the
    // centre inside even on a teleport straight into a corner.
    p.z = Math.max(start + r, Math.min(end - r, p.z));
    const limit = span(p.z, p.x).w - r;
    p.x = Math.max(-limit, Math.min(limit, p.x));
    return hit;
  }
  function waypoint(from, x, z) {
    // A line is inside the profile if it clears every intervening survey row.
    for (const [row, l, r] of rows) {
      const a = (row - from.z) / (z - from.z);
      if (!(a > 0 && a < 1)) continue;
      const px = from.x + (x - from.x) * a;
      if (px < -l + 1 || px > r - 1) return [Math.max(-8, Math.min(8, px)), row];
    }
    return [x, z];
  }
  return { points, rows, start, end, width, span, confine, waypoint };
}

export function shell(k, i) {
  const plan = footprint(i),
    [, , accent, base] = venues[i];
  const path = new T.Shape(plan.points.map(([x, z]) => new T.Vector2(x, -z)));
  // Leave the existing parquet uncovered, including from below. Only
  // triangulate the playable concourse outside the painted scoring lane.
  path.holes.push(
    new T.Path(
      [
        [-11.26, -18.25],
        [11.26, -18.25],
        [11.26, 18.25],
        [-11.26, 18.25],
      ].map(([x, z]) => new T.Vector2(x, z)),
    ),
  );
  const slab = new T.ShapeGeometry(path);
  slab.rotateX(-Math.PI / 2);
  slab.translate(0, -0.015, 0);
  const uv = slab.attributes.uv,
    pos = slab.attributes.position;
  for (let j = 0; j < pos.count; j++) uv.setXY(j, pos.getX(j) / 4, pos.getZ(j) / 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#0005';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);
  for (let j = 0; j < 8; j++) ctx.fillRect(12 + j * 30, 12, 18, 5);
  ctx.strokeRect(118, 118, 20, 20);
  const map = k.texture(canvas, { aniso: 8 });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const floor = new T.Mesh(slab, new T.MeshBasicMaterial({ map }));
  floor.receiveShadow = true;
  k.group.add(floor);
  const rail = group(k.group);
  plan.points.forEach(([x, z], j) => {
    const [xx, zz] = plan.points[(j + 1) % plan.points.length],
      len = Math.hypot(xx - x, zz - z),
      yaw = -Math.atan2(zz - z, xx - x);
    for (const [y, h, col] of [
      [0.39, 0.82, base],
      [0.83, 0.09, accent],
      [0.09, 0.06, accent],
    ]) {
      shape(rail, col, (xx + x) / 2, y, (z + zz) / 2, len + 0.04, h, 0.21).rotation.y = yaw;
    }
    for (let n = 0; n < len; n += 3.2)
      shape(rail, accent, x + ((xx - x) * n) / len, 0.46, z + ((zz - z) * n) / len, 0.18, 1, 0.18);
  });
  batch(rail);
  return plan;
}
