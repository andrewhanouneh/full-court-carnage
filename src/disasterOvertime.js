import {
  nearest,
  dist,
  team,
  body,
  bounded,
  front,
  toward,
  impulse,
  heading,
  block,
  mark,
  clamp,
} from './disasterSpace.js';
import { wear, world } from './scrap.js';

// Profession effects use authoritative IDs, never references to another
// player's mutable rig. The mechanic carries the actual pieces it collects.
export function salvage(o, z, b) {
  const { t, q } = o;
  const loose = nearest(z, q.scrap.filter(p=>!p.loose), 8);
  let part;
  if (loose) {
    part = loose.k;
    q.scrap.splice(q.scrap.indexOf(loose), 1);
    o.ray(z, loose, 1);
  } else if (b.rig) {
    // A mechanic can strip parked machines, but cannot strip a remote rig by
    // chasing its owner through town. Share the actual module health and pose.
    const r = b.rig,
      car = b.ride ? b : b.park && { ...b.park, id: b.id, rig: r };
    if (!car || dist(z, car) >= 6) return;
    let best = Infinity,
      slot = -1;
    r.kit.forEach((k, i) => {
      if (!k) return;
      const d = dist(z, world(car, i));
      if (d < best) {
        best = d;
        slot = i;
      }
    });
    if (slot < 0) return;
    const k = r.kit[slot];
    wear(o, car, slot, 55);
    o.ray(z, car, 1);
    if (r.kit[slot]) return;
    part = k;
    const i = q.scrap.findLastIndex((a) => a.k === k && a.at > t && (a.source===car.id && a.socket===slot || dist(a, car) < 0.1));
    if (i >= 0) q.scrap.splice(i, 1);
  }
  if (!part) return;
  z.rebuilt ??= [];
  if (z.rebuilt.length === 4) z.rebuilt.shift();
  z.rebuilt.push(part);
  z.car = true;
  z.armor = Math.min(68, z.armor + 16);
  z.rush = t + 5;
  if ([6, 13, 11, 36].includes(part)) z.turret = t + 1;
  o.note('The mechanic put your parts on company time.');
}
export function collectTax(o, z, b) {
  if (dist(z, b) > 13) return;
  const { t } = o;
  z.tax = (z.tax || 0) + Math.min(4, b.coins);
  b.coins = Math.max(0, b.coins - 4);
  b.fire = Math.max(b.fire, t + 0.45);
  b.bill = { id: z.id, by: t + 6, gun: b.tool, rounds: 2 };
  o.ray(z, b, 2);
  o.note('Two rounds impounded. Change guns, pay $3 a shot or tag the accountant.');
}
export function arrange(o, z) {
  const { q, t } = o;
  const empty = (p) => team(q).every((b) => dist(b, p) > 8);
  const a = nearest(
    z,
    q.props.filter((p) => p.site != null && p.life && empty(p)),
  );
  if (a) {
    const other = nearest(
      a,
      q.props.filter((p) => p.site != null && p.life && empty(p)),
    );
    const start = body(a.x, a.z),
      end = other || mark(q, o.rand(14), 0.44);
    function move(p, to) {
      p.x = to.x;
      p.z = to.z;
      p.v = 9;
      const row = q.city.sites[p.site];
      if (row) {
        row[1] = Math.round((p.x * 32) / q.size.x);
        row[2] = Math.round((p.z * 29) / q.size.z);
      }
      o.burst(p, 3);
    }
    move(a, end);
    if (other) move(other, start);
    o.note('An interior designer moved the neighborhood while you were out.');
    return;
  }
  const p = nearest(
    z,
    q.props.filter((p) => p.life && !p.locked),
  );
  if (p) {
    p.v = 11;
    p.vx = o.rand(29) - 14;
    p.vz = o.rand(29) - 14;
    p.base = 0;
  }
}
export function impound(o, z, b) {
  const { q, t } = o;
  if (b.captured || b.ghost || b.seat != null || b.towGuard > t) return;
  if ((b.park && dist(z, b.park) < 17) || (b.ride && dist(z, b) < 7)) {
    if (b.ride) {
      b.park = body(b.x, b.z);
      b.ride = false;
      b.v = 8;
      for (const a of team(q))
        if (a.seat === b.id) {
          a.seat = null;
          a.v = 8;
        }
    }
    b.towGuard = t + 12;
    z.tow = b.id;
    z.until = t + 7;
    z.car = true;
    z.garage = mark(q, o.rand(12), 0.76);
    o.note('A tow truck took your rig. Stop it or call the valet.');
  } else if (b.ride && dist(z, b) < 14) {
    toward(b, z, 4);
    b.stall = t + 0.5;
    o.ray(z, b, 2);
  }
}
export function shadow(o, z, b, dt) {
  const { q, t } = o;
  if (z.rebuilt && z.turret && z.turret <= t) {
    z.turret = t + 3.5;
    o.hazard(b, 2.7, 1.26, 14, 'Rebuilt mortar');
  }
  if (z.tow != null) {
    const owner = q.crew[z.tow];
    if (!owner?.park || owner.ride || owner.left || t >= z.until || dist(z, z.garage) < 1) {
      z.tow = null;
      return false;
    }
    if (!(z.stall > t)) toward(z, z.garage, dt * 8.2);
    const car = owner.park;
    toward(car, z, Math.max(0, dist(car, z) - 2.67) * Math.min(1, dt * 7));
    owner.rig.heading = heading(car, z);
    if (!(z.towFlash > t)) {
      o.ray(z, car, 2);
      z.towFlash = t + 0.23;
    }
    return true;
  }
  const trace = o.history[z.copy];
  if (z.copy == null || !trace?.length || z.past || z.stall > t) return false;
  // Follow a short, delayed segment and lead the victim at the last corner.
  const i = Math.max(0, trace.length - 8),
    then = trace[i],
    next = trace[i + 1] || then;
  const dest = bounded(q, then.x + (next.x - then.x) * 2, then.z + (next.z - then.z) * 2);
  if (dist(z, b) < 10 && dist(z, dest) > 2) toward(z, dest, dt * 4);
  z.v = clamp(z.v + dt * (then.h - z.h) * 16, -12, 12);
  if (then.fire && !(z.counter > t) && dist(z, b) < 13) {
    z.counter = t + 2.8;
    const p = bounded(q, b.x + (b.vx || 0) * 0.43, b.z + (b.vz || 0) * 0.43);
    o.hazard(p, 2.54, 1.29, 11, 'Copycat', then.tool === 8 ? 1 : 2);
  }
  return false;
}

