import { animal } from './disasterWildlife.js';
import { calamities, professions } from './disasterData.js';
import {
  mark,
  spot,
  block,
  nearest,
  body,
  bounded,
  team,
  living,
  impulse,
  carve,
  dist,
  front,
  heading,
  clamp,
} from './disasterSpace.js';

// The decade specifies the rules of the world. The day changes the catastrophe,
// the work crew, the countermeasure and the job. Every pair happens only once.
export const weeks = [
  'Opening hours',
  'Unlicensed geology',
  'Flood insurance',
  'Moving season',
  'Air superiority',
  'Night school',
  'Robot uprising',
  'Below the crust',
  'The invisible picket line',
  'Extinction week',
];
const titles = [
  [
    'Patient zero',
    'The moving van',
    'Bridges for sale',
    'The sun is loose',
    'The night manager',
    'Tow-away zone',
    'The bean stalk',
    'Last lung',
    'Canned goods',
    'Bathtub tsunami',
  ],
  [
    'Fresh fault',
    'Rock family',
    'Pothole parade',
    'Oil volcano',
    'The seismic union',
    'Land slips',
    'Lava garden',
    'Ash cloud',
    'Diamonds for soup',
    'Cracked foundations',
  ],
  [
    'First sandbag',
    'Rooftop pickup',
    'Pontoon commute',
    'Mercury rising',
    'Fishermen on strike',
    'Float parade',
    'Kelp farm',
    'Snorkel duty',
    'Salty bargains',
    'Brain drain',
  ],
  [
    'Eviction day',
    'Curbside babies',
    'Jaywalking houses',
    'The gas tax',
    'Mobile hospice',
    'The caravan',
    'Nomad orchard',
    'House breath',
    'Piano exchange',
    'Cart return',
  ],
  [
    'Hot air',
    'Paratroopers',
    'Wrong runway',
    'Kerosene weather',
    'Bird strike',
    'Flying circus',
    'Cloudberry harvest',
    'Flying zombie whales',
    'Airport prices',
    'Dessert service',
  ],
  [
    'Night watch',
    'Nocturnal family',
    'Detention',
    'Generator duty',
    'Substitute uprising',
    'School bus chase',
    'Carnivorous greenhouse',
    'Gym class',
    'Book fair',
    'Lunch special',
  ],
  [
    'Concrete printer',
    'Robot daycare',
    'Scrap bridge',
    'Battery recall',
    'Auto mechanics',
    'Factory recall',
    'Steel sprouts',
    'Pneumatic plague',
    'Junk market',
    'Planetary recall',
  ],
  [
    'Bunker fund',
    'Cave rescue',
    'Sinkhole sprint',
    'Rig on the rocks',
    'Living fossils',
    'The buried city',
    'Cavern cabbage',
    'Canary shift',
    'Minecart exchange',
    'Drain the core',
  ],
  [
    'The wall',
    'Family of mimes',
    'Invisible bypass',
    'Gas strike',
    'Silent treatment',
    'Phantom convoy',
    'Invisible fences',
    'Hold your breath',
    'Black market',
    'Executive review',
  ],
  [
    'The last wall',
    'The last families',
    'Crater crossing',
    'Petrol comet',
    'Last stand',
    'Moon landing',
    'Seed bank',
    'One good breath',
    'The last deal',
    'Earth vs. its own moon',
  ],
];

