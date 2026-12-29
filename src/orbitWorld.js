import { Vector3 as V, MathUtils } from 'three';
export const R = 23;
export const district = [
  'Clubhouse',
  'RV garage',
  'Salary Gulch',
  'Blackout mall',
  'Courthouse',
  'Balloon port',
  'Meatpacking',
  'Mayor’s bunker',
  'Grandstand',
  'Fusion garden',
  'Dead mall',
  'Moon prison',
  'North lab',
  'South bank',
];
export { combos as families } from './complaintData.js';
export const shops = ['Battery farm', 'Supermarket', 'Siege tower', 'Hospital', 'Robot works', 'Laboratory'];
export const places = district.map((name, i) => {
  const a = (i * Math.PI) / 6,
    b = i > 11 ? ((i === 12 ? 1 : -1) * Math.PI) / 2 : Math.sin(a * 3) * 0.32;
  return new V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
});
export const vec = (v) => new V(...v);
export const gap = (a, b) => R * Math.acos(MathUtils.clamp(a.dot(b), -1, 1));
const cap = (x, hi = 9999) => (Number.isFinite(x) ? MathUtils.clamp(Math.floor(x), 0, hi) : 0);
export function globeSave(v = {}) {
  const start = v?.format === 1 && Array.isArray(v?.towns) && v.towns.length === 14;
  const towns = places.map((_, i) => {
    const a = start ? v.towns[i] : null,
      side = a ? ([0, 1, 2].includes(a.side) ? a.side : 0) : i === 0 ? 1 : i === 6 ? 2 : 0;
    return {
      side,
      kind: a ? cap(a.kind, 5) : i % 6,
      rank: side ? Math.max(1, cap(a?.rank, 5)) : 0,
      life: side ? Math.max(1, a ? cap(a.life, 500) : 170) : 0,
      stock: a ? cap(a.stock, 80) : 14,
      price: a ? Math.max(1, cap(a.price, 9)) : 3,
      mood: a ? cap(a.mood, 100) : 90,
      black: cap(a?.black, 6),
    };
  });
  return {
    format: 1,
    towns,
    day: start ? cap(v.day, 1e7) : 0,
    stamp: start ? cap(v.stamp, Date.now()) : Date.now(),
    gold: start ? cap(v.gold) : 190,
    enemy: start ? cap(v.enemy) : 105,
    people: start ? cap(v.people, 150) : 12,
    dead: start ? cap(v.dead, 150) : 16,
    route: start ? cap(v.route, 1e7) : 0,
    vault: start ? cap(v.vault, 999) : 0,
    trophies:
      start && Array.isArray(v.trophies) ? [...new Set(v.trophies.map((n) => cap(n, 13)))].slice(0, 14) : [],
    medals: start ? cap(v.medals) : 0,
    garage: start ? cap(v.garage, 11) : 0,
    fallen: start ? cap(v.fallen, 999) : 0,
    headlines:
      start && Array.isArray(v.headlines)
        ? v.headlines.filter((n) => Number.isInteger(n) && n >= 0 && n < 14).slice(-8)
        : [],
  };
}
export function build(city, i, side, kind) {
  const o = city.towns[i];
  if ((o.side && o.side !== side) || o.rank >= 5) return false;
  const fee = 25 + 15 * o.rank,
    key = side === 1 ? 'gold' : 'enemy';
  if (city[key] < fee) return false;
  city[key] -= fee;
  o.kind = kind;
  o.rank++;
  o.life = 120 + 60 * o.rank;
  o.side = side;
  o.black = 0;
  return true;
}
export function economy(c) {
  c.day++;
  for (const side of [1, 2]) {
    const rows = c.towns.filter((o) => o.side === side),
      cash = side === 1 ? 'gold' : 'enemy',
      population = side === 1 ? 'people' : 'dead';
    let power = 2 + rows.filter((o) => o.kind === 0 && !o.black).reduce((s, o) => s + o.rank * 5, 0);
    c[cash] += 6 + Math.floor(c[population] / 6);
    for (const o of rows) {
      if (o.black) {
        o.black--;
        continue;
      }
      if (o.kind && power-- <= 0) continue;
      const n = o.rank;
      if (o.kind === 0) c[cash] += 3 * n;
      if (o.kind === 1) {
        const wants = Math.ceil(((10 - o.price) * n * o.mood) / 140),
          sold = Math.min(o.stock, wants);
        o.stock -= sold;
        o.mood = MathUtils.clamp(o.mood + (sold < wants ? -12 : 3), 10, 100);
        c[cash] += sold * o.price;
        if (side === 2 && o.stock < 10 && c.enemy >= 16) {
          c.enemy -= 16;
          o.stock += 16;
        }
      }
      if (o.kind === 3) c[population] += n;
      if (o.kind === 4) c[cash] += n * 5;
      if (o.kind === 5) for (const a of rows) a.life = Math.min(120 + 60 * a.rank, a.life + 4 * n);
    }
    c[population] = Math.min(150, c[population] + (rows.length ? 1 : 0));
    c[cash] = Math.min(9999, c[cash]);
  }
  // The rival council expands along neighboring roads and invests when blocked.
  const rivals = c.towns.flatMap((o, i) => (o.side === 2 ? [i] : []));
  if (!rivals.length) return;
  const free = c.towns.map((o, i) => i).filter((i) => i !== 0 && !c.towns[i].side);
  if (free.length && c.day % 2 === 0) {
    const distance = (i) => Math.min(...rivals.map((j) => gap(places[i], places[j])));
    const i = free.sort((a, b) => distance(a) - distance(b))[0];
    build(c, i, 2, [0, 1, 3, 2, 4, 5][rivals.length % 6]);
  } else {
    const i = rivals.sort((a, b) => c.towns[a].rank - c.towns[b].rank)[0];
    build(c, i, 2, c.towns[i].kind);
  }
  if (c.day % 4 === 0 && c.dead > 5) {
    const victim = c.towns.findIndex(
      (o, i) => i !== 0 && o.side === 1 && rivals.some((j) => gap(places[i], places[j]) < 18),
    );
    if (victim >= 0) {
      const target = c.towns[victim];
      target.life -= 8 + rivals.length;
      c.dead -= 2;
      if (target.life <= 0) {
        target.side = 2;
        target.rank = 1;
        target.life = 120;
        c.headlines.push(victim);
        c.headlines = c.headlines.slice(-8);
      }
    }
  }
}
export function resume(data, now = Date.now()) {
  const c = globeSave(data);
  const elapsed = Math.min(180, Math.max(0, Math.floor((now - c.stamp) / 60000)));
  for (let i = 0; i < elapsed; i++) economy(c);
  c.stamp = now;
  return c;
}
// A heading stays tangent by parallel transport along each great-circle segment.
export function travel(body, turn, metres, dt) {
  const up = vec(body.n),
    ahead = vec(body.f).applyAxisAngle(up, turn).projectOnPlane(up).normalize();
  const axis = new V().crossVectors(up, ahead).normalize(),
    theta = metres / (R + body.h);
  up.applyAxisAngle(axis, theta).normalize();
  ahead.applyAxisAngle(axis, theta).normalize();
  body.n = up.toArray();
  body.f = ahead.toArray();
  body.v -= 20 * (R / (R + body.h)) ** 2 * dt;
  body.h += body.v * dt;
  if (body.h <= 0) {
    body.h = 0;
    body.v = 0;
  }
}
export function bearing(body, i) {
  const n = vec(body.n),
    p = places[i],
    f = vec(body.f);
  return Math.atan2(new V().crossVectors(f, p).dot(n), f.dot(p));
}
export function checkpointKey(mode) {
  return 'why-orbit-v1-' + mode;
}
export const runs = [
  [
    'Ballpark Planet',
    'match',
    'Reclaim seven districts. Turn with A/D. W moves, H fires, J cycles buildings and L builds. K toggles your ride.',
  ],
  [
    'Planet of the Undead',
    'zombies',
    'Build seven districts and hold off five waves. Fallen players can evolve as undead and cure at the clubhouse.',
  ],
  [
    'The Hundred Mile Lunch',
    'match',
    'Drive the eight-stop delivery route. Collect each flag in order with L. Garage repairs cost ten coins.',
  ],
  [
    'Roadkill Express',
    'zombies',
    'Eight supply runs across the planet under siege. Drive into a flag and press L.',
  ],
  [
    'Infinite Heist',
    'match',
    'Take each marked vault with L. The alarm follows you. Return to the clubhouse to bank your run.',
  ],
  [
    'Grave Robbers',
    'zombies',
    'Rob vaults under pressure from the undead. Cash out at the clubhouse whenever you like.',
  ],
  [
    'Mutant League',
    'zombies',
    'Start undead. Hunt the living sentries. J picks a mutation and L evolves. Earn three mutations and ten eliminations.',
  ],
  [
    'Eight Hands One Mech',
    'match',
    'Share a single giant. Pilot turns and walks. Other players control limbs with H and jump. Destroy the rival citadel.',
  ],
];
