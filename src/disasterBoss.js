import { finals, finale, finalRow, finalAttack, finalTick, ancestor } from './disasterFinales.js';
import { startTrial, useTrial, confiscate, freeCars, trialTick } from './disasterTrials.js';
import {
  body,
  dist,
  front,
  heading,
  nearest,
  impulse,
  toward,
  point,
  living,
  team,
  carve,
  block,
  bounded,
  spot,
} from './disasterSpace.js';
import { titans, instruments } from './disasterData.js';
import { branch, cleanDesign } from './rigLinks.js';
export const acts = [
  ['Duck tide', 'Nursery bombs', 'Balloon leak', 'Silence the squeaker'],
  ['Moving day', 'Rent hike', 'Stairwell collapse', 'Evict the building'],
  ['Pop quiz', 'Mirror squad', 'Predictive thinking', 'Erase the last thought'],
  ['Magnetic strip', 'Grand theft auto', 'Shopping cartel', 'Crash the checkout'],
  ['Frosting flood', 'Spin cycle', 'Toppling tiers', 'Eat the topper'],
  ['Mustard line', 'Cut the links', 'Double dog', 'Last bite'],
  ['The mountains bite', 'Nostril eruption', 'Orbit tax', 'Crack the core'],
  ['Singularity', 'Floating bathroom', 'Plunger salute', 'Unplug the flush'],
  ['Performance review', 'Mandatory forms', 'Middle management', 'Dissolve the board'],
];
export const bossAdvice = [
  'Ride the wave, jump over bombs, then enter the duck and press L.',
  'Climb the exposed floors on the marked side. Press L to pull supports.',
  'Your last gun and movement come back at you. Smash the copies.',
  'Break a magnet to reclaim stolen gear. Crash into checkout with L.',
  'Climb a fallen layer. Press L to throw the couple into orbit.',
  'Sever every link, then clear its offspring before the final bite.',
  'Leap the lava. Launch near the core and shoot from the air.',
  'Resist the drain. Jump to a platform and pull the plug with L.',
  'File the forms with L before the next performance review.',
];
export function newBoss(o, id, where = { x: 0, z: -6 }, max) {
  const { q, t } = o;
  const hp =
    max || Math.round((1040 + q.rate * 145 + Math.min(5, q.ng) * 95) * (1 + 0.43 * (team(q).length - 1)));
  q.boss = {
    ...body(where.x, where.z),
    id,
    leader: true,
    hp,
    max: hp,
    next: t + 5,
    phase: 0,
    broken: 0,
    wind: 0,
    attacks: 0,
    face: 0,
    stolen: [],
    trail: [],
    buds: [],
    weak: 0,
    aim: point(0, 0),
    intro: t + 2.4,
    form: false,
    links: 0,
  };
  const x = q.boss;
  x.finale = finale(q);
  if (x.finale) {
    x.receipt = -1;
    x.earth = 100;
  }
  q.title = finals[x.finale]?.name || titans[id];
  q.guide = bossAdvice[id];
  q.music = id;
  q.deadline = Math.max(q.deadline, t + 225);
  startTrial(o);
  o.news(q.title + ' • ' + (finalRow(x)?.[0] || acts[id][0]), id * 4);
}
export function weak(o) {
  const { q } = o,
    x = q.boss;
  if (x.form) return x.form;
  if (x.buds.length && x.phase === 3) return x.buds[0];
  return bounded(q, x.x + [-4, 4, 0, 0][x.phase], x.z + [0, 0, -4, 3][x.phase], 1);
}
function reimburse(o) {
  const x = o.q.boss;
  for (const [id, i, k] of x.stolen) {
    const r = o.q.crew[id]?.rig;
    if (r && r.kit[i] === 0) {
      r.kit[i] = k;
      r.health[i] = 100;
    } else if (o.q.scrap.length < 30) o.q.scrap.push({ x: x.x, z: x.z, id: ++o.q.serial, k, at: o.t });
  }
  x.stolen = [];
}
export function bossHit(o, b, amount) {
  const { t, q } = o,
    x = q.boss;
  if (!b || !x.hp || x.intro > t || x.invul > t) return;
  const near = dist(b, weak(o)) < 5.5,
    phase = x.phase;
  if (x.phase === 3 && x.buds.length) return;
  let d = amount * (near ? 1.22 : 0.72);
  if (x.id === 2 && b.tool === x.exam) d *= 0.32;
  if (x.id === 6) {
    if (b.h > 1) d *= 2.2;
    else if (phase >= 2) d *= 0.17;
  }
  if (x.form) d *= 0.45;
  if (x.weak > t) d *= 1.55;
  const gate = x.max * (0.75 - 0.25 * phase);
  const floor = gate + (x.form ? x.max * 0.12 : !x.fired ? x.max * 0.032 : 0);
  const before = x.hp;
  x.hp = Math.max(floor, x.hp - d);
  b.points += Math.ceil((before - x.hp) * 0.12);
  if (before > x.hp) {
    x.flash = t + 0.106;
    x.lastHit = b.id;
  }
  if (x.hp > gate) return;
  if (x.id === 3) {
    reimburse(o);
    freeCars(o);
  }
  if (phase === 3) {
    x.hp = 0;
    b.ko++;
    b.points += 200;
    q.city.titles |= 1 << x.id;
    q.kills++;
    q.slow = t + 1.4;
    o.news(
      (finals[x.finale]?.name || titans[x.id]) + ' defeated • The trophy is going downtown.',
      x.id * 4 + 3,
    );
    o.burst(x, 3);
    return;
  }
  x.broken |= 1 << phase;
  x.phase++;
  x.invul = t + 1;
  x.wind = 0;
  x.next = t + 3.2;
  q.slow = t + 0.72;
  o.burst(x, 2);
  o.news(
    (finals[x.finale]?.name || titans[x.id]) + ' • ' + (finalRow(x)?.[0] || acts[x.id][x.phase]),
    x.id * 4 + x.phase,
  );
  const side = phase === 0 ? -1 : 1;
  if (x.id === 1 || x.id === 4 || x.id === 7) {
    const a = bounded(q, x.x + side * (4 + phase), x.z + 2);
    block(o, a, x.id === 4 ? 17 : x.id === 7 ? 16 : 4, 6, { platform: true, h: 0, boost: 14, locked: true });
    o.drop(a, 3, x.id === 4 ? 2 : 1);
  }
  if (x.id === 5) {
    for (let j = 0; j < 2; j++) {
      const pos = front(x, phase + j * Math.PI, 5);
      const z = o.spawn(4, bounded(q, pos.x, pos.z), true);
      if (z) {
        z.sausage = true;
        z.hp = z.max = 55 + q.rate * 5;
        x.buds.push({ id: z.id, x: z.x, z: z.z });
      }
    }
  }
  if (x.id === 2) {
    x.exam = b.histogram?.indexOf(Math.max(...b.histogram)) ?? b.tool;
    o.echo(b, true);
    const z = o.spawn(13, front(x, x.face, 4), true);
    if (z) {
      z.copy = b.id;
      z.mirror = b.ride;
    }
  }
  startTrial(o);
  if (x.id === 6 && x.phase === 3) {
    q.zero = t + 10;
    o.burst(x, 1);
  }
}
export function bossUse(o, b) {
  const { q, t } = o,
    x = q.boss,
    p = weak(o);
  if (dist(b, p) > 4.5) return o.note('Follow the gold trail to the exposed part');
  if (x.form) {
    useTrial(o, b);
    if (x.id === 3) reimburse(o);
    return;
  }
  if (x.buds.length && x.phase === 3) {
    const a = q.mobs.find((z) => z.id === x.buds[0].id);
    if (a) o.hit(a, b, 39);
    return;
  }
  if (x.id === 6) {
    b.v = 18;
    b.orbit = t + 3;
  }
  x.weak = t + 2.4;
  o.ray(b, x, 3);
  o.bossHit(b, 26);
}
function attack(o, x, b) {
  const { q, t } = o,
    p = x.phase,
    a = x.aim,
    n = x.attacks++;
  if (x.finale) return finalAttack(o, x, b);
  if (q.task === 'past') ancestor(o, x, b);
  switch (x.id) {
    case 0:
      if (p === 0 || p === 3) {
        q.surge = { x: x.x, z: x.z, start: t, hit: [] };
        q.floodUntil = t + 3;
      }
      if (p >= 1)
        for (let j = 0; j < 5 + p * 2; j++)
          o.hazard(
            front(x.decoy > t ? x : a, j * 2.4, j ? 2.2 + 1.41 * (j % 5) : 0),
            2.5,
            0.84 + j * 0.14,
            16,
            'Duckling',
          );
      if (p >= 2 && !(x.leak > t)) {
        x.vx = 16 * Math.cos(t);
        x.vz = 16 * Math.sin(t);
        x.v = 12;
      }
      break;
    case 1:
      if (!p) {
        for (let i = -1; i < 2; i++) o.drop(front(a, Math.PI / 2, i * 4), 2.6, 0);
      } else if (p === 1)
        for (const u of living(q)) {
          u.coins = Math.max(0, u.coins - (x.union ? 2 : 5));
          o.ray(x, u, 2);
        }
      else {
        for (const u of q.props.filter((p) => p.tier && p.life).slice(0, 3)) {
          u.life = 0;
          o.burst(u, 0);
        }
        o.hazard(a, 5, 1.15, 18, 'Eviction');
      }
      break;
    case 2:
      x.exam = b.histogram?.indexOf(Math.max(...b.histogram)) ?? b.tool;
      if (p > 0) o.echo(b, true);
      if (p >= 2 && !(x.blind > t))
        o.hazard({ x: b.x + b.vx * 0.77, z: b.z + b.vz * 0.77 }, 4, 0.85, 20, 'Prediction');
      else o.hazard(a, 4, 1.3, 14, 'Pop quiz');
      o.note('Resists ' + instruments[x.exam] + ' • switch with J');
      break;
    case 3:
      for (const u of living(q)) {
        if (!u.ride || !u.rig || x.jammed > t) continue;
        if (p >= 1 && x.form) {
          confiscate(o, u);
          continue;
        }
        toward(u, x, 3 + p);
        o.ray(x, u, 1);
        const i = u.rig.kit.findIndex((k) => k !== 0);
        if (i >= 0 && x.stolen.length < 10) {
          x.stolen.push([u.id, i, u.rig.kit[i]]);
          u.rig.kit[i] = 0;
          u.rig.health[i] = 0;
        }
      }
      for (let j = -1; j <= 1; j++) o.vehicle(x, x.face + j * 0.2, 13 + p * 2, -1);
      break;
    case 4:
      q.floodUntil = t + 4;
      q.icing = t + 4;
      for (let j = 0; j < 4 + p; j++) o.hazard(front(x, n + j * 1.5, 5 + 2 * p), 3, 1.2, 15, 'Icing');
      if (p > 1) o.drop(a, 4, 2);
      break;
    case 5:
      for (let j = 0; j < 5; j++)
        o.hazard(front(a, x.face, (j - 2) * 3.25), 2.3, 0.92 + j * 0.18, 16, 'Mustard');
      break;
    case 6:
      if (p === 0) for (const u of living(q)) o.hazard(u, 3, 1.1, 15, 'Teeth');
      else if (p === 1) {
        for (let j = 0; j < 7; j++) o.drop(front(x, t + j * 2.4, 7), 3, 3);
      } else {
        q.zero = t + 5;
        for (const u of living(q)) {
          impulse(u, x, 18);
          u.v = 13;
        }
        o.hazard(a, 6, 1.8, 24, 'Sneeze');
      }
      break;
    case 7:
      if (p >= 1) {
        block(o, a, 16, 5, { platform: true, boost: 13, h: 8 });
        o.drop(a, 4, 1);
      }
      if (p >= 2) for (const u of living(q)) o.hazard(u, 2.9, 1.36, 20, 'Plunger');
      x.flush = t + 2.4;
      break;
    case 8:
      if (p === 0) {
        x.review = t + 1.2;
        b.stall = t + 0.8;
        o.note('Performance review • Needs more screaming');
      } else {
        const z = o.spawn([2, 6, 14][p - 1], front(x, x.face, 4), true);
        if (z) z.manager = p;
      }
      for (const u of q.mobs.slice(0, 5)) {
        u.armor = 24 + 9 * p;
        u.rush = t + 3;
      }
      o.hazard(a, 3.5, 1.25, 15, 'Review');
      break;
  }
}
export function bossTick(o, dt) {
  const { q, t } = o,
    x = q.boss;
  if (q.surge && !x?.hp) {
    const wave = q.surge,
      r = (t - wave.start) * 9;
    for (const z of q.mobs)
      if (Math.abs(dist(z, wave) - r) < 1.3 && !wave.hit.includes('m' + z.id)) {
        wave.hit.push('m' + z.id);
        o.hit(z, q.crew[wave.hit[0]], 30);
        z.v = 11;
      }
    if (r > 38) q.surge = null;
  }
  if (!x?.hp) return;
  const b = nearest(x, living(q));
  if (!b) return;
  x.buds = x.buds.flatMap((u) => {
    const z = q.mobs.find((a) => a.id === u.id && a.hp > 0);
    return z ? [{ id: z.id, x: z.x, z: z.z }] : [];
  });
  if (x.intro > t) return;
  trialTick(o, x, t);
  if (x.finale) finalTick(o, x);
  if (x.form && t > x.form.until) {
    o.hazard(x.form, 4, 2, 16, 'Overdue');
    x.form.until = t + 9;
  }
  x.face = heading(x, b);
  if (!x.form && !x.buds.length && dist(x, b) > 6 && x.id !== 6 && x.wind < 0.1)
    toward(x, b, dt * (1.45 + 0.42 * x.phase));
  if (x.id === 7 && !(x.plug > t))
    for (const u of living(q)) if (!u.h) toward(u, x, dt * (x.flush > t ? 8 : 2));
  if (x.id === 4 && q.icing > t)
    for (const u of living(q))
      if (!u.h) {
        u.vx += Math.sin(t) * dt * 22;
        u.vz += Math.cos(t) * dt * 22;
      }
  if (q.surge) {
    const r = (t - q.surge.start) * 9;
    for (const u of living(q))
      if (!q.surge.hit.includes(u.id) && Math.abs(dist(q.surge, u) - r) < 1.2 && u.h < 1.5) {
        o.hurt(u, 18, x);
        impulse(u, x, 18);
        q.surge.hit.push(u.id);
      }
    if (r > 38) q.surge = null;
  }
  if (dist(x, b) < 2.85 && b.h < 2 && !(b.bossBump > t)) {
    b.bossBump = t + 1.3;
    o.hurt(b, 13, x);
    impulse(b, x, 10);
  }
  o.physics(x, dt);
  if (x.next - t < 1.35) {
    if (!x.wind) x.aim = point(b.x, b.z);
    x.wind = Math.min(1, Math.max(0.001, 1 - (x.next - t) / 1.35));
  }
  if (t >= x.next) {
    attack(o, x, b);
    x.fired++;
    x.wind = 0;
    x.next = t + Math.max(2.6, 4.8 - 0.5 * x.phase - 0.15 * q.rate);
  }
}
