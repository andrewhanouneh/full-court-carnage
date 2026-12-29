import {
  dist,
  front,
  mark,
  nearest,
  bounded,
  impulse,
  heading,
  body,
  carve,
  block,
  team,
  clamp,
} from './disasterSpace.js';

export const creatures = [
  'Romaine Rex',
  'Sir Loin of Dairy',
  'Dead Zeppelin',
  'Officer Chum',
  'The Worldling',
  'Count Curds',
  'Cold Storage',
  'Bark Code',
  'Dead Moon',
  'The Membership Inspector',
];
const roles = [6, 0, 11, 7, 3, 4, 10, 12, 9, 2];

export function animal(o, k, p, giant = false) {
  const { q, t } = o;
  if (q.mobs.filter((z) => z.species != null).length >= 5) return;
  const z = o.spawn(roles[k], bounded(q, p.x, p.z, 2), !!giant);
  if (!z) return;
  z.species = k;
  z.healthScale = giant ? 1.47 : 1;
  z.skill = t + 2.5;
  z.lunge = 0;
  z.facing = 0;
  z.hp = z.max = Math.floor((giant ? 240 : 102) * (1 + 0.13 * (team(q).length - 1)));
  return z;
}
// Wind up, advertise the lane, then commit to the target at the time of the
// warning. A side-step works even when the victim is the slowest player.
export function animalAI(o, z, b, dt) {
  const { q, t } = o,
    s = z.species;
  if (z.stall > t) {
    z.skill = Math.max(t + 1.4, z.skill);
    z.wind = 0;
    z.lunge = 0;
    return;
  }
  const d = dist(z, b);
  if (z.lunge > t) {
    z.vx = Math.sin(z.facing) * 19;
    z.vz = Math.cos(z.facing) * 19;
  } else if (!z.wind) z.facing = heading(z, b);
  if (s === 2 || s === 4) {
    z.v = 0;
    z.h = 1.7 + Math.sin(t * 2.6 + z.id) * 0.55;
  }
  if (s === 3 && q.tide > 0.45) {
    z.h = q.tide * 0.82;
    z.v = 0;
  }
  if (s === 5 && d > 11) {
    z.underground = t + 0.5;
    z.v = 0;
  }
  z.wind = clamp(1 - (z.skill - t) / 1.1, 0, 1);
  if (z.wind > 0 && !z.marked) {
    z.marked = bounded(q, b.x + clamp(b.vx * 0.35, -3, 3), b.z + clamp(b.vz * 0.35, -3, 3));
    z.facing = heading(z, z.marked);
    if (d < 22 && [0, 2, 4, 5, 6].includes(s)) o.hazard(z.marked, s === 4 ? 4 : 3, 1.15, 11, creatures[s]);
  }
  if (z.skill > t) return;
  z.skill = t + 5.7 + o.rand(15) * 0.1;
  z.wind = 0;
  const p = z.marked || b;
  z.marked = null;
  if (d > 25) return;
  switch (s) {
    case 0:
    case 3:
    case 7:
      z.lunge = t + Math.min(1, d / 19 + 0.16);
      if (s === 0) for (const a of q.props) if (a.life && dist(a, z) < 4.5) o.smash(a, b);
      if (s === 3 && d < 6) {
        b.v = 13;
        impulse(b, z, 9);
      }
      if (s === 7) {
        if (b.park) {
          Object.assign(b.park, { x: z.x, z: z.z });
          o.ray(z, b.park, 1);
        }
        if (!z.pup && q.migration > t) {
          const pup = animal(o, 7, front(z, z.facing + 1, 3));
          if (pup) {
            pup.pup = true;
            pup.healthScale = 0.62;
          }
        }
      }
      break;
    case 1:
      if (d < 5) {
        o.hurt(b, 12, z);
        b.v = 10;
        impulse(b, z, 15);
      } else {
        z.armor = Math.min(62, z.armor + 21);
        for (const side of [-1, 1]) {
          const guard = front(z, z.facing + side * 0.6, 4);
          block(o, bounded(q, guard.x, guard.z), 2, 3, { expires: t + 7, foe: true });
        }
      }
      break;
    case 2:
      for (const side of [-1, 1]) o.drop(front(p, z.facing + side * 1.57, 4.7), 3, 1);
      break;
    case 4:
      for (let i = 1; i < 5; i++) {
        const a = front(z, z.facing, 4 * i);
        carve(o, a, 1.55, 1.4);
        o.hazard(a, 2, 1.4 + 0.17 * i, 12, 'Baby breath');
      }
      break;
    case 5:
      carve(o, p, 3.2, 3.3);
      z.v = 18;
      o.burst(p, 3);
      break;
    case 6:
      if (d < 8) {
        b.stall = t + 0.75;
        impulse(b, z, -13);
        o.ray(z, b, 2);
      }
      q.icing = t + 3;
      break;
  }
}
export function condition(z) {
  return z.hp / z.max < 0.22 ? 7 : z.hp / z.max < 0.46 ? 1 : z.hp / z.max < 0.72 ? 4 : 0;
}
