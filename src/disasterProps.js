import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, mint, gold, house, hoop } from './disasterStage.js';
import { colors } from './disasterData.js';
import { tau } from './disasterSpace.js';
const steel = '#89a2b6',
  bark = '#8a4554',
  peach = '#ffbf83',
  ice = '#bafaff',
  purple = '#9260cc',
  grass = '#88de47';
const paint = [gold, pink, mint, orange, blue, purple, white];
export function eyes(p, x, y, z, s, wide = false) {
  const face = G(p, x, y, z);
  face.scale.setScalar(s);
  for (const i of [-1, 1]) {
    B(face, white, i * 0.21, 0, 0, 0.35, 0.43, 0.24, 1);
    B(face, ink, i * (wide ? 0.25 : 0.18), 0, 0.113, 0.16, 0.265, 0.1, 1);
    B(face, white, i * 0.175, 0.067, 0.17, 0.071, 0.064, 0.04, 1);
  }
  const jaw = B(face, ink, 0, -0.26, 0, 0.34, 0.15, 0.085, 1);
  return (t, speed) => {
    jaw.scale.y = 0.1 + Math.min(0.23, speed * 0.013) + 0.05 * Math.sin(8 * t);
    face.rotation.z = 0.06 * Math.sin(5 * t);
  };
}
export function goose(p, c = white) {
  const a = G(p);
  B(a, c, 0, 0.58, 0, 0.86, 0.77, 1.4, 1);
  B(a, c, 0, 1.06, 0.55, 0.35, 0.99, 0.39, 1);
  B(a, c, 0, 1.55, 0.57, 0.67, 0.68, 0.71, 1);
  B(a, orange, 0, 1.46, 1.04, 0.45, 0.18, 0.64, 1);
  for (const s of [-1, 1]) {
    B(a, ink, s * 0.215, 1.63, 0.829, 0.1, 0.135, 0.097, 1);
    B(a, ink, s * 0.2, 1.77, 0.824, 0.23, 0.055, 0.06).rotation.z = s * 0.43;
    B(a, orange, s * 0.21, 0.13, 0.035, 0.32, 0.16, 0.54, 1);
  }
  return a;
}
export function car(p, c = orange, taxi = false) {
  const a = G(p);
  B(a, ink, 0, 0.4, 0, 1.74, 0.41, 3.42);
  B(a, c, 0, 0.82, 0, 1.9, 0.74, 3.52);
  B(a, ink, 0, 1.39, -0.12, 1.62, 0.72, 1.89);
  B(a, c, 0, 1.79, -0.12, 1.77, 0.17, 2.05);
  B(a, ice, 0, 1.41, 0.84, 1.4, 0.52, 0.055);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      B(a, ink, s * 0.93, 0.47, k * 1.09, 0.44, 0.91, 0.89, 1);
      B(a, steel, s * 1.155, 0.47, k * 1.09, 0.06, 0.39, 0.39, 1);
    }
    B(a, white, s * 0.583, 0.89, 1.784, 0.43, 0.31, 0.082);
    B(a, pink, s * 0.56, 0.84, -1.8, 0.52, 0.23, 0.07);
    B(a, ice, s * 0.826, 1.42, -0.22, 0.059, 0.5, 1.51);
  }
  B(a, ink, 0, 0.68, 1.79, 0.53, 0.24, 0.05);
  if (taxi) {
    B(a, gold, 0, 2, 0, 1, 0.31, 0.43);
    B(a, ink, 0, 2, 0.22, 0.69, 0.14, 0.06);
  }
  return a;
}
export function piano(p) {
  B(p, ink, 0, 0.8, 0, 2.9, 1.25, 1.77);
  B(p, ink, 0, 1.84, -0.2, 2.94, 0.17, 2.1).rotation.x = -0.32;
  B(p, gold, 0, 1.5, 0, 2.73, 0.03, 1.33);
  B(p, white, 0, 1.11, 0.95, 2.63, 0.13, 0.52);
  for (let n = 0; n < 11; n++)
    if (n !== 3 && n !== 7) B(p, ink, (n - 5) * 0.23, 1.23, 0.92, 0.116, 0.15, 0.33);
  for (const i of [-1, 1]) B(p, bark, i * 1.2, 0.26, 0.45, 0.24, 0.53, 0.23);
}
export function furniture(p, k, c = purple) {
  switch (k) {
    case 0:
      B(p, c, 0, 0.48, 0, 2.5, 0.7, 1.21);
      B(p, c, 0, 1, -0.43, 2.52, 1, 0.43);
      for (const s of [-1, 1]) {
        B(p, c, s * 1.1, 0.88, 0, 0.47, 0.59, 1.32);
        B(p, white, s * 0.49, 0.95, -0.14, 0.58, 0.55, 0.3).rotation.z = s * 0.37;
      }
      break;
    case 1:
      B(p, bark, 0, 1.1, 0, 2.51, 0.3, 1.37);
      for (const i of [-1, 1]) for (const j of [-1, 1]) B(p, bark, i, 0.5, j * 0.52, 0.2, 1, 0.2);
      B(p, mint, 0, 1.43, 0, 0.48, 0.41, 0.48, 1);
      break;
    case 2:
      B(p, steel, 0, 0.84, 0, 0.52, 1.7, 0.54);
      B(p, steel, 0.59, 1.6, 0, 1.66, 0.47, 0.55);
      B(p, blue, 1.14, 1.28, 0, 0.53, 0.44, 0.59);
      B(p, pink, 0, 1, 0.36, 0.79, 0.79, 0.8, 2);
      break;
    case 3:
      B(p, bark, 0, 1, 0, 2.3, 1.88, 0.2);
      B(p, white, 0, 1, 0.111, 2.13, 1.72, 0.05);
      B(p, gold, -0.65, 1.55, 0.15, 0.44, 0.44, 0.11, 1);
      B(p, mint, 0.25, 0.62, 0.19, 1.48, 0.95, 0.11, 3);
      B(p, pink, -0.33, 0.51, 0.21, 1, 0.8, 0.1, 3);
      break;
    case 4:
      B(p, white, 0, 1.22, 0, 1.44, 2.47, 1.27);
      B(p, ink, 0, 1.55, 0.65, 1.39, 0.1, 0.067);
      B(p, steel, 0.56, 1.05, 0.74, 0.13, 0.63, 0.15);
      B(p, steel, 0.56, 1.95, 0.74, 0.13, 0.51, 0.15);
      B(p, pink, -0.28, 1.99, 0.67, 0.34, 0.36, 0.12).rotation.z = 0.32;
      break;
    case 5:
      B(p, steel, 0, 0.36, 0, 2.84, 0.71, 1.72);
      for (const i of [-1, 1]) for (const j of [-1, 1]) B(p, ink, i * 1.1, 0.94, j * 0.6, 0.13, 1.22, 0.13);
      break;
  }
}
function store(p, k, c) {
  if (!k) return house(p, c);
  if (k === 7) {
    B(p, bark, 0, 0.23, 0, 3, 0.46, 2.3);
    for (const i of [-0.93, 0, 0.93])
      for (const z of [-0.57, 0.57]) {
        B(p, grass, i, 0.71, z, 0.77, 0.88, 0.74, 1);
        B(p, gold, i, 1.1, z, 0.43, 0.59, 0.42, 1);
      }
    return;
  }
  if (k === 9) {
    barrier(p, c);
    return;
  }
  B(p, ink, 0, 0.12, 0, 3.16, 0.24, 2.74);
  B(p, c, 0, 1.29, 0, 2.96, 2.25, 2.5);
  B(p, white, 0, 2.4, 0, 3.23, 0.32, 2.83);
  B(p, ink, 0, 0.94, 1.29, 2.49, 1.67, 0.12);
  for (const x of [-0.69, 0.69]) B(p, ice, x, 1.16, 1.36, 1.04, 1.09, 0.05);
  switch (k) {
    case 1:
      for (let j = 0; j < 4; j++) B(p, steel, 0, 0.53 + j * 0.35, 1.41, 2.32, 0.25, 0.07);
      B(p, ink, 0, 2.92, 0, 1.18, 1.18, 1.18, 2);
      break;
    case 2:
      for (let j = -3; j <= 3; j++)
        B(p, j % 2 ? pink : white, j * 0.44, 2, 1.52, 0.47, 0.31, 0.89).rotation.x = 0.39;
      B(p, gold, 0, 2.96, 0.12, 1.87, 0.75, 0.87, 1);
      B(p, pink, 0, 2.99, 0.37, 2, 0.39, 0.81, 1);
      break;
    case 3:
      B(p, white, 0, 2.91, 0, 3.78, 1, 2.74, 3);
      B(p, gold, 0, 2.94, 1.16, 0.57, 0.57, 0.42, 1);
      for (let i = -3; i <= 3; i += 2) B(p, white, i * 0.47, 1.23, 1.43, 0.26, 2.28, 0.29);
      break;
    case 4:
      B(p, mint, 0, 3.05, 0, 1.14, 1.04, 1.14, 1);
      B(p, white, 0, 3.65, 0, 0.46, 0.69, 0.45);
      B(p, mint, 0.39, 4.52, 0, 0.47, 0.46, 0.46, 1);
      break;
    case 5:
      B(p, white, 0, 3.9, 0, 0.96, 2.81, 0.98, 1);
      B(p, pink, 0, 5.31, 0, 0.99, 1.11, 1.01, 3);
      B(p, blue, 0, 4.06, 0.47, 0.45, 0.5, 0.24, 1);
      for (const i of [-1, 1]) B(p, pink, i * 0.61, 2.97, 0, 0.68, 1.48, 0.62, 3);
      break;
    case 6:
      B(p, steel, 0, 3.62, 0, 0.59, 2.13, 0.57);
      B(p, ink, 0, 4.63, 0, 1.88, 1.21, 1.87);
      B(p, gold, 0, 4.64, 0.96, 1.14, 0.53, 0.19);
      B(p, pink, 0, 5.49, 0, 2.75, 0.75, 2.78, 3);
      break;
    case 8:
      B(p, ink, 0, 3, 0, 2.57, 0.72, 1.45);
      B(p, gold, 0, 3, 0.72, 0.85, 0.81, 0.88, 1);
      for (const i of [-1, 1]) B(p, pink, i, 3, 0.77, 0.35, 0.35, 0.21, 1);
      break;
    case 10:
      for (const i of [0, 1]) B(p, pink, 0, 3, 0.66, i ? 1.91 : 0.57, i ? 0.56 : 1.91, 0.46);
      break;
    case 11:
      B(p, ink, 0, 2.73, 0, 1.81, 0.27, 0.37);
      B(p, white, 0, 3.25, 0, 1.1, 1.08, 0.13).rotation.z = 0.26;
      B(p, mint, 0, 3.34, 0.07, 0.75, 0.16, 0.04);
      break;
  }
}
function barrier(p, c = pink) {
  for (const i of [-1, 1]) {
    B(p, ink, i * 1.31, 0.86, 0, 0.32, 1.73, 0.42);
    B(p, orange, i * 1.32, 1.81, 0, 0.37, 0.39, 0.4, 1);
  }
  for (let j = -3; j <= 3; j++)
    B(p, j % 2 ? white : c, j * 0.418, 0.97, 0, 0.47, 0.92, 0.46).rotation.z = 0.21;
}

