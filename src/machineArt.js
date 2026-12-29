import { group, shape } from './tour.js';
const ink = '#151735',
  steel = '#6a80a7',
  light = '#e5f6ff',
  yellow = '#ffbc26',
  red = '#ff4561',
  mint = '#62ffe6',
  blue = '#3781ee';
export function mechanism(root, k, side) {
  const b = (...args) => shape(root, ...args);
  const pair = (fn) => {
    fn(-1);
    fn(1);
  };
  const bolts = () => pair((x) => b(light, x * 0.24, 0.16, 0.17, 0.1, 0.1, 0.1, 1));
  switch (k) {
    case 14:
      pair((x) => b(yellow, 0.18 * x, 0, 0, 0.3, 0.12, 0.72));
      b(steel, 0, 0.04, 0, 0.21, 0.21, 0.86, 1);
      bolts();
      break;
    case 15:
      b(ink, 0, 0, -0.14, 0.56, 0.53, 0.78);
      b(steel, 0, 0, 0.34, 0.3, 0.3, 0.56);
      b(red, 0, 0, 0.66, 0.94, 0.7, 0.24);
      bolts();
      break;
    case 16:
      b(steel, 0, 0.1, 0, 0.22, 0.77, 0.22);
      for (let n = 0; n < 3; n++) {
        const p = group(root, 0, 0.55, 0);
        p.rotation.y = (n * 2 * Math.PI) / 3;
        shape(p, ink, 0, 0, 1, 0.24, 0.076, 2);
        shape(p, yellow, 0, 0, 1.84, 0.26, 0.1, 0.27);
      }
      b(red, 0, 0.64, 0, 0.44, 0.25, 0.44, 1);
      break;
    case 17:
      b(ink, 0, 0, 0, 0.63, 0.63, 0.63, 1);
      for (let i = 0; i < 2; i++)
        b(i ? mint : red, 0, 0, 0, 0.93, 0.93, 0.93, 2).rotation.y = (i * Math.PI) / 2;
      break;
    case 18:
      b(steel, 0, 0, 0, 0.18, 0.94, 0.18);
      for (let j = 0; j < 6; j++) b(yellow, 0, -0.32 + j * 0.13, 0, 0.48, 0.48, 0.48, 2).rotation.x = 1.7;
      break;
    case 19:
      b(ink, 0, 0, 0, 0.88, 0.37, 0.6);
      for (let j = 0; j < 5; j++)
        b(steel, j * 0.1 - 0.2, 0.22, 0, 0.46, 0.46, 0.46, 2).rotation.y = Math.PI / 2;
      b(yellow, 0, 0.08, 0.52, 0.38, 0.38, 0.38, 2);
      break;
    case 20:
      b(ink, 0, 0, 0, 0.9, 0.2, 1.48);
      for (let j = 0; j < 6; j++) b(j % 2 ? yellow : steel, 0, 0.16, -0.62 + j * 0.24, 0.84, 0.14, 0.12);
      pair((x) => (b(mint, x * 0.14, 0.27, 0.16, 0.13, 0.05, 0.49).rotation.y = -x * 0.67));
      break;
    case 21:
      b(red, 0, 0, -0.28, 0.96, 0.33, 0.4);
      pair((x) => {
        b(red, x * 0.32, 0, 0.12, 0.32, 0.33, 0.63);
        b(light, x * 0.32, 0, 0.52, 0.32, 0.33, 0.2);
      });
      break;
    case 22:
      b(steel, 0, 0.44, 0, 0.05, 0.93, 0.05);
      b(red, 0, 1.4, 0, 1.22, 1.6, 1.22, 1);
      b(yellow, 0, 0.63, 0, 0.22, 0.3, 0.22, 3);
      b(light, 0.26, 1.67, 0.47, 0.13, 0.35, 0.12, 1);
      break;
    case 23:
      b(ink, 0, 0, 0, 0.7, 0.34, 0.74);
      b('#128a77', 0, 0.2, 0, 0.61, 0.08, 0.64);
      for (let i = 0; i < 3; i++) b(mint, -0.2 + i * 0.2, 0.27, 0, 0.1, 0.09, 0.11);
      break;
    case 24:
      pair((x) => {
        b(steel, x * 0.4, 0, 0, 0.13, 0.2, 1.6);
        b(yellow, x * 0.4, 0.16, 0.72, 0.18, 0.15, 0.26);
      });
      b(red, 0, 0.08, -0.6, 1, 0.2, 0.17);
      break;
    case 25:
      b(ink, 0, 0.14, 0, 1.15, 0.48, 1.24);
      b(blue, 0, 0.53, 0, 1.05, 0.89, 1.12, 1);
      b(mint, 0, 0.64, 0.24, 0.89, 0.46, 0.9, 1);
      b(yellow, 0, 0.95, 0, 0.15, 0.16, 1);
      break;
    case 26:
      b(blue, 0, 0, 0, 0.69, 0.78, 1.63, 1);
      pair((x) => b(yellow, 0, 0, x * 0.32, 0.75, 0.75, 0.75, 2));
      b(steel, 0, 0.46, 0, 0.26, 0.24, 0.26);
      break;
    case 27:
      b(steel, 0, 0, 0.65, 1.08, 1.92, 1.08, 3).rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) {
        const s = 1.11 - i * 0.17;
        b(i % 2 ? yellow : ink, 0, 0, -0.15 + i * 0.33, s, s, s, 2).rotation.y = 0.14;
      }
      break;
    case 28:
      b(yellow, 0, -0.11, 0.14, 0.3, 0.9, 0.34).rotation.x = 0.4;
      b(ink, 0, -0.4, 0.01, 0.46, 0.54, 0.47, 1);
      b(steel, 0, -0.7, -0.04, 0.31, 0.64, 0.32).rotation.x = -0.46;
      b(red, 0, -0.96, 0.2, 0.62, 0.24, 0.9);
      break;
    case 29:
    case 30: {
      const bus = k === 30,
        w = bus ? 1.54 : 1.8,
        d = bus ? 3.34 : 1.73;
      b(bus ? yellow : red, 0, 0.4, 0, w, 1.32, d);
      b(ink, 0, 0.53, 0, w + 0.06, 0.55, d + 0.05);
      for (let i = 0; i < (bus ? 4 : 2); i++)
        b(mint, 0, 0.53, ((i + 0.5) * d) / (bus ? 4 : 2) - d / 2, w + 0.1, 0.42, 0.63);
      b(light, 0, 1.09, 0, w + 0.16, 0.14, d + 0.1);
      b(blue, 0, 0.2, d / 2, 0.5, 1, 0.12);
      break;
    }
    case 31:
      b(yellow, 0, 0.34, 0, 1.88, 1.74, 1.77, 1);
      b('#ff741d', 0, 0.15, 0.95, 1.34, 0.34, 1.04, 1);
      pair((x) => {
        b(light, x * 0.37, 0.58, 0.72, 0.47, 0.53, 0.4, 1);
        b(ink, x * 0.37, 0.58, 0.92, 0.22, 0.31, 0.16, 1);
      });
      break;
    case 32:
      b(red, 0, 0.12, 0, 1.24, 0.49, 1.24, 1);
      b(light, 0, 0.18, 0, 1.2, 1.2, 1.2, 2).rotation.x = Math.PI / 2;
      b(yellow, 0, 0.35, 0, 0.78, 0.14, 0.78, 1);
      break;
    case 33:
      b(steel, 0, 0.08, 0, 4.45, 0.32, 5.9);
      pair((x) => b(light, x * 1.13, 0.26, 0, 0.1, 0.04, 5.84));
      for (let i = 0; i < 5; i++) b(yellow, 0, 0.26, i - 2, 0.16, 0.04, 0.58);
      break;
    case 34:
      b(ink, 0, 0.9, 0, 0.09, 2.4, 0.09);
      b(mint, side * 0.6, 1, 0, 1.2, 1.95, 0.13).rotation.z = 0.1 * side;
      b(yellow, 0, 2.17, 0, 0.32, 0.41, 0.32, 3);
      break;
    case 35:
      b(steel, 0, 0.3, 0, 0.12, 0.8, 0.12);
      b(blue, 0, 0.76, 0, 0.95, 0.23, 0.98);
      b(blue, 0, 1.2, -0.46, 0.95, 0.96, 0.19);
      pair((x) => b(ink, 0.49 * x, 1, 0, 0.1, 0.14, 0.67));
      break;
    case 36:
      b('#52b75d', 0, 0.24, 0.33, 1.51, 0.9, 1.83);
      b(ink, 0, 0, 0.88, 1.4, 0.59, 1);
      for (let j = 0; j < 5; j++)
        b(light, j * 0.29 - 0.58, 0.01, 1.33, 0.22, 0.46, 0.22, 3).rotation.x = Math.PI;
      pair((x) => b(yellow, x * 0.58, 0.62, 0.3, 0.38, 0.34, 0.37, 1));
      b('#54a870', 0, -0.37, 0.81, 1.56, 0.19, 1.2);
      break;
    case 37:
      pair((x) => (b(red, 0.55 * x, 0.42, 0, 1.47, 0.21, 2.13).rotation.z = -x * 0.57));
      b(steel, 0.6, 0.94, -0.47, 0.31, 0.9, 0.32);
      break;
  }
}
