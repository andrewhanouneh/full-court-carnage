import { group, shape, red, white, gold, black, mint } from './tour.js';
import { colors } from './complaintData.js';
export function comicGear(parent, k) {
  const root = group(parent),
    c = colors[k];
  root.scale.setScalar(0.216);
  const b = (col, x, y, z, w, h, d, f = 0) => shape(root, col, x, y, z, w, h, d, f);
  b(black, 0, -0.22, 0.08, 0.32, 0.78, 0.34).rotation.x = 0.15;
  b(c, 0, 0.06, -0.38, 0.6, 0.48, 1.22);
  b(black, 0, 0.1, -1, 0.5, 0.38, 0.6);
  for (const j of [-1, 1]) b(gold, j * 0.3, 0.11, -0.39, 0.07, 0.1, 0.75);
  const loop = (col, z, d) => b(col, 0, 0.14, z, d, d, 0.62, 2);
  switch (k) {
    case 0:
      for (let j = 0; j < 5; j++) loop(colors[j], -0.4 - j * 0.25, 0.65 + j * 0.05);
      break;
    case 1:
      b(white, 0, 0.38, -0.74, 1, 0.8, 0.94);
      b(red, 0, 1, -0.74, 1.54, 0.6, 1.55, 3);
      b(black, 0, 0.31, -0.24, 0.35, 0.58, 0.08);
      break;
    case 2:
      for (let i = 0; i < 6; i++) b(gold, 0, 0.38 + i * 0.065, -0.54, 0.76, 0.06, 0.63, 1);
      b(mint, 0, 0.17, -1.4, 0.92, 0.42, 0.75);
      break;
    case 3:
      for (let i = 0; i < 3; i++) b('#cb452e', 0, 0.12 + i * 0.25, -0.65, 0.76, 0.23, 1.54);
      for (let x of [-0.17, 0.17]) b(black, x, 0.6, 0.14, 0.08, 0.1, 0.06, 1);
      break;
    case 4:
      b(red, 0, 0.13, -1.3, 1.43, 1.25, 1.2, 3).rotation.x = 1.57;
      loop(white, -1.8, 1.38);
      break;
    case 5:
      b(red, 0, 0.59, -0.62, 0.55, 0.36, 1.8).rotation.x = 0.23;
      b(white, 0, 0.28, -0.63, 0.44, 0.08, 1.57);
      break;
    case 6:
      b('#cfa47a', 0, 0.34, -0.59, 1, 0.75, 0.98, 1);
      for (let x of [-0.21, 0.21]) b(black, x, 0.43, -0.15, 0.35, 0.35, 0.13, 2);
      break;
    case 7:
      b(white, 0, 0.26, -0.62, 1.38, 0.95, 1.22);
      b(black, -0.17, 0.3, 0.01, 0.84, 0.63, 0.06);
      for (let y of [0.17, 0.47]) b(red, 0.46, y, 0.04, 0.19, 0.19, 0.09, 1);
      break;
    case 8:
      loop(gold, -0.7, 1.48);
      for (let i = 0; i < 5; i++)
        b(mint, Math.sin(i * 1.25) * 0.74, 0.14 + Math.cos(i * 1.25) * 0.74, -0.7, 0.29, 0.29, 0.58);
      break;
    case 9:
      for (let j of [-1, 1]) b('#aebbd2', j * 0.27, 0.45, -0.6, 0.52, 1, 0.94);
      b(gold, 0, 1, -0.6, 0.82, 0.15, 0.31);
      break;
    case 10:
      for (let x of [-0.32, 0, 0.32]) b(white, x, 0.51, -0.77, 0.35, 0.59, 0.46, 1);
      loop(mint, -1.25, 0.98);
      break;
    case 11:
      for (let x of [-1, 1]) b(gold, x * 0.51, 0.1, -1.19, 1.2, 0.83, 0.17).rotation.y = -x * 0.49;
      break;
    case 12:
      for (let i = 0; i < 3; i++) {
        b(white, -0.15 * i, 0.42 + i * 0.13, -0.72 + i * 0.32, 1, 0.7, 0.07);
        b(red, -0.15 * i, 0.5 + i * 0.13, -0.68 + i * 0.32, 0.9, 0.12, 0.03);
      }
      break;
    case 13:
      b(white, 0, 0.36, -0.6, 0.76, 0.66, 1.43, 1);
      b(white, 0, 0.7, -1, 0.36, 1, 0.4);
      b(white, 0, 1.2, -1, 0.6, 0.56, 0.68, 1);
      b(gold, 0, 1.16, -1.42, 0.44, 0.2, 0.48);
      for (let x of [-0.28, 0.28]) b(black, x, 1.24, -1, 0.11, 0.11, 0.11, 1);
      break;
    case 14:
      b('#f87425', 0, 0.36, -0.66, 0.87, 0.87, 0.87, 1);
      loop(black, -0.66, 0.82);
      for (let i of [-1, 1]) loop(mint, -0.66, 1.38).rotation.y = i * 0.73;
  }
}