export function propArt(parent, a) {
  const k = a.kind,
    c = a.enemyCity ? pink : a.owner != null ? colors[a.owner % 8] : paint[(a.id || 0) % 7],
    p = G(parent),
    sides = [-1, 1];
  if (k === 32) {
    B(p, ink, 0, 0.11, 0, 4.31, 0.31, 3.31);
    B(p, gold, 0, 0.31, 0, 3.64, 0.05, 0.19);
  } else if (k === 33) {
    B(p, steel, 0, 2.31, 0, 4.81, 4.67, 4.83, 3);
    B(p, white, 0, 4.15, 0, 1.92, 1.78, 1.93, 3);
  } else if (k === 34) {
    B(p, c, 0, 1, 0, 1.08, 1.54, 0.86);
    B(p, peach, 0, 2.09, 0, 1.37, 1.39, 1.21, 1);
    eyes(p, 0, 2.08, 0.53, 1.22);
  } else if (k === 35) car(p, gold, true);
  else if (k >= 36 && k <= 41) furniture(p, k - 36, c);
  else if (k >= 20) store(p, k - 20, c);
  else
    switch (k) {
      case 0:
        house(p, c);
        break;
      case 1:
        B(p, '#ed607e', 0, 1.37, 0, 2.61, 3, 2.11, 1);
        B(p, '#ae2c50', -0.55, 2.56, 0.14, 1, 1.37, 1.1, 1).rotation.z = 0.32;
        for (const i of sides) B(p, pink, 0.83 * i, 1.58, 0.05, 1.55, 1.92, 1.82, 1);
        eyes(p, 0, 1.49, 1.02, 1.75);
        break;
      case 2:
        for (const i of sides) B(p, steel, i * 1.42, 1.23, 0, 0.16, 2.48, 1.36);
        for (let j = 0; j < 3; j++) {
          B(p, white, 0, 0.23 + j * 0.82, 0, 2.96, 0.18, 1.36);
          for (let x = -1; x <= 1; x++)
            B(
              p,
              paint[(j * 2 + x + 2 + 3 * a.era) % 7],
              x * 0.78,
              0.59 + j * 0.82,
              0.2,
              0.6,
              0.65,
              0.7,
              a.era === 0 ? 1 : 0,
            );
        }
        break;
      case 3:
        B(p, ink, 0, 0.7, 0, 2.8, 1.6, 2.3, 1);
        B(p, grass, 0.34, 1.25, 0, 1.97, 1.3, 1.8, 1);
        B(p, white, 0, 2.05, 0, 1.21, 2.44, 1.71, 3);
        break;
      case 4:
        B(p, ink, 0, 1.1, 0, 2.16, 2.26, 2.16);
        for (const i of sides) {
          B(p, c, 0, 1.29, i * 1.09, 1.9, 1.41, 0.11);
          B(p, ice, i * 1.1, 1.31, 0, 0.09, 1.43, 1.87);
        }
        B(p, steel, 0, 2.31, 0, 2.42, 0.22, 2.38);
        break;
      case 5:
        B(p, bark, 0, 1.02, 0, 2.37, 2.02, 2.09);
        for (const i of sides) B(p, gold, i * 0.79, 1.03, 0, 0.23, 2.11, 2.16);
        B(p, white, 0, 0.9, 1.06, 1.18, 0.71, 0.09).rotation.z = 0.21;
        break;
      case 6:
        B(p, gold, 0, 1, 0, 2.68, 2.05, 2.31);
        for (const i of sides) {
          B(p, orange, i * 0.66, 1.22 + i * 0.35, 1.15, 0.63, 0.65, 0.11, 1);
          B(p, orange, i * 0.55, 2.03, -i * 0.33, 0.81, 0.15, 0.76, 1);
        }
        break;
      case 7:
        B(p, ink, 0, 1.5, 0, 1.85, 2.98, 1.48);
        B(p, c, 0, 1.75, 0.74, 1.6, 2.22, 0.08);
        B(p, ink, 0, 1, 0.85, 0.89, 0.47, 0.12);
        B(p, white, 0, 2.16, 0.88, 0.92, 0.31, 0.07).rotation.z = 0.44;
        break;
      case 8:
        B(p, pink, 0, 0.66, 0, 2.48, 1.47, 2.26, 1);
        B(p, gold, 0, 0.96, 0, 2.54, 0.5, 2.46, 1);
        B(p, ink, 0, 1.47, 0, 1.67, 0.56, 1.42);
        B(p, c, 0, 1.94, -0.51, 1.81, 1.22, 0.4);
        break;
      case 9:
        B(p, ink, 0, 1.21, 0, 2.13, 2.42, 2.06);
        for (const i of sides) B(p, c, i * 1, 1.23, 0, 0.33, 1.99, 1.88);
        B(p, white, 0, 1.5, 1.05, 1.36, 1.21, 0.17, 3);
        B(p, mint, 0, 0.88, 1.06, 0.44, 0.71, 0.1);
        break;
      case 10:
        B(p, c, 0, 1.13, 0, 2.23, 2.23, 2.23);
        B(p, white, 0, 1.15, 1.13, 1.86, 1.86, 0.1);
        B(p, orange, 0, 1.16, 1.22, 1.3, 1.24, 0.15, ((a.id || 0) % 3) + 1);
        break;
      case 11:
        B(p, '#70233f', 0, 1.29, 0, 2.79, 2.69, 2.79, 3);
        B(p, orange, 0, 1.29, 0, 2.32, 2.79, 2.35, 3);
        B(p, pink, 0, 2.34, 0, 0.92, 1.73, 0.91, 1);
        break;
      case 12:
        barrier(p, pink);
        break;
      case 13:
        for (const i of sides) {
          B(p, ice, i * 1.61, 1.04, 0, 0.1, 2.09, 0.12);
          B(p, ice, 0, 1.04 + i, 0, 3.31, 0.07, 0.1);
        }
        break;
      case 18:
        B(p, white, 0, 1.85, 0, 2.24, 4.73, 2.33, 3);
        B(p, pink, 0, 0.45, 0, 2.71, 1.09, 2.67, 1);
        break;
      case 17:
        B(p, white, 0, 0.61, 0, 3.44, 1.24, 3.42);
        B(p, pink, 0, 0.72, 0, 3.52, 0.28, 3.49);
        break;
      default:
        B(p, white, 0, 0.48, 0, 2.73, 0.94, 2.58);
        B(p, blue, 0, 1, 0, 1.92, 0.12, 1.91);
        break;
    }
  const legs = [];
  if (k === 0 || k >= 20) {
    for (const i of sides) {
      const foot = G(parent, i * 0.88, 0.86, 0);
      B(foot, ink, 0, -0.35, 0, 0.4, 0.78, 0.61);
      B(foot, pink, 0, -0.77, 0.2, 0.67, 0.38, 0.92);
      legs.push(foot);
    }
  }
  const cracks = [-1, 1].map((i) => {
    const b = B(p, ink, 0.47 * i, 1.1 + i * 0.38, 1.35, 0.16, 0.79, 0.12);
    b.rotation.z = 0.41 * i;
    return b;
  });
  const mouth = k === 0 ? G(p, 0, 1.84, 1.42) : null;
  if (mouth) {
    eyes(mouth, 0, 0.62, 0.22, 1.3);
    B(mouth, ink, 0, -0.09, 0, 2.1, 0.65, 0.44);
    for (let i = -2; i <= 2; i++)
      B(mouth, white, i * 0.38, 0.08, 0.22, 0.32, 0.41, 0.31, 3).rotation.x = Math.PI;
  }
  return (a, q, t) => {
    const scale = a.mini ? 0.54 : 1,
      walk = q.migration > t && !a.locked && !a.tier;
    const alive =
      q.task === 'chase' || (q.type === 'campaign' && q.index === 2) || (q.type === 'war' && q.chapter === 3);
    p.scale.set(
      scale,
      scale * (1 + (a.level - 1 || 0) * 0.23 + (k === 1 ? 0.1 * Math.sin(t * 3 + a.id) : 0)),
      scale,
    );
    p.rotation.z = a.h > 0 && !a.base ? 0.14 * Math.sin(t * 6 + a.id) : a.life < a.max * 0.49 ? 0.15 : 0;
    p.position.y = walk && legs.length ? 0.88 : 0;
    if (mouth) {
      mouth.visible = alive || walk;
      mouth.scale.y = 0.72 + Math.abs(Math.sin(4 * t + a.id)) * 0.64;
    }
    for (let i = 0; i < 2; i++) {
      cracks[i].visible = a.life / a.max < 0.9 - i * 0.34;
      const l = legs[i];
      if (l) {
        l.visible = walk;
        l.rotation.x = Math.sin(9 * t + i * Math.PI) * 0.77;
      }
    }
  };
}
export function monument(p, q, id) {
  const k = q.map,
    c = id === 0 ? mint : id === 1 ? gold : id === 2 ? blue : pink;
  const pad = hoop(p, mint, 0, 0.16, 0, 3.3);
  if (k === 0) {
    if (!id) {
      B(p, mint, 0, 1.55, 0, 2.04, 3.1, 0.36);
      B(p, ink, 0, 1.5, 0.15, 1.67, 2.81, 0.12);
      B(p, gold, 0.52, 1.49, 0.31, 0.22, 0.22, 0.25, 1);
    }
    if (id === 1) furniture(p, 4);
    if (id === 2) for (let i = 0; i < 6; i++) B(p, steel, 0, 0.25 + i * 0.3, 0, 2.19, 0.17, 0.47);
    if (id === 3) store(p, 7, c);
  } else if ((k === 7 || k === 1 || k === 6) && id % 2 === 0) {
    B(p, ink, 0, 0.4, 0, 2.34, 0.79, 2.35, 1);
    hoop(p, c, 0, 0.81, 0, 1.85);
    B(p, blue, 0, 0.81, 0, 1.61, 0.24, 1.61, 1);
  } else if (k === 9) {
    B(p, c, 0, 1.54, 0, 2.21, 2.21, 2.21, 2);
    B(p, white, 0, 1.47, 0, 0.74, 1.34, 0.42, 3).rotation.z = id * 1.57;
  } else {
    for (const s of [-1, 1]) {
      B(p, ink, s * 1.01, 1.54, 0, 0.36, 3.11, 0.47);
      B(p, c, s * 1.01, 1.74, 0.26, 0.18, 2.9, 0.12);
    }
    B(p, white, 0, 3.02, 0, 2.51, 0.48, 0.51);
    B(p, c, 0, 3.08, 0.28, 1.67, 0.24, 0.1);
  }
  return (a, q, t) => pad.scale.setScalar(3.3 + 0.19 * Math.sin(4 * t + id));
}
