import { medal } from './disasterMedals.js';
import { honorees } from './disasterPrizes.js';
import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, gold, mint, hoop, house, place } from './disasterStage.js';
import { colors } from './disasterData.js';
import { eyes, goose } from './disasterProps.js';
import { puppet, vehicleArt } from './disasterActors.js';
import { tau, front, dist, ground, point, clamp, mark } from './disasterSpace.js';
const steel = '#8c9eb2',
  frost = '#ffafb8',
  red = '#cd1441',
  leaf = '#45af72',
  ice = '#8ae5fa',
  lime = '#96fc52';
const sides = [-1, 1];
function lever(p, c) {
  B(p, ink, 0, 0.33, 0, 1.46, 0.72, 0.87);
  B(p, c, 0, 0.78, 0, 1.29, 0.28, 0.76);
  B(p, steel, 0.23, 1.49, 0, 0.17, 1.51, 0.19).rotation.z = -0.38;
  B(p, pink, 0.5, 2.19, 0, 0.61, 0.61, 0.64, 1);
}
function latch(p, id, phase, index) {
  const a = G(p);
  const high = phase > 1;
  switch (id) {
    case 0:
      if (phase === 1) {
        goose(a, index ? white : gold);
        B(a, pink, 0, 0.91, 0.21, 0.21, 0.21, 0.21);
      } else if (phase === 3) {
        if (!index) {
          B(a, orange, 0, 0.37, 0, 3.26, 0.66, 1.88, 1);
          B(a, orange, 0, 2.28, 0, 3.47, 0.91, 1.88, 1);
          for (const s of sides) B(a, white, s * 1.23, 1.98, 0, 0.51, 0.88, 0.54, 3).rotation.x = Math.PI;
        } else {
          B(a, steel, 0, 1, 0, 1.02, 2.01, 1.01);
          B(a, pink, 0, 2, 0, 1.58, 1.58, 1.58, 1);
          B(a, gold, 0, 1.56, 0.97, 1.59, 1.51, 1.55, 3).rotation.x = -1.57;
          eyes(a, 0, 2.28, 0.56, 1.06);
        }
      } else lever(a, gold);
      break;
    case 1:
      if (phase === 1 || (phase === 3 && !index)) {
        B(a, white, 0, 1.36, 0, 2.08, 2.76, 0.22);
        for (let j = 0; j < 4; j++) B(a, ink, 0, 1 + j * 0.44, 0.12, 1.51, 0.14, 0.07);
        B(a, pink, 0, 0.74, 0.17, 1.71, 0.33, 0.06).rotation.z = 0.42;
      } else if (phase === 0 && !index) {
        for (const s of sides) B(a, pink, s * 0.56, 1.3, 0, 0.44, 2.6, 0.61);
        B(a, ink, 0, 2.52, 0, 2.18, 0.31, 1.12);
      } else lever(a, orange);
      break;
    case 2:
      B(a, ink, 0, 0.67, 0, 1.88, 1.31, 0.87);
      B(a, ice, 0, 0.73, 0.46, 1.57, 0.86, 0.14);
      for (const s of sides) B(a, ink, s * 0.4, 0.72, 0.56, 0.12, 0.44, 0.08).rotation.z = -s * 0.49;
      B(a, pink, 0, 1.92, 0, 1.75, 1.11, 1.12, 1);
      for (const s of sides) B(a, frost, s * 0.56, 2.28, 0, 0.72, 0.74, 0.88, 1);
      break;
    case 3:
      if (phase === 1 && !index) {
        B(a, gold, 0, 1.21, 0, 1.75, 1.75, 0.36, 1);
        B(a, ink, 0, 1.31, 0.21, 0.25, 0.87, 0.07);
      } else {
        B(a, red, 0, 0.46, 0, 1.98, 0.48, 0.57);
        for (const s of sides) {
          B(a, pink, s * 0.73, 1.17, 0, 0.5, 1.73, 0.55);
          B(a, white, s * 0.73, 2.17, 0, 0.5, 0.39, 0.55);
        }
      }
      break;
    case 4:
      B(a, white, 0, 0.51, 0, 2.33, 1.04, 2.26);
      B(a, frost, 0, 0.86, 0, 2.44, 0.23, 2.36);
      if (phase === 0) {
        B(a, steel, 0, 1.64, 0, 0.61, 1.38, 0.16).rotation.z = 0.37;
        B(a, ink, -0.46, 2.65, 0, 0.32, 0.96, 0.29).rotation.z = 0.37;
      } else if (phase === 3)
        for (const s of sides) {
          B(a, leaf, s * 0.31, 1.74, 0, 0.18, 1.51, 0.17).rotation.z = -s * 0.39;
          B(a, pink, s * 0.59, 2.17, 0, 1.21, 1.37, 1.27, 1);
        }
      else {
        for (const s of sides) {
          B(a, pink, s * 0.54, 1.57, 0, 0.32, 1.11, 0.31);
          B(a, gold, s * 0.54, 2.42, 0, 0.51, 0.94, 0.46, 3);
        }
      }
      break;
    case 5:
      for (const s of sides) {
        B(a, steel, s * 0.45, 1.61, 0, 0.21, 2.37, 0.24).rotation.z = s * 0.31;
        B(a, gold, s * 0.76, 0.51, 0, 0.84, 0.86, 0.75, 2);
      }
      B(a, red, 0, 1.37, 0.31, 3.51, 1.05, 1.12, 1);
      break;
    case 6:
      B(a, white, 0, 1.41, 0, 1.21, 2.77, 1.24, 1);
      B(a, pink, 0, 2.6, 0, 1.08, 1.35, 1.08, 3);
      B(a, blue, 0, 1.61, 0.54, 0.61, 0.62, 0.29, 1);
      for (const s of sides) B(a, high ? gold : mint, s * 0.73, 0.61, 0, 0.71, 1.36, 0.63, 3);
      break;
    case 7:
      B(a, pink, 0, 0.4, 0, 1.68, 0.86, 1.51, 1);
      B(a, white, 0, 1.16, 0, 0.31, 1.89, 0.32);
      B(a, ink, 0, 2, 0, 0.54, 0.39, 0.54, 1);
      break;
    case 8:
      B(a, steel, 0, 0.24, 0, 1.94, 0.51, 1.24);
      B(a, white, 0, 1.66, 0.16, 1.62, 2.29, 0.22);
      for (let j = 0; j < 3; j++) B(a, ink, 0, 2.39 - 0.36 * j, 0.28, 1.14, 0.12, 0.07);
      B(a, index ? mint : pink, 0, 1.06, 0.38, 1.02, 0.55, 0.19).rotation.z = 0.34;
      break;
  }
  return (u, q, t) => {
    a.rotation.y = 0.42 * Math.sin(t * 2);
    a.position.y = 0.12 + 0.11 * Math.cos(t * 2.66);
  };
}
function chart(p) {
  const puppets = [];
  for (let i = 0; i < 7; i++) {
    const row = i === 0 ? 0 : i < 3 ? 1 : 2,
      sign = i % 2 ? 1 : -1;
    const x = i === 0 ? 0 : row === 1 ? sign * 2.58 : sign * (i > 4 ? 4.1 : 1.16),
      y = 7.92 - row * 2.71;
    const node = G(p, x, y, 0);
    B(node, ink, 0, 0.11, 0, 2.27, 2.01, 0.39);
    B(node, white, 0, 0.11, 0.22, 2.07, 1.81, 0.13);
    B(node, i === 0 ? pink : blue, 0, -0.44, 0.32, 1.35, 0.41, 0.14);
    B(node, i === 0 ? gold : mint, 0, 0.37, 0.36, 1.13, 1.08, 0.76, 1);
    eyes(node, 0, 0.41, 0.72, 0.87);
    if (i) B(node, white, 0, 1.23, 0, 0.14, 0.71, 0.14);
    puppets.push(node);
  }
  B(p, white, 0, 6.57, 0, 5.31, 0.21, 0.11);
  B(p, white, 0, 3.83, 0, 8.25, 0.21, 0.11);
  return (a, q, t) =>
    puppets.forEach((node, i) => {
      node.rotation.z = 0.08 * Math.sin(t * 5 + i);
      node.position.z = 0.71 * Math.sin(t * 2 + i);
    });
}
function gullet(p) {
  const c = G(p);
  for (let j = 0; j < 14; j++) {
    const r = (j * tau) / 14;
    B(c, j % 2 ? gold : orange, Math.sin(r) * 4.74, 1.07, Math.cos(r) * 4.74, 2.54, 2.39, 2.53, 1);
    if (j % 2 === 0) B(c, white, Math.sin(r) * 4.54, 2.47, Math.cos(r) * 4.54, 0.74, 1.29, 0.74, 3);
  }
  B(c, red, 0, 0.08, 0, 7.61, 0.31, 7.62, 1);
  return (x, q, t) => {
    c.scale.y = 1 + 0.21 * Math.sin(t * 8);
  };
}
function nozzle(p) {
  const arm = G(p);
  B(arm, ink, 0, 0.71, 0, 2.46, 1.51, 2.39, 1);
  hoop(arm, red, 0, 1.24, 0, 1.73);
  for (let n = 0; n < 4; n++)
    B(arm, orange, 0, 1.36 + n * 0.72, 0, 1.38 - 0.21 * n, 1.53, 1.37 - 0.21 * n, 3);
  return (a, q, t) => {
    arm.scale.y = 1 + 0.41 * Math.sin(t * 3);
  };
}
export function showcase(v, b, q, t) {
  const x = q.boss,
    id = x.id,
    n = x.phase,
    add = v.add;
  if (!x.hp || v.intro) return;
  if (x.finale === 'check') {
    if (x.receipt >= 0)
      add('slip', q.crew[x.receipt], (p) => {
        B(p, white, 0, 3.5, 0, 1.23, 1.73, 0.09);
        for (let j = 0; j < 7; j++)
          B(p, ink, (j - 3) * 0.139, 3.16, 0.06, 0.051 + (j % 3) * 0.028, 0.56, 0.04);
        B(p, pink, 0, 4.02, 0.07, 0.85, 0.16, 0.06);
        return (a, q, t) => (p.rotation.y = 0.41 * Math.sin(t * 3));
      });
    if (x.scan > t) {
      const sweep = add(
        'scanner',
        x,
        (p) => {
          const c = x.recall > t ? mint : pink;
          B(p, c, 0, 0.81, 8.98, 0.29, 0.23, 18);
          for (let i = 0; i < 9; i++) B(p, white, 0, 0.83, 1.34 + 2 * i, 0.38, 0.3, 0.27);
        },
        x.recall > t,
      );
      sweep.rotation.y = x.angle;
    }
  }
  if (x.finale === 'moon') {
    if (x.cannon)
      add('earthgun', x.cannon, (p) => {
        B(p, blue, 0, 0.62, 0, 1.96, 1.32, 1.73);
        for (const s of sides) B(p, ink, s * 0.49, 1.8, -0.6, 0.43, 3.87, 0.39).rotation.x = -0.76;
      });
    if (x.impact > t)
      for (let i = 0; i < 6; i++)
        add('meteor' + i, { ...front(x, (i * tau) / 6, 9), h: (x.impact - t) * 7 }, (p) => {
          B(p, ink, 0, 0, 0, 1.41, 1.5, 1.51, 1);
          B(p, orange, 0, 1.31, 0, 1.4, 2.4, 1.3, 3);
        });
  }
  if (x.form) add('control', x.form, (p) => latch(p, id, n, x.form.index), [n, x.sequence].join(), 3);
  if (id === 0 && n === 3 && x.form?.index > 0) add('inside', x, (p) => gullet(p));
  if (id === 3)
    for (const car of x.cars || []) {
      const k = car.plan;
      add(
        'caught' + car.id,
        { ...front(x, t + car.id * 2.4, 2.41), h: 3.71 + 0.51 * Math.cos(t * 4 + car.id) },
        (p) => vehicleArt(p, k, car.id, false, true),
        car.at,
        false,
        { ...k, slot: 0, health: [], spin: t * 4, heading: t + car.id },
      );
    }
  if (id === 5 && n < 3) {
    for (let j = 0; j < 10; j++) {
      const a = (j + 1) * 1.59,
        xz = front(x, Math.PI + Math.sin(t * 0.76 + j * 0.39) * 0.48, a);
      if (Math.abs(xz.x) > q.size.x || Math.abs(xz.z) > q.size.z) continue;
      add(
        'link' + j,
        xz,
        (p) => {
          B(p, j % 3 ? red : gold, 0, 0.98, 0, 1.73, 1.83, 2.46, 1);
          return (a, q, t) => (p.rotation.z = t * 0.75);
        },
        n,
        2.7,
      );
    }
  }
  if (id === 6 && !x.finale) {
    for (const k of [-1, 1]) {
      const p = front(x, k * 1.57, 3.9);
      if (x.plugs >= (k < 0 ? 1 : 2)) add('cork' + k, p, (u) => B(u, white, 0, 0.76, 0, 2.01, 1.59, 2.09, 1));
      else add('nose' + k, p, nozzle);
    }
  }
  if (id === 7 && x.flush > t)
    for (let j = 0; j < 12; j++) {
      const a = t * 4 + j * 2.39;
      add('whirl' + j, front(x, a, 2.15 + j * 0.53), (p) => {
        B(p, j % 2 ? ice : white, 0, 0.91, 0, 0.42, 0.42, 2.39, 1);
        return (b, q, t) => (p.rotation.y = t * 4 + j * 2.39 + 1.57);
      });
    }
  if (id === 8 && !x.finale && n === 3) add('board', { x: x.x, z: x.z - 2.61, h: 2.04 }, chart);
  if (id === 8 && x.review > t)
    add('review', b, (p) => {
      B(p, white, 0, 4, 0, 2.54, 1.59, 0.23);
      for (let i = 0; i < 3; i++) B(p, pink, 0, 3.54 + i * 0.46, 0.13, 1.82, 0.16, 0.06);
    });
  if (x.flash > t)
    add('impact', x, (p) => {
      const band = hoop(p, gold, 0, 1.98, 0, 5.78);
      return (a, q, t) => {
        band.position.y = 1.03 + 26 * (a.flash - t);
      };
    });
}

