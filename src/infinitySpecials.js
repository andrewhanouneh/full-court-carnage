import { group, shape } from './tour.js';
const gold = '#ffd350',
  red = '#ff425a',
  mint = '#39f1d3',
  night = '#201c42',
  white = '#f7f2db';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const ads = [
  'Paid for by Gravity • We bring people together.',
  'Try Kevin’s cereal. Now with fewer keys.',
  'Air Funeral • Everyone gets an aisle seat.',
  'Flatpack Ambulance • Some assembly required.',
];
export function objectiveArt(parent, j) {
  const root = group(parent),
    p = (...a) => shape(root, ...a);
  switch (j) {
    case 1:
      for (let k = 0; k < 12; k++) {
        const log = p(k % 2 ? gold : red, 0, k * 0.32, 0, 2.2, 0.31, 0.68);
        log.rotation.y = k % 2 ? Math.PI / 2 : 0;
      }
      break;
    case 4:
    case 18:
      p(j === 4 ? mint : red, 0, 1.3, 0, 2.6, 2.6, 2.6, 1);
      p(gold, 0, 1.3, 0, 4, 4, 4, 2).rotation.x = 1.3;
      break;
    case 6:
      for (let i = 0; i < 7; i++)
        p(i % 2 ? night : white, (i - 3) * 0.33, 0.6, 0, 0.3, i % 2 ? 1.2 : 0.96, 1.6);
      break;
    case 10:
    case 12:
    case 17:
      p(night, 0, 1, 0, 2.4, 2, 1.5);
      for (const x of [-0.7, 0.7]) {
        p(mint, x, 1.3, 0.8, 0.68, 0.6, 0.12);
        p(red, x, 0.2, 0.8, 0.69, 0.69, 0.69, 1);
      }
      p(gold, 0, 2, 0, 2.8, 0.4, 1.8);
      break;
    case 15:
      p(gold, 0, 1, 0, 2.1, 0.96, 2.1, 1);
      p(red, 0, 0.7, 0, 2, 0.3, 2, 1);
      p(mint, 0, 0.52, 0, 2.2, 0.22, 2.2, 1);
      p(gold, 0, 0.34, 0, 2, 0.4, 2, 1);
      break;
    case 16:
      p(white, 0, 1, 0, 2, 2, 0.8);
      p(red, 0, 1, 0.42, 0.44, 1.6, 0.14);
      p(red, 0, 1, 0.42, 1.6, 0.44, 0.14);
      break;
    case 19:
      p(white, 0, 0.87, 0, 1.3, 1.8, 1.3, 1);
      p(mint, 0, 0.8, 0, 1.35, 0.5, 1.35, 1);
      break;
    case 0:
      p(red, 0, 0.58, 0, 2.4, 0.7, 1.3);
      p(red, 0, 1, -0.52, 2.4, 1.2, 0.35);
      for (const x of [-1, 1]) p(gold, x, 1, 0, 0.38, 0.4, 1.3);
      break;
    default:
      p(white, 0, 1.3, 0, 0.1, 2.6, 0.1);
      p(gold, 0.6, 2.1, 0, 1.15, 0.85, 0.16);
  }
  return { root };
}
export function equipment(parent, k) {
  const root = group(parent);
  const c = [gold, red, mint, white][k % 4];
  shape(root, night, 0, 0, 0, 0.4, 0.46, 1);
  shape(root, c, 0, 0.1, 0.53, 0.54, 0.54, 0.5, k % 4);
  if (k === 12) {
    shape(root, white, 0, 0, 1, 0.15, 0.16, 2.8);
    shape(root, white, 0, 0, 2.45, 0.75, 0.2, 1, 1);
  } else if (k === 6) shape(root, red, 0, 0.38, 0.54, 0.55, 0.26, 1.25, 1);
  else if (k === 3) shape(root, white, 0, 0.48, 0, 0.83, 0.7, 0.08);
  else if (k === 1) shape(root, gold, 0, 0.25, 0.5, 1.1, 1.1, 1.1, 2).rotation.x = 1.3;
  else for (let i = 0; i < k % 5; i++) shape(root, c, 0, 0.31, -i * 0.16, 0.28, 0.21, 0.1);
  return { root };
}
export function specials(o, dt, team) {
  const { q, t } = o;
  const age = t - q.start,
    cycle = age % 12;
  for (const b of team) {
    const map = q.map;
    if (b.h < 0.3) {
      if (map === 0 && Math.sin(age * 3) > 0.94) b.v = 7;
      if (map === 2 && Math.abs(b.z) > q.size.z - 4 && age > 16) o.hurt(b, 9);
      if (map === 5 && Math.abs(b.x) < 1.5 && b.z > 7 && !(b.lift > t)) {
        b.z = -10;
        b.v = 9;
        b.lift = t + 4;
      }
      if (map === 9 && Math.cos(age * 1.5) > 0.8 && Math.abs(b.z - 4 * Math.sin(age)) < 2) b.v = 10;
      if (map === 14 && Math.abs(b.x) < 2 && cycle > 9) o.hurt(b, 9);
      if (map === 6 && Math.abs(b.x) > q.size.x - 2 && !(b.lift > t)) {
        b.x *= -0.65;
        b.lift = t + 3;
      }
    }
    if (q.j === 7 && t >= (b.rent || 0)) {
      b.rent = t + 5;
      b.coins = Math.max(0, b.coins - 6);
      if (!b.coins) o.hurt(b, 12);
    }
    if (q.j === 15 && b.load && b.cook < t) {
      b.load = 0;
      o.note('Order expired. The customer wants a manager.');
    }
    if (q.j === 18 && cycle > 9) {
      const d = Math.max(1, Math.hypot(b.x, b.z));
      b.x -= (b.x / d) * dt * 4;
      b.z -= (b.z / d) * dt * 4;
    }
    if (q.j === 21 && age > 12 && !(b.midnight > t)) {
      o.echo(b);
      b.midnight = t + 12;
      o.note('Midnight. Yesterday is here to help.');
    }
    if (q.j === 22) {
      for (let i = 0; i < 10; i++) {
        const p = q.props[i],
          lv = q.city.lots[i];
        if (!lv || dist(p, b) > 3.3) continue;
        if (i === 1) b.shield = t + 1;
        if (i === 2) b.hp = Math.min(100, b.hp + dt * 12);
        if (i === 6) b.ride = true;
        if (i === 7 && b.power.length < 2 && !b.power.includes(1)) o.fuse(b, 1);
        if (i === 5 && b.h === 0) b.v = 13;
      }
    }
  }
  if (q.j === 17 && cycle > 9) for (const b of team) if (Math.abs(b.z) > q.size.z - 4) o.hurt(b, 18);
  if (q.j === 22 && q.mobs.length && team.length && t >= (q.siege || 0)) {
    q.siege = t + 2;
    for (let i = 0; i < 10; i++) {
      const p = q.props[i];
      if (!p.life) continue;
      const z = q.mobs.find((a) => dist(a, p) < (i === 3 ? 11 : 4));
      if (!z) continue;
      if (i === 8) z.snare = t + 2;
      else if (i === 3) {
        o.hit(z, team[0], 35);
        o.ray(p, z, 3);
      } else if (o.m.z && --p.life === 0) {
        q.city.lots[i] = 0;
        o.news('A zombie demolished lot ' + (i + 1));
      }
    }
  }
  if (q.j === 20 && t >= (q.raid || 0)) {
    q.raid = t + 7;
    const p = q.props[12 + o.rand(12)];
    o.spawn(p);
    o.spawn(p);
  }
  if (q.j === 11 && q.mobs.some((a) => dist(a, q.npc) < 2) && !(q.panic > t)) {
    q.npc.v = 9;
    q.npc.vx = 16;
    q.panic = t + 4;
    o.note('Your client has discovered danger. Again.');
  }
  if (q.j === 4 && q.done > 0) {
    const rock = { x: Math.cos(age * 1.6) * (3 + q.done), z: Math.sin(age * 1.6) * (3 + q.done) };
    for (const b of team) if (!b.h && dist(b, rock) < q.done * 0.5 + 1) o.hurt(b, 14);
    q.rock = rock;
  }
}
