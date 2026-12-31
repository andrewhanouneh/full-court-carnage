import { shortName } from './botKit.js'
import { animal } from './disasterWildlife.js';
import {
  sites,
  scenery,
  dist,
  nearest,
  body,
  bounded,
  impulse,
  point,
  team,
  living,
  front,
  wrap,
  clamp,
  ground,
  depth,
  carve,
  mark,
  spot,
  block,
  tau,
} from './disasterSpace.js';

const sector = (a) => Math.round((a * 8) / Math.PI + 16) % 16;
const region = (b) => (b.x > 0 ? 1 : 0) + (b.z > 0 ? 2 : 0);
export function course(q, a) {
  const i = sector(a),
    n = q.world.track[i];
  const r = 23 + (n === 2 ? 3.8 : 0);
  return {
    x: r * Math.sin(a),
    z: r * Math.cos(a),
    y: 3.25 + 2.2 * Math.sin(a * 4) + (n === 1 ? 3 : 0.22),
    i,
    n,
  };
}
export function bogie(q, j) {
  const w = q.world,
    z = j * 10 + wrap(w.travel, 5),
    n = Math.floor((w.travel + 5) / 10);
  const id = (((n - j) % 384) + 384) % 384;
  return { id, x: 0, z, kind: w.cars[id]?.part ?? id % 5, off: w.cut === id, driver: w.cars[id]?.by };
}
export function initWorld(o) {
  const { q, t } = o;
  const w = (q.world = { at: t + 4, spawn: t + 7, active: false, prize: 0, locs: [], rev: 0 });
  switch (q.map) {
    case 0:
      w.estate = 0;
      w.bite = t + 5;
      break;
    case 1:
      w.locs = [-30, -15, 0, 15, 30].map((z, i) => ({ ...body(0, z), id: i, ribs: 4 }));
      w.organ = t + 4;
      break;
    case 2:
      w.cold = true;
      w.defrost = t + 13;
      break;
    case 3:
      w.rock = 0;
      w.orbit = t + 10;
      break;
    case 4:
      w.buckle = 0;
      w.shaft = null;
      w.level = t;
      break;
    case 5:
      w.cars = {};
      w.cut = -1;
      w.travel = 0;
      w.lead = 0;
      w.rival = t + 6;
      break;
    case 6:
      for (let n = 0; n < 5; n++)
        w.locs.push({ ...mark(q, n + 1, 0.36 + (n % 3) * 0.15), id: n, tunnel: false });
      break;
    case 7:
      w.locs = Array.from({ length: 6 }, (_, id) => ({
        ...mark(q, id, 0.25 + (id % 3) * 0.16),
        id,
        looted: 0,
      }));
      break;
    case 8:
      w.track = Array(16).fill(0);
      w.track[3] = 3;
      w.train = 0;
      w.riders = 0;
      break;
    case 9:
      w.change = t + 10;
      break;
    case 10:
      w.dust = 0;
      w.tumble = 0;
      break;
    case 11:
      w.hatch = 0;
      w.pulse = t + 12;
      break;
  }
}
const jumpTo = (b, p) => {
  b.x = p.x;
  b.z = p.z;
  b.vx = 0;
  b.vz = 0;
  b.v = 6;
};
function pocket(o, b, id, p) {
  const { q, t } = o,
    w = q.world;
  const basement = team(q).find((a) => a.id !== b.id);
  const center =
    id === 2 && basement ? basement.home || basement.park || basement : q.landmarks[(id + 1) % 4];
  if (id === 3) {
    jumpTo(b, b.returnHome || q.pad);
    b.scale = 1;
    b.nesting = 0;
    b.cold = 0;
    return o.note('Full size again • mind the garage');
  }
  if (!b.nesting) b.returnHome = point(b.x, b.z);
  b.nesting = (b.nesting || 0) + 1;
  q.portals++;
  jumpTo(b, center);
  b.scale = clamp(b.scale * 0.69 || 0.69, 0.29, 1);
  b.cold = id === 1 ? t + 13 : 0;
  w.estate++;
  const room = { ...point(center.x, center.z), id: w.estate, kind: id, ends: t + 26 };
  if (w.locs.length >= 5) w.locs.shift();
  w.locs.push(room);
  for (let j = 0; j < 7; j++) {
    const a = front(center, (j * tau) / 7, 0.75 * (j % 2) + 4.1);
    block(o, bounded(q, a.x, a.z), id === 1 ? 7 : id === 2 ? 10 : 0, 2, {
      mini: true,
      expires: t + 26,
      pocket: room.id,
    });
  }
  if (id === 1) animal(o, 6, front(center, 1, 6), true);
  if (id === 2) b.under = t + 3;
  o.pickup(center, id === 1 ? 8 : id === 0 ? 7 : 4);
  o.note(
    [
      'Neighborhood inside a house',
      'Freezer City • the ice has teeth',
      basement ? 'Inside ' + shortName(basement) + '’s basement' : 'Secret basement',
    ][id] +
      ' • depth ' +
      b.nesting,
  );
}
// The scenery action also works on discovered landmarks. Players can always
// get the standard navigation cue by stepping off an interactable object.
export function interact(o, b) {
  const { q, t } = o,
    w = q.world;
  const near = nearest(b, q.landmarks, 4),
    id = near?.id;
  if (q.map === 0) {
    const home = nearest(
      b,
      q.props.filter((a) => a.life && !a.tier && a.kind === 0),
      2.8,
    );
    if (near || home) {
      b.guideUntil = 0;
      pocket(o, b, id ?? 0, near || home);
      return;
    }
  }
  if (q.map === 6 && (!near || id !== 1)) {
    const cave = nearest(b, w.locs, 4);
    if (cave && cave.tunnel) {
      jumpTo(b, w.locs[(cave.id + 2) % 5]);
      b.under = t + 6;
      o.pickup(b, 11);
      o.note('Cart Metro • change at Gruyère');
      return;
    }
  }
  if (q.map === 8 && !near && Math.abs(Math.hypot(b.x, b.z) - 23) < 5.5) {
    if (b.rail > t) {
      b.rail = 0;
      b.v = 18;
      return o.note('Emergency ejection');
    }
    b.rail = t + 9;
    b.trackAngle = Math.atan2(b.x, b.z);
    return o.note('Coaster • jump or use scenery to launch');
  }
  if (q.map === 3 && b.orbit > t) {
    w.rock = Math.min(3, w.rock + 1);
    b.vx *= -0.63;
    b.orbit = 0;
    if (w.rock === 3) {
      w.crash = t + 2.5;
      for (const u of team(q)) o.hazard(u, 4.5, 2.5, 12, 'Planet collision');
      o.news('Gary has left his lane. Brace for contact.');
    } else o.note('Orbital nudge ' + w.rock + '/3 • launch again');
    return;
  }
  if (q.map === 7 && b.under > t && nearest(b, w.locs, 3.2)) {
    const a = nearest(b, w.locs);
    if (a.looted <= t) {
      a.looted = t + 19;
      b.coins += 9;
      b.breath = 100;
      o.pickup(b, a.id % 14);
      o.burst(a, 1);
      return o.note('Underwater clearance sale • $9 back');
    }
  }
  if (q.map === 9) {
    const j = region(b);
    [b.gravity, q.zones[j]] = [q.zones[j], b.gravity || 0];
    b.guideUntil = 0;
    o.burst(b, 2);
    o.note((b.gravity ? 'Stolen • ' : 'Installed • ') + laws[b.gravity || q.zones[j]]);
    return;
  }
  scenery(o, b);
  if (!near) return;
  switch (q.map) {
    case 1:
      if (id === 0) {
        b.blow = t + 2;
        b.shield = t + 3;
      }
      if (id === 2) for (const a of w.locs) a.ribs = 4;
      break;
    case 2:
      if (id === 2 && w.cold) thaw(o);
      if (id === 1) animal(o, 1, near, true);
      break;
    case 4:
      if (id !== 2) {
        w.shaft = { ...point(b.x, b.z), at: t + 1, to: b.face };
        b.chute = true;
      }
      break;
    case 5: {
      const train = bogie(q, Math.round((b.z - wrap(w.travel, 5)) / 10));
      if (id === 1) {
        w.cut = train.id;
        w.cutAt = t + 8;
      }
      if (id === 2) {
        w.lead = t + 16;
        q.engine = b.id;
      }
      break;
    }
    case 6:
      if (id !== 1) {
        const a = nearest(b, w.locs);
        openTunnel(o, a);
        jumpTo(b, a);
      }
      break;
    case 7:
      if (id === 2) animal(o, 3, near, true);
      if (id === 1) {
        b.boat = true;
        b.under = 0;
      }
      break;
    case 8:
      if (id === 0) b.trackAngle = Math.atan2(b.x, b.z);
      if (id === 1) alterTrack(o, b);
      break;
    case 10:
      if (id === 2 && dist(b, q.vacuum) < 16) {
        w.tumble = t + 6;
      }
      break;
    case 11:
      w.hatch = Math.min(1, w.hatch + 0.28);
      break;
  }
}
export const laws = ['Normal gravity', 'Moon bounce', 'East wall', 'North wall', 'Ceiling'];
export function alterTrack(o, b) {
  const { q, t } = o,
    w = q.world;
  if (q.map === 8 && Math.abs(Math.hypot(b.x, b.z) - 23) < 6) {
    const i = sector(Math.atan2(b.x, b.z));
    w.rev++;
    w.track[i] = (w.track[i] + 1) % 4;
    o.burst(b, 2);
    o.note(
      ['Rail restored', 'Jump ramp', 'Wide turn', 'Track removed'][w.track[i]] + ' • section ' + (i + 1),
    );
    return true;
  }
  if (q.map === 5) {
    const train = bogie(q, Math.round((b.z - wrap(w.travel, 5)) / 10));
    const key = train.id,
      part = w.cars[key] ? (w.cars[key].part + 1) % 5 : 0;
    if (Object.keys(w.cars).length >= 18 && !w.cars[key]) delete w.cars[Object.keys(w.cars)[0]];
    w.cars[key] = { part, by: b.id };
    b.points += 4;
    w.rev++;
    if (w.cut === key) w.cut = -1;
    o.note('Car ' + (key + 1) + ' • ' + ['Cannon', 'Infirmary', 'Booster', 'Cash van', 'Cowcatcher'][part]);
    return true;
  }
  return false;
}
function thaw(o) {
  const { q, t } = o,
    w = q.world;
  w.cold = false;
  const p = { x: 26, z: 13 };
  animal(o, 0, p, true);
  for (const a of q.props)
    if (a.life && a.era === 2 && dist(a, p) < 10) {
      a.v = 12;
      o.smash(a);
    }
  o.news('The frozen entrée has teeth.');
}
function openTunnel(o, a) {
  const { q, t } = o,
    w = q.world;
  if (!a || a.tunnel) return;
  const next = w.locs[(a.id + 2) % 5];
  a.tunnel = true;
  next.tunnel = true;
  for (const p of [a, next]) {
    carve(o, p, 3.7, 2.3);
    if (!p.pop) {
      p.pop = true;
      o.pickup(p, 12);
      for (const v of [-1, 1]) block(o, bounded(q, p.x + v * 3, p.z), 2, 2, { mini: true, shop: true });
    }
  }
  w.prize++;
  if (w.prize === 2) animal(o, 5, a, true);
  o.news('New Cart Metro line • use scenery in the crater');
}
function train(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  w.travel += dt * (w.lead > t ? 15 : 8.75) * (q.tracks ? -0.87 : 1);
  if (w.cutAt < t) w.cut = -1;
  for (const b of live) {
    const plank = bogie(q, Math.round((b.z - wrap(w.travel, 5)) / 10));
    const dz = Math.abs(plank.z - b.z);
    if (!(b.coupler > t) && b.h < 0.34 && Math.abs(b.x) < 4.36 && (dz > 4.5 || plank.off)) {
      b.coupler = t + 1.8;
      b.v = 8;
      if (plank.off) {
        b.vx += 6;
        o.hurt(b, 9);
      }
    }
    if (plank.driver != null && dz < 3.8 && !(b.paid > t)) {
      b.paid = t + 1.7;
      const z = nearest(b, q.mobs, 15);
      switch (plank.kind) {
        case 0:
          if (z) {
            o.hit(z, b, 42);
            o.ray(b, z, 2);
          }
          break;
        case 1:
          b.hp = Math.min(100, b.hp + 17);
          break;
        case 2:
          b.rush = t + 4;
          break;
        case 3:
          b.coins += 2;
          break;
        case 4:
          if (z) {
            impulse(z, b, 25);
            z.v = 13;
          }
          break;
      }
    }
    if (w.lead > t && b.id === q.engine) {
      b.shield = t + 0.32;
      if (b.fire > t && t > w.rival) {
        w.rival = t + 2.2;
        const z = nearest(b, q.mobs, 32);
        if (z) {
          o.drop(z, 4, 3, b.id);
          o.ray(b, z, 2);
        }
      }
    }
  }
}
function coaster(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  w.train += (q.coaster ? 1 : -1) * dt * 1.35;
  const train = course(q, w.train);
  for (const b of live) {
    if (b.rail > t) {
      b.trackAngle = (b.trackAngle ?? Math.atan2(b.x, b.z)) + (q.coaster ? 1 : -1) * dt * 1.35;
      const rail = course(q, b.trackAngle);
      b.x = rail.x;
      b.z = rail.z;
      b.h = Math.max(0.12, rail.y - ground(q, b.x, b.z, t));
      b.v = 0;
      if (rail.n === 3 || b.jumped > t) {
        b.rail = 0;
        b.v = 18;
        b.vx = Math.cos(b.trackAngle) * (q.coaster ? 24 : -24);
        b.vz = -Math.sin(b.trackAngle) * (q.coaster ? 24 : -24);
      }
    } else if (dist(b, train) < 2 && b.h < 2 && !(b.bumped > t) && train.n !== 3) {
      b.bumped = t + 2;
      if (b.h > 0.3) {
        b.rail = t + 9;
        b.trackAngle = w.train;
      } else {
        b.v = 14;
        impulse(b, train, 13);
      }
    }
  }
  for (const a of q.mobs)
    if (dist(a, train) < 2.4 && a.h < 1.92 && train.n !== 3) {
      a.v = 14;
      impulse(a, train, 25);
    }
}
function whale(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  for (const a of w.locs)
    a.h = Math.max(0.25, 2.45 + Math.sin(t * 1.84 + a.id) * 0.45 - ground(q, a.x, a.z, t));
  for (const b of live) {
    const rib = w.locs.find((a) => a.ribs && Math.abs(a.z - b.z) < 1.8 && Math.abs(b.x) < 9);
    if (rib && b.v < 2 && b.h + ground(q, b.x, b.z, t) >= 2.2 + Math.sin(t * 1.84 + rib.id) * 0.45) {
      b.h = Math.max(b.h, 2.66 + Math.sin(t * 1.84 + rib.id) * 0.45 - ground(q, b.x, b.z, t));
      b.v = 0;
      if (b.ride && !(b.crack > t)) {
        rib.ribs--;
        b.crack = t + 1;
        if (!rib.ribs) o.burst(rib, 3);
      }
    }
    if (b.blow > t) {
      b.v = 12;
      b.vz = -22;
      b.rush = t + 6;
    }
  }
  if (t > w.organ) {
    w.organ = t + 8;
    const a = w.locs[o.rand(5)];
    for (const side of [-1, 1]) {
      const z = o.spawn(4, point(side * 7, a.z));
      if (z) z.antibody = true;
    }
    o.hazard(a, 4.4, 2.3, 14, 'Reflux');
  }
}
function tower(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  const height = Math.max(1, 150 - Math.floor(1.18 * (t - q.start)));
  if (q.floorNo > height) q.floorNo = height;
  if (q.falling > t && !w.active) {
    w.active = true;
    w.buckle++;
    w.level = t;
    const a = spot(q);
    w.shaft = { ...a, at: t + 1.25, to: o.rand(628) / 100 };
    for (const b of live)
      if (!(b.chute || q.elevator > t)) {
        b.v = 15;
        b.h = Math.max(b.h, 0.3);
      }
    for (const a of q.props)
      if (a.life && !a.locked && a.base && o.rand(5) === 0) {
        a.base = 0;
        a.v = 8;
        a.vx = 5;
      }
  }
  if (!(q.falling > t)) w.active = false;
  const lift = w.shaft;
  if (lift) {
    if (lift.at < t) {
      lift.x += Math.sin(lift.to) * dt * 18;
      lift.z += Math.cos(lift.to) * dt * 18;
      lift.h = Math.max(0, 2.32 - (t - lift.at) * 2);
      for (const b of live)
        if (dist(b, lift) < 2.79 && b.h < 3 && !(b.struck > t)) {
          b.struck = t + 2;
          b.v = 15;
          impulse(b, lift, 14);
          o.hurt(b, 11);
        }
      if (t > lift.at + 2.4) w.shaft = null;
    }
  }
}
function suburb(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  w.locs = w.locs.filter((a) => a.ends > t);
  if (q.migration > t || q.task === 'chase') {
    for (const b of live) {
      const a = nearest(
        b,
        q.props.filter((p) => p.life && !p.tier && p.kind === 0),
        2.2,
      );
      if (a && b.h < 2 && !(b.chomp > t)) {
        b.chomp = t + 3;
        b.stall = t + 0.35;
        b.hiddenAt = t + 0.35;
        o.hurt(b, 7);
        b.v = 14;
        impulse(b, a, 14);
      }
    }
    if (w.bite < t) {
      const a = nearest(
        live[0],
        q.props.filter((p) => p.life && p.kind === 0),
      );
      if (a) {
        animal(o, 7, a);
        a.vz = (o.rand(9) - 4) * 2;
        w.bite = t + 6;
      }
    }
  }
  for (const u of live)
    if (u.cold > t) {
      u.vx *= 1 + dt * 1.7;
      u.vz *= 1 + dt * 1.7;
    }
}
function department(o, dt, live) {
  const { q, t } = o,
    w = q.world;
  const j = region(live[0]);
  if (!w.active) {
    q.zones[3] = 4;
    w.active = true;
  }
  for (const b of live) {
    const force = q.zones[region(b)];
    const cling = (b.power || []).includes(4);
    b.wall = 0;
    if (b.release > t) continue;
    if (force === 4 || (cling && b.h > 5)) {
      b.h = Math.min(6.1, Math.max(0, b.h) + dt * 10);
      if (b.h >= 5.95) {
        b.wall = 4;
        b.v = 0;
        b.h = 6.1;
      } else b.v = Math.max(b.v, 2.3);
    }
    if ((force === 2 && b.x > q.size.x - 1.5) || (force === 3 && b.z < 1.5 - q.size.z)) {
      b.wall = force;
      b.v = 0;
      b.h = Math.min(5.6, b.h + dt * 9);
    }
  }
}
export function worldTick(o, dt) {
  const { q, t } = o,
    w = q.world,
    live = living(q);
  if (!live.length) return;
  const age = t - q.start;
  if (t >= w.spawn) {
    w.spawn = t + (q.undead ? 24 : 38);
    switch (q.map) {
      case 0:
        if (q.undead || q.migration > t) animal(o, 7, spot(q));
        break;
      case 1:
        if (q.undead) animal(o, 2, spot(q));
        break;
      case 2:
        animal(o, 0, point(-24, 3));
        animal(o, 1, point(0, -10));
        break;
      case 6:
        animal(o, 5, spot(q), true);
        break;
      case 7:
        animal(o, 3, spot(q));
        break;
    }
  }
  switch (q.map) {
    case 0:
      suburb(o, dt, live);
      break;
    case 1:
      whale(o, dt, live);
      break;
    case 2:
      for (const b of live) {
        b.era = b.x < -12 ? 0 : b.x > 12 ? 2 : 1;
        if (b.era === 2 && b.h < 0.12) {
          b.vx *= 1 + dt * 1.38;
          b.vz *= 1 + dt * 1.38;
        }
        if (b.era === 0 && b.h > 0.03) b.v += dt * 5;
        if (b.era === 1 && !b.ride && !(b.pantries > t)) {
          b.pantries = t + 4;
          b.hp = Math.min(100, b.hp + 2);
        }
      }
      if (w.cold && w.defrost < t) thaw(o);
      break;
    case 3:
      if (w.crash && t >= w.crash) {
        for (let i = 0; i < 7; i++) carve(o, mark(q, i, 0.55), 5.3, 3.6);
        for (const b of live) {
          b.v = 18;
          b.coins += 14;
          o.pickup(b, 10);
        }
        w.rock = 0;
        w.crash = 0;
        o.catastrophe(0);
      }
      break;
    case 4:
      tower(o, dt, live);
      break;
    case 5:
      train(o, dt, live);
      break;
    case 6:
      for (const a of w.locs)
        if (!a.tunnel && (depth(q, a.x, a.z) < 0 || live.some((b) => b.under > t && dist(b, a) < 4.5)))
          openTunnel(o, a);
      break;
    case 7:
      for (const b of live) {
        if ((b.boat || (b.ride && b.rig.floats)) && !(b.under > t) && q.tide > ground(q, b.x, b.z, t) + b.h) {
          b.h = Math.max(0, q.tide - ground(q, b.x, b.z, t));
          b.v = Math.max(0, b.v);
        }
      }
      break;
    case 8:
      coaster(o, dt, live);
      break;
    case 9:
      department(o, dt, live);
      break;
    case 10: {
      const v = q.vacuum;
      if (w.tumble > t) {
        v.x = 26;
        v.z = 19;
      } else {
        const a = nearest(
          v,
          q.props.filter((p) => p.life && !p.locked && p.kind === 10),
          2.7,
        );
        if (a && !(w.chew > t)) {
          w.chew = t + 1;
          w.dust++;
          o.smash(a);
          a.v = 8;
          w.tumble = t + 2.8;
        }
        if (w.dust >= 3) {
          o.pickup(v, 9);
          w.dust = 0;
        }
      }
      if (q.fan)
        for (const b of live)
          if (Math.hypot(b.x, b.z) < 12 && b.h < 8) {
            b.v += 31 * dt;
            b.vz += b.x * dt;
          }
      break;
    }
    case 11:
      w.hatch = Math.min(1, w.hatch + dt / 21);
      if (w.hatch >= 1 && !w.active) {
        w.active = true;
        animal(o, 4, q.pad, true);
        o.news('It’s a healthy 8,000-ton baby!');
        o.burst(q.pad, 1);
        carve(o, q.pad, 4, 2.9);
      }
      break;
  }
}
