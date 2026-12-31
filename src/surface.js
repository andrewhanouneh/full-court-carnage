// One painted atlas per arena. All markings follow the simulation's floor
// vertices, including warped planets, moving organs, pits and folded maps.
import * as T from 'three';
import { seeded } from './botKit.js';

const tau = Math.PI * 2;
export function paintFloor(c, w, h, map, X, Z) {
  const rand = seeded(67231 + map * 4577),
    at = (n) => (rand() * 2 - 1) * n;
  const dark = '#16162c',
    warm = '#903541',
    marine = '#0b4569';
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(w / (2 * X), h / (2 * Z));
  const stroke = (col, a, size) => {
    c.strokeStyle = col;
    c.globalAlpha = a;
    c.lineWidth = size;
    c.stroke();
  };
  const fill = (col, a) => {
    c.fillStyle = col;
    c.globalAlpha = a;
    c.fill();
  };
  function line(x, z, u, v, size = 0.065, a = 0.2, col = dark) {
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(u, v);
    stroke(col, a, size);
  }
  function ring(x, z, r, sw = 0.1, a = 0.15, col = dark) {
    c.beginPath();
    c.arc(x, z, r, 0, tau);
    stroke(col, a, sw);
  }
  function dot(x, z, r, a, col = dark) {
    c.beginPath();
    c.arc(x, z, r, 0, tau);
    fill(col, a);
  }
  function plank(x, z, width, height, a = 0.16) {
    c.beginPath();
    c.rect(x, z, width, height);
    stroke(dark, a, 0.057);
  }
  function grid(dx, dz, draw) {
    for (let z = -Math.ceil(Z / dz) * dz; z < Z; z += dz)
      for (let x = -Math.ceil(X / dx) * dx; x < X; x += dx) draw(x, z);
  }
  function wave(x, z, n, rep, height, freq, a, col) {
    c.beginPath();
    c.moveTo(x, z);
    for (let i = 0; i < rep; i++) {
      const b = x + i * n;
      c.bezierCurveTo(b + n * 0.25, z + height, b + n * 0.75, z - height, b + n, z);
    }
    stroke(col, a, freq);
  }
  function lineSet(x, z, dx, dz) {
    for (let r = 0; r < 4; r++)
      line(x + dx * r, z + dz * r, x + dx * r - 0.48, z + dz * r + 0.42, 0.18, 0.22);
  }
  function lawn() {
    for (let i = 0; i < 1180; i++) {
      const x = at(X),
        z = at(Z);
      if (Math.min(Math.abs(x), Math.abs(z)) < 5.05) continue;
      c.beginPath();
      c.moveTo(x - 0.12, z - 0.16);
      c.lineTo(x, z);
      c.lineTo(x + 0.06, z - 0.2);
      stroke('#135432', 0.15 + rand() * 0.09, 0.058);
      if (i % 2) line(x + 0.11, z + 0.04, x + 0.18, z - 0.12, 0.05, 0.19, marine);
    }
    for (let n = 0; n < 4; n++) {
      c.rotate(Math.PI / 2);
      for (let i = 5; i <= Math.max(X, Z); i += 1.8) {
        line(i, 3.48, i, 5, 0.061, 0.16);
        line(i, -3.48, i, -5, 0.061, 0.16);
      }
      for (const z of [3.5, -3.5]) {
        line(4.6, z, X + Z, z, 0.1, 0.24);
        line(4.6, z * 1.42, X + Z, z * 1.42, 0.077, 0.18);
      }
      for (const x of [9, 20.5]) {
        const z = 2.64;
        ring(x, z, 0.52, 0.088, 0.38);
        ring(x, z, 0.37, 0.042, 0.28);
        for (let d = -0.22; d <= 0.23; d += 0.22) line(x - 0.26, z + d, x + 0.26, z + d, 0.062, 0.38);
      }
      for (const z of [-1.28, 1.87]) {
        c.beginPath();
        c.moveTo(26, z);
        c.bezierCurveTo(18, z - 0.25, 13, z + 0.9, 8, z - 0.32);
        stroke(dark, 0.15, 0.14);
      }
      for (let i = 0; i < 20; i++) {
        const x = at(X * 0.45) + X / 2,
          z = at(3);
        line(x, z, x + 0.25, z + at(0.25), 0.05, 0.14);
      }
    }
  }
  switch (map) {
    case 0:
      lawn();
      break;
    case 1: // muscular folds with a branching capillary pattern under the whale's skin
      for (let z = -Z; z < Z; z += 3.2) {
        for (const side of [-1, 1]) {
          const x = side * (3 + rand());
          c.beginPath();
          c.moveTo(side * X, z);
          c.bezierCurveTo(side * 9, z - 1.8, x, z + 4, x * 0.48, z + 1);
          stroke(warm, 0.26, 0.27);
          for (let r = 0; r < 4; r++) {
            const xx = x + side * (1 + r);
            line(xx, z + 1, xx + side * 0.85, z + 0.02, 0.099, 0.26, warm);
          }
        }
      }
      for (let i = 0; i < 470; i++) ring(at(X), at(Z), 0.06 + rand() * 0.26, 0.05, 0.18, warm);
      break;
    case 2: // patterned supermarket tiles, stock labels and trolley ruts
      grid(2.6, 2.6, (x, z) => {
        plank(x, z, 2.6, 2.6, 0.21);
        c.beginPath();
        c.moveTo(x - 0.32, z);
        c.lineTo(x, z + 0.32);
        c.lineTo(x + 0.32, z);
        c.lineTo(x, z - 0.32);
        fill(marine, 0.23);
      });
      grid(13, 13, (x, z) => {
        for (let i = 0; i < 17; i++)
          line(x + 0.68 + i * 0.16, z + 0.79, x + 0.68 + i * 0.16, z + 1.74, 0.041 + rand() * 0.086, 0.29);
      });
      for (let z = -Z; z < Z; z += 9) for (const d of [0, 0.71]) line(-X, z + d, X, z + d, 0.095, 0.15);
      break;
    case 3: // seams close at the poles
      for (let z = -Z; z < Z; z += 1.9) wave(-X, z, X * 0.25, 8, 0.66, 0.1, 0.17, marine);
      for (let x = -X; x < X; x += 6.25) line(x, -Z, x, Z, 0.06, 0.1, marine);
      for (let i = 0; i < 510; i++) {
        const x = at(X),
          z = at(Z * 0.95);
        ring(x, z, 0.15 + rand() * 0.48, 0.044, 0.17, marine);
      }
      break;
    case 4: // floor plates and cable trays, rivets at all four corners
      grid(4, 4, (x, z) => {
        plank(x + 0.04, z + 0.04, 3.92, 3.92, 0.22);
        for (const u of [0.25, 3.75]) for (const v of [0.25, 3.75]) dot(x + u, z + v, 0.086, 0.34);
        if (rand() < 0.22) lineSet(x + 1.48, z + 1.8, 0.48, 0);
      });
      for (let d = -X; d < X; d += 8) line(d, -Z, d, Z, 0.33, 0.2);
      break;
    case 5: // staggered coach planks and steel tread plate
      for (let z = -Z; z < Z; z += 0.74)
        for (let x = -6 + at(1); x < 4; x += 2.6) {
          plank(x, z, 2.6, 0.74, 0.29);
          line(x + 0.16, z + 0.36, x + 2.04, z + 0.34, 0.05, 0.14, warm);
          for (const side of [0.12, 2.48]) dot(x + side, z + 0.35, 0.056, 0.3);
        }
      grid(0.9, 0.9, (x, z) => {
        if (Math.abs(x) > 4.3) line(x, z, x + 0.24, z + 0.32, 0.09, 0.2);
      });
      for (let z = -40; z <= 40; z += 10)
        for (const v of [-0.89, 0.89]) line(-4.5, z + v, 4.5, z + v, 0.13, 0.41);
      break;
    case 6:
      for (let i = 0; i < 338; i++) {
        const x = at(X),
          z = at(Z),
          r = Math.max(0.065, rand() ** 2 * 0.81);
        dot(x, z, r, 0.19, warm);
        ring(x, z, r + 0.08, 0.07, 0.22, warm);
        c.beginPath();
        c.arc(x, z, r * 0.78, Math.PI, tau);
        stroke(warm, 0.23, Math.min(0.17, r));
      }
      break;
    case 7:
      grid(3.5, 3.5, (x, z) => plank(x, z, 3.5, 3.5));
      for (let i = 0; i < 100; i++) wave(at(20), at(Z), 2.7, 2, 0.9, 0.08 + rand() * 0.09, 0.2, marine);
      for (let z = -Z; z < Z; z += 5)
        for (const s of [-1, 1]) {
          for (let i = 0; i < 7; i++) line(21 * s, z + i * 0.17, 22 * s, z + i * 0.17, 0.086, 0.29);
          plank(s * 21 - 0.5, z - 0.15, 1.45, 1.49, 0.19);
        }
      break;
    case 8:
      for (let d = 2; d < 38; d += 4.25) ring(0, 0, d, 0.084, 0.18);
      for (let n = 0; n < 48; n++) {
        c.rotate(tau / 48);
        line(3, 0, 20, 0, 0.058, 0.14);
        c.beginPath();
        c.moveTo(24, 1.05);
        c.lineTo(25, 2.42);
        c.lineTo(26, 1.05);
        stroke(warm, 0.24, 0.27);
        for (let d = 10; d < 35; d += 10) dot(d, 0, 0.24, 0.31);
      }
      break;
    case 9:
      grid(6, 6, (x, z) => {
        plank(x, z, 6, 6, 0.17);
        ring(x + 3, z + 3, 1.34, 0.08, 0.19);
        c.save();
        c.translate(x + 3, z + 3);
        c.rotate((x > 0 ? 1 : 0) * Math.PI + ((z > 0 ? 1 : 0) * Math.PI) / 2);
        line(0, -2.2, 0, 1.87, 0.1, 0.22);
        line(-0.28, 1.6, 0, 2, 0.14, 0.3);
        line(0.28, 1.6, 0, 2, 0.14, 0.3);
        c.restore();
      });
      break;
    case 10:
      grid(6.1, 6.1, (x, z) => {
        if (Math.abs(z) > 17) {
          plank(x, z, 6.1, 2.04, 0.25);
          plank(x, z + 2.04, 6.1, 2.04, 0.25);
          plank(x, z + 4.08, 6.1, 2.04, 0.25);
          return;
        }
        c.save();
        c.translate(x + 2, z + 3);
        c.rotate(at(0.7));
        c.beginPath();
        for (let n = 0; n < 10; n++) {
          const r = n % 2 ? 0.43 : 1.03,
            a = (tau * n) / 10;
          c.lineTo(r * Math.sin(a), r * Math.cos(a));
        }
        c.closePath();
        stroke(marine, 0.24, 0.11);
        c.restore();
      });
      for (let i = 0; i < 1200; i++) {
        const x = at(X),
          z = at(17);
        line(x, z, x + 0.18, z + 0.09, 0.04, 0.16, marine);
      }
      break;
    case 11:
      for (let i = 0; i < 9; i++) {
        const r = 2 + i * 3;
        c.beginPath();
        for (let j = 0; j <= 96; j++) {
          const a = (tau * j) / 96,
            l = r + Math.sin(a * 17 + i) * 0.57;
          c.lineTo(Math.sin(a) * l, Math.cos(a) * l);
        }
        stroke(warm, 0.26, 0.17);
      }
      for (let i = 0; i < 235; i++) dot(at(X), at(Z), rand() * 0.25, 0.29, warm);
      break;
  }
  for (let i = 0; i < 2900; i++) {
    const r = 0.025 + 0.109 * rand() ** 2;
    c.globalAlpha = 0.06 + rand() * 0.11;
    c.fillStyle = dark;
    c.fillRect(at(X), at(Z), r, r * (0.48 + rand()));
  }
  c.restore();
}

export function floorPrint(q, low) {
  if (typeof document === 'undefined') return null;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = low ? 512 : 1024;
  const ctx = sheet.getContext('2d', { alpha: false });
  if (!ctx) return null;
  paintFloor(ctx, sheet.width, sheet.height, q.map, q.size.x, q.size.z);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = low ? 1 : 4;
  return texture;
}
