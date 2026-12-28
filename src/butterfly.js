import { group, shape as b, white, black, mint, red, gold } from './tour.js';
const fin = '#59769e';
function shark(w, scale) {
  const f = group(w);
  b(f, fin, 0, 0, 0, 1.6, 1.4, 4.7, 1);
  b(f, white, 0, -0.28, 0.55, 1.48, 0.9, 3.72, 1);
  b(f, red, 0, -0.18, 1.77, 1, 0.43, 1.15, 1);
  b(f, fin, 0, 0.75, -0.34, 0.25, 1.22, 0.96, 3).rotation.x = -0.49;
  for (const j of [-1, 1]) {
    b(f, fin, 0, j * 0.51, -2.1, 0.31, 1.7, 0.82, 3).rotation.x = -0.55 * j;
    b(f, fin, j * 0.88, 0, -0.22, 1.47, 0.2, 0.69, 1).rotation.y = 0.34 * j;
    b(f, mint, j * 0.48, 0.18, 1.6, 0.23, 0.23, 0.23, 1);
    for (let i = -2; i <= 2; i++)
      b(f, white, i * 0.15, 0.1 * j - 0.18, 2.14 - 0.028 * i * i, 0.13, 0.21, 0.1, 3).rotation.z =
        j > 0 ? Math.PI : 0;
  }
  f.scale.setScalar(scale);
  return f;
}
export function catastrophe(w) {
  const copter = group(w),
    blade = group(copter, 0, 1.6, 0);
  b(copter, '#434938', 0, 0, 0, 3, 2.7, 5.1, 1);
  b(copter, '#627996', 0, 0.28, 1.68, 2.3, 1.7, 1.87, 1);
  b(copter, black, 0, 0, -3, 0.5, 0.7, 4);
  b(copter, red, 0, 0.6, -5, 0.21, 2.4, 0.88);
  for (const j of [-1, 1]) {
    b(copter, black, j, -1.3, 0, 0.19, 0.22, 4);
    b(copter, black, j, -1, 0, 0.14, 0.83, 0.21);
    b(blade, black, 0, 0, 0, 0.33, 0.15, 10).rotation.y = 0.76 * j;
  }
  const station = group(w, -7, 0, -5);
  for (let j = -1; j <= 1; j++) {
    b(station, '#5a4a66', j * 1.3, 1.4, 0, 1.21, 2.8, 1.3);
    b(station, gold, j * 1.3, 3, 0, 0.3, 0.97, 0.3);
    b(station, mint, j * 1.3, 1.6, 0.69, 0.65, 0.22, 0.08);
  }
  const swarm = Array.from({ length: 4 }, (_, i) => shark(w, i === 0 ? 1.6 : 0.8));
  const vendor = group(swarm[0], 0, 0.7, 0);
  b(vendor, white, 0, 0.58, 0, 0.71, 1.1, 0.46);
  b(vendor, '#dc9866', 0, 1.35, 0, 0.7, 0.75, 0.7, 1);
  b(vendor, red, 0, 1.63, 0.1, 0.82, 0.24, 0.94);
  for (const j of [-1, 1]) b(vendor, black, j * 0.12, 1.4, 0.33, 0.08, 0.1, 0.06);
  const truck = group(w);
  b(truck, white, 0, 0.72, 0, 2.15, 1.36, 4.7);
  b(truck, black, 0, 1.64, 0, 1.89, 0.96, 2.6);
  for (const j of [-1, 1]) b(truck, j > 0 ? red : mint, j * 0.51, 2.21, 0, 0.99, 0.25, 0.32);
  return (a, t, hurt) => {
    const q = a.s.why,
      p = a.g.player.pos,
      n = q.chain,
      f = Math.max(0, Math.min(1, 1 - (q.nextLink - t) / 4));
    station.visible = n >= 0 && n < 5;
    station.rotation.z = n < 2 ? 0 : -1.22;
    truck.visible = n === 1 || n === 2;
    truck.position.set(-7 * f, 0.2, 15 - 20 * f);
    if (n === 2) {
      truck.position.set(-7, 0, -5);
      truck.rotation.z = 1.2;
    }
    copter.visible = n === 6 || n === 7;
    if (copter.visible) {
      blade.rotation.y = t * 19;
      copter.position.set(5 * Math.sin(t), n === 6 ? 10 : 10 - 9 * f, 8 * Math.cos(t));
      copter.rotation.z = n === 6 ? 0.25 : f * 5;
    }
    swarm.forEach((fish, i) => {
      fish.visible = n >= 11 && (i > 0 || n === 13);
      if (!fish.visible) return;
      const angle = t * 0.7 + 1.57 * i,
        r = i ? 4 + 2 * i : 7;
      fish.position.set(Math.sin(angle) * r, 0.62 + 0.42 * Math.cos(angle * 4), Math.cos(angle) * r);
      fish.rotation.y = angle + Math.PI / 2;
      fish.rotation.x = 0.15 * Math.sin(angle * 4);
      if (fish.position.distanceTo(p) < (i ? 1.95 : 3)) hurt(i ? 9 : 17, 'SHARK DELIVERY');
    });
  };
}
