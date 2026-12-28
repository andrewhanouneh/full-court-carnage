import { group, shape, gold, black, red, white, mint } from './tour.js';
export function makeArm(parent, i, skin) {
  const o = group(parent),
    accent = [gold, mint, '#da7eff'][skin],
    steel = '#526287';
  const part = (c, x, y, z, w, h, d, f = 0) => shape(o, c, x, y, z, w, h, d, f);
  const hoop = (c, x, y, z, r) => part(c, x, y, z, r, r, 0.5, 2);
  const ball = (c, x, y, z, r) => part(c, x, y, z, r, r, r, 1);
  const bar = (x, y, z, l) => part(steel, x, y, z, 0.09, l, 0.1);
  if (![1, 5, 9, 16, 18].includes(i)) {
    part(black, 0, -0.17, 0.1, 0.25, 0.55, 0.28).rotation.x = -0.35;
    part(steel, 0, 0, -0.28, 0.48, 0.42, 1.26);
    for (const d of [-1, 1]) part(accent, d * 0.25, 0.06, -0.24, 0.035, 0.16, 0.94);
  }
  switch (i) {
    case 0:
      for (const x of [-0.17, 0.17]) part(mint, x, 0.17, -1, 0.1, 0.16, 1.74);
      for (let j = 0; j < 5; j++) hoop(accent, 0, 0.08, -0.48 - j * 0.21, 0.38);
      break;
    case 1:
      part(white, 0, 0, 0, 0.7, 0.9, 0.42);
      ball(white, 0, -0.17, -0.54, 1.06);
      hoop(mint, 0, 0.21, -0.56, 0.56).rotation.x = 1.57;
      break;
    case 2:
      part(white, 0, 0.36, -0.43, 0.79, 1.12, 0.5);
      part(black, 0, 0.51, -0.16, 0.8, 0.04, 0.06);
      bar(0.26, 0.22, -0.13, 0.32);
      break;
    case 3:
      part(white, 0, 0.58, -0.6, 1.28, 0.78, 0.07);
      part(red, 0, 0.51, -0.54, 0.58, 0.35, 0.08);
      hoop(red, 0, 0.3, -0.21, 0.37).rotation.x = 1.57;
      break;
    case 4:
      ball('#ffc299', 0, 0.51, -0.3, 0.62);
      for (let j = -1; j <= 1; j++) ball(white, j * 0.22, 0.74, -0.3, 0.37);
      for (const x of [-0.14, 0.14]) hoop(black, x, 0.5, 0.02, 0.13);
      break;
    case 5:
      part(accent, 0, -0.18, 0, 0.46, 0.7, 0.29);
      ball(white, 0, 0.19, -0.24, 0.8);
      part(black, 0, 0.23, -0.55, 0.62, 0.12, 0.87);
      hoop(red, 0, 0.17, 0.21, 0.2);
      break;
    case 6:
      for (let j = 0; j < 6; j++)
        part(steel, Math.cos(j * 1.047) * 0.3, Math.sin(j * 1.047) * 0.3, -1, 0.16, 0.16, 1.36);
      for (let j = -2; j < 3; j++) bar(j * 0.21, 0.34, -0.22, 0.48);
      part(red, 0, 0.59, -0.22, 1.1, 0.09, 0.12);
      break;
    case 7:
      for (const x of [-0.33, 0.33]) {
        part(red, x, 0.26, -0.62, 0.29, 0.38, 1.15);
        part(white, x, 0.26, -1.14, 0.3, 0.39, 0.31);
      }
      part(red, 0, 0.26, -0.1, 0.95, 0.38, 0.24);
      break;
    case 8:
      for (const x of [-0.2, 0.2]) {
        part(steel, x, 0.26, -0.82, 0.31, 0.3, 1.7);
        hoop(gold, x, 0.49, -0.5, 0.25);
      }
      break;
    case 9:
      part(accent, 0, 0.28, 0, 0.16, 1.8, 0.16);
      part('#ff409f', 0, 1.02, 0, 1.55, 0.7, 0.67);
      for (const d of [-1, 1]) ball(mint, 0.76 * d, 1.02, 0, 0.78);
      break;
    case 10:
      for (const x of [-0.35, 0.35]) {
        part(accent, x, 0.16, -0.42, 0.22, 0.24, 1);
        part(black, x, 0, -0.08, 0.18, 0.52, 0.2);
      }
      break;
    case 11:
      ball(black, 0, 0.45, -0.4, 0.83);
      for (let j = 0; j < 3; j++)
        hoop(j === 1 ? white : '#9848ff', 0, 0.45, -0.4, 0.49 + j * 0.1).rotation.y = j * 0.83;
      break;
    case 12:
      part(black, 0, 0.03, -1.35, 0.19, 0.2, 1.42);
      part(steel, 0, 0.35, -0.31, 0.37, 0.37, 0.84);
      ball(mint, 0, 0.35, 0.1, 0.32);
      break;
    case 13:
      for (let j = 0; j < 3; j++)
        part(j === 1 ? white : red, 0, 0.34, -0.3 + j * 0.14, 0.95, 0.55, 0.12).rotation.z = 0.28;
      break;
    case 14:
      part(white, 0, 0.42, -0.37, 0.89, 0.51, 0.69);
      part(black, 0, 0.4, 0, 0.7, 0.1, 0.11);
      for (let j = 0; j < 4; j++) part(white, 0, 0.7 + j * 0.017, -0.34, 0.84, 0.02, 0.64).rotation.y = 0.1 * j;
      break;
    case 15:
      part(black, 0, 0.36, -0.44, 1.22, 0.55, 0.7);
      for (let j = -5; j <= 5; j++) part(white, j * 0.104, 0.27, 0, 0.09, 0.09, 0.48);
      break;
    case 16:
      ball(accent, 0, 0, 0, 0.46);
      part(accent, 0, 0.1, -0.5, 0.16, 0.16, 0.83);
      part(accent, 0.05, 0.29, 0, 0.16, 0.45, 0.17);
      break;
    case 17:
      for (let j = 0; j < 4; j++) {
        hoop(mint, 0, 0.32 + j * 0.15, -0.32, 0.34).rotation.x = 1.57;
        ball('#ff6711', Math.sin(j * 2) * 0.16, 0.34 + j * 0.12, -0.31, 0.27);
      }
      break;
    case 18:
      for (const x of [-0.49, 0.49]) for (const d of [-1, 1]) bar(x, 0.25, 0, 2).rotation.x = d * 0.45;
      part(red, 0, 0.92, -0.34, 1.12, 0.56, 0.14);
      part(red, 0, 0.2, 0, 1.08, 0.11, 0.93);
      break;
    case 19:
      part(black, 0, 0.31, -0.37, 0.92, 0.24, 0.83);
      ball(red, 0, 0.43, -0.37, 0.61);
      for (const x of [-0.31, 0.31]) bar(x, 0.57, -0.47, 0.36);
      break;
  }
  o.scale.setScalar(0.23);
  return o;
}