// A short in-engine podium shot before the match edition. Kept in the replay.
export function celebration(view, b, q, t) {
  const time = t - q.celebrate,
    still = view.still,
    add = view.add;
  const winners = honorees(q);
  const tiers = view.tiers,
    cols = Math.ceil(winners.length / tiers),
    lift = (tiers - 1) * 2.47;
  const signature = tiers + '-' + winners.map((u) => u.id).join();
  const stage = { x: 0, z: 0, h: 0.55 + Math.max(0, (q.tide || 0) - ground(q, 0, 0, t)) };
  add(
    'proscenium',
    stage,
    (p) => {
      const wide = Math.max(12, 2.67 * cols + 5);
      B(p, ink, 0, -0.3, 0, wide, 0.62, 5.3 + tiers * 2);
      B(p, pink, 0, -0.24, 2.63 + tiers, wide, 0.16, 0.2);
      B(p, ink, 0, 3.22 + lift * 0.5, -3.85, wide + 1, 7.6 + lift, 0.41);
      for (let k = 0; k < 15; k++) {
        const x = ((k - 7) * wide) / 15;
        B(p, k % 2 ? '#302554' : '#463170', x, 3.22 + lift * 0.5, -3.52, wide / 15 - 0.11, 7.38 + lift, 0.25);
        B(p, k % 2 ? gold : mint, x, 6.56 + lift, -3.23, 0.41, 0.41, 0.41, 1);
      }
      for (const side of sides) {
        const frame = G(p, side * (wide / 2 - 0.71), 0, -1);
        B(frame, ink, 0, 2.86 + lift * 0.5, 0, 0.82, 6.24 + lift, 0.81);
        for (let k = 0; k < 8 + Math.floor(lift / 0.73); k++)
          B(frame, gold, 0, 0.46 + k * 0.73, 0.44, 0.38, 0.38, 0.29, 1);
      }
    },
    signature,
  );
  for (const [i, u] of winners.entries()) {
    const row = Math.floor(i / cols),
      j = i % cols,
      n = Math.min(cols, winners.length - row * cols);
    const k = j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) : 0;
    const dx = (k - (n % 2 === 0 ? 0.5 : 0)) * 2.44;
    add(
      'podium' + i,
      stage,
      (p) => {
        p.position.set(dx, 0.14, (row - (tiers - 1) * 0.5) * 2.66 + Math.abs(k) * 0.15);
        const color = colors[u.id % 8],
          h = (!i ? 2.36 : i < 3 ? 1.63 : 0.84) + (tiers - 1 - row) * 2.47;
        B(p, ink, 0, h * 0.5 - 0.43, 0, 2.36, h + 0.73, 2.43);
        B(p, color, 0, h, 0, 2.4, 0.19, 2.48);
        const group = G(p, 0, h, 0),
          animate = puppet(group, { id: u.id, bot: u.bot }, color, still);
        const prize = G(p, -0.73, h + 0.1, 0.96);
        prize.scale.setScalar(1.88);
        const polish = medal(prize, u.award);
        if (i === 0 && q.success) {
          B(group, gold, 0, 2.77, 0, 1.61, 0.46, 1.62, 1);
          for (let n = 0; n < 5; n++)
            B(
              group,
              gold,
              0.58 * Math.cos((n * tau) / 5),
              3.04,
              0.58 * Math.sin((n * tau) / 5),
              0.43,
              0.83,
              0.44,
              3,
            );
        }
        return (a, q, t) => {
          polish(still ? 0 : t - q.celebrate);
          const jump = still ? 0 : Math.abs(Math.sin((t - q.celebrate) * 5 + i));
          group.position.y = h + 0.08 + jump * (i ? 0.51 : 1.12);
          group.rotation.z = still ? 0 : 0.22 * Math.sin(t * 6 + i);
          group.rotation.y = still ? 0 : Math.sin(t * 4) * 0.42;
          animate({ vx: jump * 9, vz: 0, v: jump * 4, fire: t + 1 }, q, still ? 0 : t);
        };
      },
      signature,
    );
  }
  if (q.success && !still)
    add('confetti', stage, (p) => {
      const bits = Array.from({ length: 64 }, (_, i) => B(p, colors[i % 8], 0, 0, 0, 0.18, 0.37, 0.08));
      return (a, q, t) => {
        const t0 = t - q.celebrate;
        bits.forEach((f, i) => {
          const d = (t0 * 0.68 + i * 0.318) % 1,
            r = 3 + (i % 6);
          f.position.set(Math.cos(i * 2.4) * r + d * 1.5, d * 11 - 1, Math.sin(i * 2.4) * r);
          f.rotation.set(i + t * 4, t * 7, i);
        });
      };
    });
  if (q.boss.broken && time < 1.8)
    add('retired', q.boss, (p) => {
      const chunks = Array.from({ length: 24 }, (_, i) =>
        B(p, [pink, gold, white, blue][i % 4], 0, 0, 0, 1.6, 0.6, 1.38),
      );
      return (a, q, t) => {
        const d = still ? 1.6 : t - q.celebrate;
        chunks.forEach((u, i) => {
          const v = (i % 4) + 3;
          u.position.set(
            d * v * Math.sin(i * 2.4),
            2.59 + Math.max(-2, 8 * d - d * d * 6) + Math.sin(i),
            d * v * Math.cos(i * 2.4),
          );
          u.rotation.set(d * v, i, d * 3);
          u.scale.y = Math.max(0.01, 1.7 - d);
        });
      };
    });
}