export function bulletin(day) {
  const w = Math.floor((day - 1) / 10),
    d = (day - 1) % 10;
  const storm = (d * 7 + w * 5) % 12;
  return { name: titles[w][d], week: w, beat: d, storm, job: (w * 7 + d * 4) % 15 };
}
export function dawn(o) {
  const { q, t } = o;
  const a = (q.calendar = bulletin(q.day));
  a.next = t + 2;
  a.spell = t + 4;
  a.turn = 0;
  if (q.day !== 100) q.title = 'Day ' + q.day + ' • ' + a.name;
  q.guide = weeks[a.week] + '. ' + q.guide;
  if (q.day === 48) animal(o, 2, mark(q, 2, 0.32), true);
  if (q.day === 100) {
    q.title = 'Earth vs. its own moon';
    q.guide = 'Get to orbit and break the moon’s bite before the next eclipse.';
  }
  if (q.day === 1) {
    q.spawnAt = t + 5;
    return;
  }
  const z = o.spawn(a.job, mark(q, a.beat, 0.36), a.beat > 6);
  if (z) z.foreman = true;
  if (a.week === 4) q.zero = t + 10;
  if (a.week === 6) q.adaptation = 3;
  if (a.week === 8) q.adaptation = 5;
  if (a.week === 9) q.adaptation = a.beat % 6;
}
export function daily(o) {
  const { q, t } = o,
    d = q.calendar;
  if (!d) return;
  const live = living(q);
  if (!live.length) return;
  const b = live[d.turn % live.length];
  if (t >= d.spell && q.day > 1) {
    o.catastrophe((d.storm + Math.max(0, d.turn - 1)) % 12);
    d.spell = t + Math.max(10, 25 - d.week * 1.42);
  }
  if (t < d.next) return;
  const n = d.turn++,
    p = mark(q, n + d.beat, 0.39),
    a = front(b, b.face, 4);
  d.next = t + Math.max(5.6, 11 - d.week * 0.51);
  // On the last day the moon gets the arena to itself, with the survivors'
  // stockpile firing a volley between attacks.
  if (q.day === 100) {
    if (q.boss.hp > 0 && q.city.citizens >= 3) {
      o.ray(p, q.boss, 3);
      o.hit(q.boss, b, clamp(q.city.citizens, 8, 65));
    }
    return;
  }
  switch (d.week) {
    case 0:
      if (q.day === 1) {
        o.spawn(0, p);
        break;
      }
      o.pickup(p, d.beat);
      o.spawn(d.job, spot(q));
      break;
    case 1:
      carve(o, p, 2.4 + d.beat * 0.21, 3);
      o.hazard(a, 3, 2.2, 12, 'Aftershock');
      break;
    case 2:
      q.floodUntil = t + 8;
      o.vehicle(p, heading(p, b), 12, -1, true);
      if (d.beat >= 4) animal(o, 3, spot(q));
      break;
    case 3:
      q.migration = t + 9;
      for (const prop of q.props)
        if (prop.life && !prop.tier && !prop.locked) {
          prop.v = 7;
          impulse(prop, p, 9);
        }
      break;
    case 4:
      if (q.day === 48 || n % 2 === 0) animal(o, 2, spot(q));
      for (const z of q.mobs) z.v = 13;
      break;
    case 5: {
      const z = o.spawn(14, p, true);
      if (z) z.hybrid = d.job;
      for (const a of q.mobs)
        if (a.kind === d.job) {
          a.rush = t + 7;
          a.armor = 24;
        }
      break;
    }
    case 6: {
      const z = o.spawn(1, p, true);
      if (z) {
        z.car = true;
        z.mirror = true;
        z.copy = b.id;
      }
      o.vehicle(spot(q), heading(p, b), 18, -1, true);
      break;
    }
    case 7:
      for (let j = 0; j < 3; j++) {
        const z = o.spawn(d.job, front(b, 2.1 * j, 9));
        if (z) {
          z.variant = 2;
          z.underground = t + 4;
        }
      }
      carve(o, a, 3.2, 3.6);
      break;
    case 8:
      for (const s of [-1, 1]) {
        const wall = front(a, b.face + 1.57, s * 2.1);
        block(o, bounded(q, wall.x, wall.z), 13, 3, { foe: true, expires: t + 8 });
      }
      o.spawn(5, p);
      o.spawn(6, spot(q));
      break;
    case 9:
      q.fold = t + 5;
      o.drop(a, 4, 3);
      animal(o, (d.beat + n) % 8, p, true);
      break;
  }
  if (n % 2 === 0) o.pickup(spot(q, 0.54, 0.54), (d.job + d.beat + 3) % 14);
}
