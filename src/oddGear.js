import { group, shape, mint, black, gold, white, red } from './tour.js';
// The firing assemblies follow the H weapon. A shared grip keeps the trigger under the same hand.
export function oddGear(parent, k) {
  const root = group(parent),
    silver = '#a3bdd9',
    accent = [mint, gold, red, '#b492ff'][k % 4];
  root.scale.setScalar(0.215);
  const box = (...args) => shape(root, ...args);
  const ball = (c, x, y, z, d) => box(c, x, y, z, d, d, d, 1);
  const loop = (c, z, d) => box(c, 0, 0.09, z, d, d, 0.46, 2);
  box(black, 0, -0.2, 0.14, 0.26, 0.67, 0.32).rotation.x = -0.2;
  if (k !== 14 && k !== 16) {
    box(silver, 0, 0, -0.34, 0.46, 0.4, 1.35);
    box(black, 0, 0.04, -0.39, 0.48, 0.24, 1.08);
    for (let i = 0; i < 4; i++) box(accent, -0.25, 0.05, -0.64 + i * 0.17, 0.045, 0.16, 0.09);
  }
  switch (k) {
    case 0:
      box('#3476ae', 0, 0.09, -0.95, 0.95, 0.77, 0.28);
      for (let i = 0; i < 4; i++) loop(i ? white : red, -1.3 + i * 0.11, 0.6 + i * 0.08);
      break;
    case 1:
      for (const side of [-1, 1]) {
        box(gold, side * 0.31, 0, -1, 0.17, 0.7, 0.24);
        ball(white, side * 0.31, 0.35, -1, 0.21);
      }
      loop(mint, -1, 0.64);
      break;
    case 2:
      for (let i = 0; i < 5; i++) loop(i % 2 ? gold : red, -0.2 - i * 0.23, 0.56 + i * 0.055);
      ball('#ed5c21', 0, 0.1, -1.3, 0.7);
      break;
    case 3:
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        box(white, 0.35 * Math.sin(a), 0.35 * Math.cos(a), -0.96, 0.13, 0.13, 1.2);
      }
      loop(red, -0.4, 0.75);
      break;
    case 4:
      box('#9c4828', 0, 0.2, -1, 1.2, 0.86, 0.5);
      for (const x of [-0.4, 0.4]) box(gold, x, 0.2, -1, 0.1, 0.88, 0.54);
      box(black, 0, 0.65, -1, 0.46, 0.13, 0.14);
      break;
    case 5:
      for (let i = 0; i < 5; i++)
        loop(i % 2 ? mint : '#8729ee', -1 - i * 0.08, 1 - i * 0.1).rotation.y = i * 0.3;
      ball(black, 0, 0.1, -1, 0.7);
      break;
    case 6:
      for (let j = -2; j <= 2; j++) {
        box('#196e98', j * 0.25, 0.24, -1, 0.23, 0.36, 0.3);
        ball(gold, j * 0.25, 0.54, -1, 0.23);
      }
      box(white, 0, 0, -1, 1.5, 0.12, 0.5);
      break;
    case 7:
      loop(gold, -1, 0.95);
      box(white, 0, 0.6, -1, 0.34, 0.34, 0.34).rotation.z = 0.78;
      break;
    case 8:
      for (const x of [-0.22, 0.22]) ball('#ff4281', x, 0.33, -0.86, 0.61);
      box(red, 0, 0.08, -0.86, 0.68, 0.68, 0.4).rotation.z = 0.785;
      break;
    case 9:
      for (let j of [-1, 1]) {
        box(silver, j * 0.23, 0.2, -1, 0.12, 0.1, 1.6).rotation.y = j * 0.44;
        box(red, j * 0.25, 0.2, -0.35, 0.41, 0.41, 0.22, 2);
      }
      break;
    case 10:
      for (let i = 0; i < 4; i++) {
        box('#cf7631', 0, 0.22, -0.5 - i * 0.25, 0.71, 0.71, 0.24);
        box('#ffdf96', 0, 0.244, -0.36 - i * 0.25, 0.57, 0.59, 0.05);
      }
      break;
    case 11:
      box('#ff791c', 0, 0.07, -0.44, 0.81, 0.73, 0.76);
      box(black, 0, 0, -1.41, 0.34, 0.38, 1.35);
      loop(mint, -2.01, 0.53);
      break;
    case 12:
      box(white, 0, 0.12, -0.97, 1.2, 0.77, 0.67);
      box(black, -0.15, 0.12, -0.62, 0.79, 0.55, 0.05);
      for (const y of [0, 0.22]) ball(red, 0.42, y, -0.61, 0.16);
      break;
    case 13:
      for (const x of [-1, 1]) box(silver, x * 0.25, 0.2, -1.14, 0.17, 0.23, 0.76).rotation.y = -x * 0.39;
      box(gold, 0, 0.2, -0.8, 0.59, 0.23, 0.19);
      break;
    case 14:
      for (const x of [-0.36, 0.36])
        for (const a of [-0.65, 0.65]) box(silver, x, 0, -0.45, 0.1, 1.33, 0.1).rotation.x = a;
      box('#286be7', 0, 0.37, -0.45, 0.9, 0.14, 0.86);
      box('#286be7', 0, 0.77, -0.09, 0.9, 0.47, 0.13);
      break;
    case 15:
      box('#455b85', 0, 0.13, -0.51, 1.2, 0.62, 0.84);
      box(white, 0, 0.62, -0.84, 0.84, 0.81, 0.04).rotation.x = -0.25;
      for (let j = 0; j < 3; j++) box(black, 0, 0.61 + j * 0.12, -0.77, 0.53, 0.035, 0.1);
      break;
    case 16:
      for (let j = 0; j < 13; j++)
        ball(
          j === 12 || j === 0 ? '#5a382a' : '#ffdb00',
          0,
          (j - 4) ** 2 * 0.017 - 0.12,
          0.26 - j * 0.16,
          0.16 + 0.29 * Math.sin((j * Math.PI) / 12),
        );
      break;
  }
  return root;
}