// Hot exhaust and the house launcher's kitchen leave a small, extinguishable
// fire. The horde can learn it independently of general weapon use.
export function ignite(o, b, at, seconds) {
  const { q, t } = o;
  const fires = q.fires;
  if (fires.length >= 10) fires.shift();
  const f = { ...bounded(q, at.x, at.z), id: ++q.serial, by: b.id, until: t + seconds, next: t };
  fires.push(f);
  q.usage[4] += seconds * 0.91;
}
export function kitchen(o) {
  const { q, t } = o;
  q.fires = q.fires.filter((a) => a.until > t && !(q.tide > 1.5));
  for (const a of q.fires) {
    if (a.next > t) continue;
    a.next = t + 0.51;
    const b = q.crew[a.by];
    if (!b || b.left) continue;
    for (const z of q.mobs)
      if (z.hp > 0 && dist(a, z) < 3.4 && z.h < 2.25) {
        o.hit(z, b, z.variant === 4 ? 1 : 13);
      }
    for (const target of team(q))
      if (o.rival(b, target) && target.h < 2 && dist(target, a) < 3.4) o.hurt(target, 7, b);
  }
  for (const b of team(q)) {
    const r = b.rig;
    if (b.bill) {
      if (!q.mobs.some((z) => z.id === b.bill.id && z.hp > 0) || b.bill.rounds <= 0) b.bill = null;
      else if (t > b.bill.by) {
        b.coins = Math.max(0, b.coins - b.bill.rounds);
        o.note('Late fees • $' + b.bill.rounds + '. The receipt is on fire.');
        b.bill = null;
      }
    }
    if (b.ride && r.boost > t && r.kit.includes(1) && !(b.smoke > t)) {
      b.smoke = t + 0.42;
      ignite(o, b, front(b, r.heading + Math.PI, 2.6), 2.15);
    }
  }
}
