import {
  front,
  dist,
  living,
  nearest,
  heading,
  carve,
  impulse,
  point,
  block,
  bounded,
  mark,
} from './disasterSpace.js';
import { animal } from './disasterWildlife.js';
import { instruments } from './disasterData.js';
export const finals = {
  moon: {
    name: 'Earth vs. its own moon',
    model: 8,
    rows: [
      [
        'Bite radius',
        'Load a lunar anchor',
        'Pin the jaw',
        'Anchor the jaws. The moon leaves a crater where you were standing.',
      ],
      [
        'Grave tide',
        'Plug the east crater',
        'Plug the west crater',
        'Seal the craters to drain the tide. Jump over the debris.',
      ],
      [
        'The dark side',
        'Build the rocket',
        'Ride the booster',
        'Follow the gold trail. Shoot the bad eye from orbit.',
      ],
      [
        'Bad moon falling',
        'Arm the mass driver',
        'Launch the lifeboat',
        'Fire from orbit before the next meteor shower.',
      ],
    ],
  },
  check: {
    name: 'The Membership Inspector',
    model: 9,
    rows: [
      [
        'Show me the receipt',
        'Find the receipt',
        'Scan the barcode',
        'Take the receipt to the reader. Jump over the scanner beam.',
      ],
      [
        'Unpaid samples',
        'Find the sample tray',
        'Refund the samples',
        'Return every free sample before the carts catch you.',
      ],
      [
        'Price check',
        'Cut the paper roll',
        'Cross out the fine print',
        'Take the paper to the cutter. Stay ahead of the roll.',
      ],
      [
        'No returns',
        'Borrow the manager’s pen',
        'Cancel the membership',
        'Sign the cancellation. The inspector has no jurisdiction outside the store.',
      ],
    ],
  },
};
export const finale = (q) => (q.type === 'campaign' && q.index === 0 ? 'check' : q.day === 100 ? 'moon' : '');
export const finalRow = (x) => finals[x.finale]?.rows[x.phase];
export function finalStage(o, b, x) {
  const { q, t } = o,
    p = x.phase,
    i = x.sequence;
  if (x.finale === 'check') {
    if (i === 0) {
      x.receipt = b.id;
      b.shield = t + 1.78;
    } else {
      x.receipt = -1;
      x.recall = t + 3.4;
      if (p === 1) q.traffic = q.traffic.filter((a) => a.owner >= 0);
      if (p === 2) for (const a of q.hazards) if (a.label === 'Fine print') a.damage = 0;
      b.coins += 7 + p;
      o.burst(b, 3);
    }
  }
  if (x.finale === 'moon') {
    if (i === 0) {
      x.cannon = point(b.x, b.z);
      b.shield = t + 1;
    } else {
      if (!p) x.jaw = true;
      if (p === 1) q.floodUntil = 0;
      if (p >= 2) {
        b.v = 23;
        b.orbit = t + 4;
        b.rig.boost = t + 2;
      }
      x.earth = Math.min(100, x.earth + 12);
      o.ray(x.cannon, x, 3);
    }
  }
}
export function finalAttack(o, x, b) {
  const { q, t } = o,
    p = x.phase,
    a = x.aim;
  if (x.finale === 'check') {
    x.scan = t + 2.67;
    x.read = [];
    x.bar = heading(x, a);
    if (p === 0 || p === 3)
      for (let i = -1; i <= 1; i++) o.hazard(front(a, x.face + 1.57, i * 4), 2.48, 1.46, 12, 'No receipt');
    if (p === 1)
      for (let j = -2; j < 3; j++) {
        const v = front(x, x.face + 1.57, j * 2.76);
        o.vehicle(v, x.face, 16, -1, true);
      }
    if (p >= 2)
      for (let i = 0; i < 5; i++)
        o.hazard(front(x, x.face, 3.52 * (i + 1)), 2.63, 1.08 + 0.24 * i, 14, 'Fine print');
    if (p === 3) {
      const z = o.spawn(2, mark(q, 1), true);
      if (z) {
        z.inspector = true;
        z.car = true;
      }
    }
    return;
  }
  if (x.finale === 'moon') {
    if (p === 0) {
      if (!x.jaw) carve(o, a, 4.2, 3.7);
      o.hazard(a, 4.39, 1.53, 18, 'Lunar bite');
    } else if (p === 1) {
      q.floodUntil = t + 4;
      for (let i = 0; i < 3; i++) o.spawn(4, front(x, i * 2.1, 6));
    } else if (p === 2) {
      q.zero = t + 7;
      animal(o, 2, front(x, x.face, 6));
      for (const u of living(q)) o.hazard(u, 3.7, 1.8, 12, 'Eclipse');
    } else {
      for (let i = 0; i < 7; i++) o.drop(i ? front(a, i * 1.05, 6.3) : a, 3.4, 3);
      x.impact = t + 2.1;
    }
    x.earth = Math.max(0, x.earth - (x.form ? 16 : 6));
    if (!x.earth) {
      q.fold = t + 6;
      x.earth = 32;
      for (const u of living(q)) o.hurt(u, 14, x);
    }
  }
}
export function finalTick(o, x) {
  const { q, t } = o;
  if (x.scan > t) {
    x.angle = x.bar + 1.27 - (x.scan - t) * 0.952;
    for (const b of living(q)) {
      const d = dist(x, b),
        e = heading(x, b) - x.angle;
      if (
        d < 18 &&
        Math.cos(e) > 0 &&
        Math.abs(Math.sin(e) * d) < 0.92 &&
        b.h < 1.09 &&
        !x.read.includes(b.id)
      ) {
        x.read.push(b.id);
        o.hurt(b, x.recall > t ? 3 : 13, x);
        b.v = 9;
        impulse(b, x, 9);
      }
    }
  }
}
export function ancestor(o, x, b) {
  const { q, t } = o,
    gun = q.city.legacyGun,
    p = x.aim;
  o.news('Your old city fired ' + instruments[gun]);
  const angle = heading(x, p);
  switch (gun) {
    case 0:
    case 8:
    case 9:
    case 15:
      o.drop(p, 4.5, gun === 0 ? 0 : gun === 8 ? 1 : 3);
      break;
    case 1:
    case 14:
      for (let j = -1; j < 2; j++) o.vehicle(front(x, angle + 1.57, j * 2.5), angle, 18, -1, gun === 14);
      break;
    case 2:
    case 7:
    case 13:
      for (const a of living(q)) {
        o.ray(x, a, 2);
        impulse(a, x, -15);
        if (gun === 13) {
          a.ring = t + 0.71;
          a.center = point(a.x, a.z);
        }
      }
      break;
    case 3:
    case 6:
    case 11:
    case 12:
      b.stall = t + 0.65;
      o.ray(x, b, 2);
      break;
    case 4:
      for (const a of q.props.filter((a) => a.life && !a.enemyCity).slice(0, 3)) {
        o.smash(a, b);
        a.v = 10;
      }
      o.hazard(p, 4, 1.34, 15, 'Partition');
      break;
    case 5:
      q.floodUntil = t + 5;
      q.surge = { x: x.x, z: x.z, start: t, hit: [] };
      break;
    case 10:
    case 16:
      for (const v of living(q)) o.echo(v, true);
      break;
    case 17:
      o.catastrophe(q.city.legacyPower % 12);
      break;
  }
}
