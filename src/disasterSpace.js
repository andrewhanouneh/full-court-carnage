import { shortName } from './botKit.js'
import { arenas } from './disasterData.js';
export const tau = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const wrap = (v, r) => ((((v + r) % (2 * r)) + 2 * r) % (2 * r)) - r;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const point = (x, z) => ({ x, z });
export const body = (x = 0, z = 0) => ({ x, z, h: 0, vx: 0, vz: 0, v: 0 });
export const team = (q) => Object.values(q.crew).filter((b) => !b.left);
export const living = (q) => team(q).filter((b) => !b.ghost);
export function nearest(b, arr, limit = Infinity) {
  let best = null;
  for (const a of arr)
    if (a && a !== b) {
      const d = dist(b, a);
      if (d < limit) {
        best = a;
        limit = d;
      }
    }
  return best;
}
export function toward(b, p, step) {
  const d = dist(b, p) || 1,
    k = Math.min(1, step / d);
  b.x += (p.x - b.x) * k;
  b.z += (p.z - b.z) * k;
}
export function impulse(b, p, f) {
  const d = dist(b, p) || 1;
  b.vx = (b.vx || 0) + ((b.x - p.x) / d) * f;
  b.vz = (b.vz || 0) + ((b.z - p.z) / d) * f;
}
export const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const front = (a, angle, d) => ({ x: a.x + Math.sin(angle) * d, z: a.z + Math.cos(angle) * d });
export function bounded(q, x, z, pad = 1) {
  const { size: s, map } = q;
  if (map === 3) {
    const a = wrap(z, s.z * 2);
    return {
      x: wrap(x + (Math.abs(a) > s.z ? s.x : 0), s.x),
      z: Math.abs(a) > s.z ? Math.sign(a) * (2 * s.z - Math.abs(a)) : a,
    };
  }
  const X = s.x - pad,
    Z = s.z - pad;
  if (map === 1 || map === 6 || map === 11) {
    const f = Math.max(1, Math.hypot(x / X, z / Z));
    return { x: x / f, z: z / f };
  }
  return { x: clamp(x, -X, X), z: clamp(z, -Z, Z) };
}
export function spot(q, a = 0.75, b = 0.75) {
  const i = (q.seed % 997) * 2.39996;
  q.seed = (q.seed * 16807) % 2147483647;
  return bounded(q, Math.sin(i) * q.size.x * a, Math.cos(i) * q.size.z * b, 2);
}
export function mark(q, n, r = 0.71) {
  const a = n * 2.39996 + 0.7;
  return bounded(q, Math.sin(a) * q.size.x * r, Math.cos(a) * q.size.z * r, 2);
}
export function depth(q, x, z) {
  let h = 0;
  for (const p of q.pits || [])
    if (Math.abs(p.x - x) < p.r && Math.abs(p.z - z) < p.r && Math.hypot(p.x - x, p.z - z) < p.r)
      h = Math.min(h, -p.d);
  return h;
}
export function ground(q, x, z, t) {
  let y = 0;
  switch (q.map) {
    case 0:
      y = Math.abs(x) < 4 || Math.abs(z) < 4 ? 0 : 0.35;
      break;
    case 1:
      y = Math.abs(x) * 0.13 + Math.sin(z * 0.39 + t * 2) * 0.55 + (Math.abs(x) > 8 ? 1.3 : 0);
      break;
    case 2:
      y = Math.abs(z) > 14 ? 1.3 : 0;
      break;
    case 3:
      y = 1.15 * Math.sin(x * 0.251327) * Math.cos(z * 0.251327) + 0.6 * Math.sin(z * 0.377);
      break;
    case 4:
      y = Math.abs(x) > 11 && Math.abs(z) > 11 ? 1.3 : 0;
      break;
    case 5:
      y = Math.abs(x) > 4 ? -0.7 : 0;
      break;
    case 6:
      y = 1.4 * Math.sin(x * 0.29) * Math.cos(z * 0.24) + 1.2;
      break;
    case 7:
      y = Math.abs(x) > 20 ? 4 : Math.max(0, Math.abs(x) - 10) * 0.4;
      break;
    case 8:
      y = Math.abs(Math.hypot(x, z) - 23) < 2.6 ? 2.6 + 2.2 * Math.sin(Math.atan2(x, z) * 4) : 0;
      break;
    case 9:
      y = Math.min(3, Math.max(0, Math.abs(x) + Math.abs(z) - 27) * 0.3);
      break;
    case 10:
      y = 0.38 * Math.cos(x * 1.03) * Math.cos(z * 0.65) + (Math.abs(z) > 17 ? 1 : 0);
      break;
    case 11:
      y = Math.max(0, 5 - Math.hypot(x, z) * 0.16);
      break;
  }
  if (q.fold > t) y += Math.abs(x) * 0.48;
  return y + depth(q, x, z);
}
// Longitudes and latitudes are measured in world metres. Both terrain vertices
// and all actor bases use this projection, including the far side of Gary.
export function sphereAt(x, z, y = 0) {
  const lon = (x * Math.PI) / 50,
    lat = (z * Math.PI) / 50,
    r = 50 / Math.PI + y;
  return [Math.sin(lon) * Math.cos(lat) * r, Math.cos(lon) * Math.cos(lat) * r, Math.sin(lat) * r];
}
export function carve(o, p, r = 2.5, d = 3) {
  const { q } = o;
  if (!q.pits.some((a) => dist(a, p) < 1.4)) {
    q.pits.push({ x: p.x, z: p.z, r, d });
    if (q.pits.length > 28) q.pits.shift();
  }
}
export function block(o, loc, k = 0, hp = 3, opts = {}) {
  const { q } = o;
  if (q.props.length >= 96) {
    const i = q.props.findIndex((p) => !p.life && !p.locked && p.site == null);
    if (i < 0) return null;
    q.props.splice(i, 1);
  }
  const p = { ...body(loc.x, loc.z), id: ++q.serial, kind: k, life: hp, max: hp, ...opts };
  q.props.push(p);
  return p;
}
export function structures(o) {
  const { q } = o;
  const size = q.size,
    i = q.map;
  q.landmarks = [];
  q.props = [];
  q.pits = [];
  q.tide = 0;
  q.floorNo = 150;
  q.tracks = 0;
  q.stolen = -1;
  q.portals = 0;
  q.elevator = 0;
  q.fissure = 0;
  q.mapTimer = o.t + 10;
  q.spout = 0;
  q.era = 0;
  q.coaster = 0;
  for (let n = 0; n < 4; n++) {
    const p = mark(q, n, 0.56);
    q.landmarks.push({ ...p, id: n });
  }
  const add = (x, z, k, hp, opts) => block(o, bounded(q, x, z, 1.5), k, hp, opts);
  const stack = (x, z, h, k = 0) => {
    let prev;
    for (let j = 0; j < h; j++) {
      const p = add(x, z, k, 3, { base: prev?.id || 0, h: j * 2.35, tier: j });
      prev = p;
    }
  };
  switch (i) {
    case 0:
      for (const x of [-24, -12, 12, 24])
        for (const z of [-21, -10, 10, 21]) stack(x, z, 1 + (Math.abs(x + z) % 3), 0);
      break;
    case 1:
      for (let z = -34; z <= 34; z += 8) for (const side of [-1, 1]) add(9 * side, z, 1, 3);
      break;
    case 2:
      for (let x = -36; x <= 36; x += 8)
        for (const z of [-14, -8, 8, 14]) add(x, z, 2, 3, { era: x < -12 ? 0 : x > 12 ? 2 : 1 });
      break;
    case 3:
    case 6:
    case 11:
      for (let n = 0; n < 23; n++) {
        const p = mark(q, n, 0.24 + 0.16 * (n % 5));
        add(p.x, p.z, i, 2 + (n % 4));
      }
      break;
    case 4:
      for (const x of [-12, -6, 6, 12])
        for (const z of [-12, -6, 6, 12]) stack(x, z, (x + z) % 4 === 0 ? 3 : 1, 4);
      break;
    case 5:
      for (let z = -60; z <= 60; z += 10) {
        add(-6, z, 5, 4);
        add(6, z + 4, 5, 3);
      }
      break;
    case 7:
    case 9:
    case 10:
      for (let n = 0; n < 20; n++) {
        const p = mark(q, n, 0.48 + 0.16 * (n % 3));
        stack(p.x, p.z, n % 4 === 0 ? 2 : 1, i);
      }
      break;
    case 8:
      for (let n = 0; n < 18; n++) {
        const a = (n * Math.PI) / 9;
        add(Math.sin(a) * 16, Math.cos(a) * 16, 8, 3);
      }
      break;
  }
  q.zones = Array(4).fill(0);
  q.zones[0] = 1;
  q.zones[1] = 2;
  q.zones[2] = 3;
  q.pad = { x: 0, z: 0 };
  q.vacuum = body(0, -19);
  q.sky = 0;
  q.displaced = [];
  q.hazard = null;
  q.floodUntil = 0;
  q.fold = 0;
  q.foam = 0;
}
export const sites = [
  ['Mint door', 'Fridge', 'Air vent', 'Back garden'],
  ['Blowhole', 'Nerve', 'Rib lift', 'Air pocket'],
  ['Produce', 'Bakery', 'Frozen food', 'Checkout'],
  ['Orbital cannon', 'Core tunnel', 'Moon pad', 'Impact crater'],
  ['Elevator', 'Cable', 'Parachute', 'Penthouse'],
  ['Switch', 'Coupler', 'Locomotive', 'Boarding ramp'],
  ['Tunnel', 'Fondue tap', 'Cheese vault', 'Crater'],
  ['Dive shop', 'Boat rental', 'Aquarium', 'Drain'],
  ['Coaster', 'Rail lever', 'Catapult', 'Dodgems'],
  ['Gravity tap', 'Gravity tap', 'Gravity tap', 'Gravity tap'],
  ['Block fort', 'Fan switch', 'Toy crane', 'Dust chute'],
  ['Egg vent', 'Shell seam', 'Nest', 'Hatchery'],
];
export function scenery(o, b) {
  const { q, t } = o,
    p = nearest(b, q.landmarks, 4);
  if (!p) {
    b.scout = (b.scout ?? -1) + 1;
    b.scout %= 4;
    b.guideUntil = t + 9;
    return o.note('Navigate to ' + sites[q.map][b.scout] + ' • use scenery again nearby');
  }
  const i = p.id;
  b.guideUntil = 0;
  const transport = (n) => {
    const a = q.landmarks[n % 4];
    b.x = a.x;
    b.z = a.z;
    b.v = 7;
  };
  o.note(sites[q.map][i] + ' • ' + shortName(b));
  o.burst(p, 1);
  switch (q.map) {
    case 0:
      transport(i + 1);
      q.portals++;
      b.scale = [0.55, 1.7, 0.34, 1][i];
      // Each passage grows a smaller inhabited block around its exit.
      for (let j = 0; j < 4; j++) {
        const a = front(b, j * 1.57, 4);
        block(o, bounded(q, a.x, a.z), 0, 2, { mini: true });
      }
      break;
    case 1:
      if (!i || i === 2) {
        b.v = 30;
        b.vz = -18;
      } else if (i === 1) q.mapTimer = t + 1;
      else b.hp = 100;
      break;
    case 2:
      q.era = i % 3;
      if (i === 3) b.coins += 6;
      else o.spawn([12, 6, 4][i], front(b, 0, 4));
      break;
    case 3:
      if (i % 2) {
        Object.assign(b, bounded(q, b.x + 50, -b.z));
        b.v = 8;
      } else {
        b.orbit = t + 5;
        b.v = 20;
        b.vx = 22;
      }
      break;
    case 4:
      if (i === 2) b.chute = true;
      else {
        q.elevator = t + 8;
        b.v = 18;
        if (i === 1) o.drop(b, 3, 2);
      }
      break;
    case 5:
      if (i === 1) {
        const sign = Math.sign(b.z) || 1;
        q.coupled = sign;
        q.mobs = q.mobs.filter((z) => sign * (z.z - b.z) < 0);
        for (const a of q.props) if (sign * (a.z - b.z) > 0 && !a.locked) a.life = 0;
      } else if (i === 2) {
        q.engine = b.id;
        b.rush = t + 12;
      } else if (i === 3) {
        transport(0);
      } else q.tracks = 1 - q.tracks;
      break;
    case 6:
      if (i === 1) {
        q.spout = t + 10;
        o.drop(p, 4, 1);
      } else {
        carve(o, b, 4, 5);
        b.coins += 5;
        b.under = t + 6;
      }
      break;
    case 7:
      if (!i) {
        b.under = t + 10;
        b.coins += 10;
      } else if (i === 1) {
        b.boat = true;
        b.rush = t + 15;
      } else if (i === 2) {
        for (let n = 0; n < 3; n++) o.spawn(7, front(b, n * 2, 5));
      } else q.drain = t + 18;
      break;
    case 8:
      if (i === 1) q.coaster = 1 - q.coaster;
      else if (i === 2) b.v = 28;
      else if (i === 3) b.shield = t + 9;
      else b.rail = t + 9;
      break;
    case 9: {
      const j = (b.x > 0 ? 1 : 0) + (b.z > 0 ? 2 : 0);
      [b.gravity, q.zones[j]] = [q.zones[j], b.gravity || 0];
      break;
    }
    case 10:
      if (i === 1) q.fan = !q.fan;
      else if (i === 3) transport(0);
      else if (i === 2) {
        const a = nearest(
          b,
          q.props.filter((a) => a.life),
        );
        if (a) a.v = 22;
      } else b.shield = t + 8;
      break;
    case 11:
      carve(o, b, 3, 5);
      q.fissure += 0.4;
      b.v = 13;
      if (i === 3) o.spawn(4, p);
      break;
  }
}
export function landscape(o, dt) {
  const { q, t } = o,
    age = t - q.start;
  if (q.map === 1) q.tide = 1.1 + 1.1 * Math.sin(t * 0.64);
  if (q.map === 7) q.tide = q.drain > t ? 0.1 : 1.1 + Math.min(2, age * 0.027) + 0.45 * Math.sin(t * 0.8);
  if (q.floodUntil > t) q.tide = Math.max(q.tide, 2.3);
  else if (q.map !== 1 && q.map !== 7) q.tide = 0;
  if (q.map === 10) {
    q.vacuum.x = 31 * Math.sin(t * 0.76);
    q.vacuum.z = 19 * Math.sin(t * 0.53);
  }
  if (q.map === 11) q.fissure = age * 0.022 + 0.4 * (q.world?.hatch || 0);
  if (t >= q.mapTimer) {
    q.mapTimer = t + 12;
    switch (q.map) {
      case 1:
        q.spout = t + 3;
        o.spawn(4, spot(q));
        break;
      case 2:
        q.era = (q.era + 1) % 3;
        for (let i = -1; i <= 1; i++) o.hazard({ x: (q.era - 1) * 24, z: i * 9 }, 4, 1.8, 15, 'Stampede');
        break;
      case 3:
        o.drop(spot(q), 5, 2);
        break;
      case 4:
        q.floorNo = Math.max(1, q.floorNo - 1);
        q.falling = t + 3;
        for (let j = 0; j < 3; j++) carve(o, spot(q), 3, 6);
        o.note('Floor ' + q.floorNo + ' • Jump for your parachute');
        break;
      case 5:
        q.railWarn = t + 3;
        break;
      case 6:
        q.spout = t + 4;
        o.drop(spot(q), 5, 1);
        break;
      case 8:
        q.coaster = 1 - q.coaster;
        break;
      case 9:
        q.zones.unshift(q.zones.pop());
        break;
      case 11:
        if (age > 22) {
          o.spawn(9, point(0, 0), true);
          o.drop(point(0, 0), 6, 3);
        }
        break;
    }
  }
  for (const b of living(q)) {
    const { x, z } = b;
    if (q.map === 1) {
      if (q.tide > 1.65 && Math.abs(x) < 6 && b.h < 1) o.hurt(b, 6);
      if (q.spout > t && Math.abs(z) < 5) b.v = Math.max(b.v, 16);
    }
    if (q.map === 2 && Math.abs(x - (q.era - 1) * 24) < 8) b.rush = t + 0.4;
    if (q.map === 3 && b.orbit > t) {
      b.h = 8;
      b.v = 0;
      b.x = wrap(b.x + dt * 20, 50);
    }
    if (q.map === 4 && q.falling > t && q.elevator < t && !b.chute) {
      if (b.h <= 0.1) o.hurt(b, 9);
      else b.v -= dt * 8;
    }
    if (q.map === 5 && q.railWarn > t && q.railWarn - t < 1.7 && Math.abs(x - (q.tracks ? 6 : -6)) < 2) {
      o.hurt(b, 16);
      b.v = 9;
    }
    if (q.map === 6 && q.spout > t && depth(q, x, z) < 0) {
      b.v = 14;
      o.hurt(b, 5);
    }
    if (q.map === 7 && b.under > t) b.breath = Math.max(0, b.breath - dt * 5);

    if (q.map === 10) {
      if (q.fan) b.vx += Math.sin(z * 0.33) * dt * 28;
      const d = dist(b, q.vacuum);
      if (q.world?.tumble > t) continue;
      if (d < 9 && b.h < 2) toward(b, q.vacuum, dt * 9);
      if (d < 2) {
        o.hurt(b, 14);
        b.v = 16;
      }
    }
    if (
      q.map === 11 &&
      Math.abs(Math.sin(Math.atan2(x, z) * 3 + q.fissure)) < 0.085 &&
      Math.hypot(x, z) > 5 &&
      !b.h
    )
      o.hurt(b, 9);
  }
}
