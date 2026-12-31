import { shortName, playerLabel } from './botKit.js'
import {
  front,
  mark,
  dist,
  bounded,
  body,
  team,
  living,
  nearest,
  heading,
  impulse,
  toward,
  carve,
  block,
  wrap,
  clamp,
} from './disasterSpace.js';
import { mutations, calamities } from './disasterData.js';
import { fuse } from './disasterCombat.js';
export const payloads = ['Local', 'Follow the leader', 'Double feature', 'Aftershock'];
export const sceneryNames = ['Road slab', 'Mountain', 'Neighbor', 'City bus'];
export function addRules(o, j) {
  const { q, t } = o,
    g = q.game;
  g.queue = [];
  g.modules = [];
  g.insurance = [];
  g.deliveries = [];
  g.crashers = [];
  if (j === 1) {
    const rows = (g.items = []);
    for (let z = -3; z <= 3; z++)
      for (let x = -3; x <= 3; x++) {
        const pos = bounded(q, x * q.size.x * 0.27, z * q.size.z * 0.27, 1.7);
        if (rows.some((a) => dist(a, pos) < 2)) continue;
        rows.push({
          ...pos,
          id: rows.length,
          owner: -1,
          value: 3 + o.rand(5) + Number(!x || !z) * 2,
          level: 0,
          wear: 0,
          tile: true,
        });
      }
  }
  if (j === 2) {
    g.rollers = [];
    g.insurance = Array.from({ length: 3 }, (_, i) => ({ ...mark(q, i, 0.53), id: i, last: 0 }));
    g.clock = t + 9;
  }
  if (j === 3) {
    g.fired = false;
    g.clearAt = t + 12;
    g.actual = [];
  }
  if (j === 7) {
    g.scanner = t + 4;
    g.pulse = 0;
    for (let i = 0; i < 4; i++) block(o, mark(q, i + 1, 0.41), 32 + i, 6, { disguise: true, locked: true });
  }
  if (j === 8) {
    g.teamMove = t + 6;
    g.roar = 0;
    g.charge = 0;
  }
  if (j === 9) {
    g.inspect = t + 4;
    g.legality = 100;
    g.boards = [];
  }
  if (j === 10) {
    // Only the seed, origin time and wreck IDs travel. The other 216 vehicles
    // follow the same lanes on the host and on the rendering clients.
    g.parkingCars = { at: t, seed: o.rand(733), wrecks: [] };
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const v = bounded(q, (i - 1.5) * q.size.x * 0.46, (j - 1.5) * q.size.z * 0.46);
        const lower = block(o, v, 4, 3, { garage: true });
        if (lower) block(o, v, 4, 3, { base: lower.id, h: 2.35, tier: 1, garage: true });
      }
  }
  if (j === 11) {
    g.ceremony = 0;
    g.cakes = [];
    g.chapel = 0;
    g.bouquet = { ...body(-2, 6), held: -1 };
    g.next = t + 3;
  }
  if (j === 12) {
    g.radius = 0.31;
    g.outer = 0.43;
    g.inner = 0.025;
  }
  if (j === 13) {
    g.previous = t;
    g.clocks = [];
  }
  if (j === 14) {
    g.shell = { ...body(), x: q.size.x * 0.3, z: -q.size.z * 0.26 };
    g.door = 0;
  }
  for (const b of team(q)) {
    b.inventory = 0;
    b.debtDue = 0;
    b.bankrupt = 0;
    b.bailed = 0;
    b.ridePoints = 0;
    b.tax = 0;
    b.claims = 0;
    b.foreclosed = false;
    b.fouls = 0;
    b.dashes = 0;
  }
}
export function releaseStorm(o) {
  const { q, t } = o,
    g = q.game;
  if (g.fired) return;
  g.fired = true;
  g.private = 0;
  g.clearAt = t + 7;
  for (const u of team(q)) {
    const id = o.secret[u.id] ?? o.rand(12),
      pattern = o.signatures[u.id]?.pattern || 0;
    o.catastrophe(id, u);
    g.actual.push({ by: u.id, id, pattern });
    if (pattern === 1) {
      for (let j = 0; j < 4; j++) g.queue.push({ id, by: u.id, time: t + 1.36 * (j + 1), track: true });
    }
    if (pattern === 2) o.catastrophe((id + 5) % 12, u);
    if (pattern === 3) g.queue.push({ id, by: u.id, time: t + 4 });
  }
  o.news('Forecast opened • ' + g.actual.map((x) => playerLabel(q, x.by) + ' ' + calamities[x.id]).join(' / '));
}
export function fortFor(q, b) {
  return q.game.bases.find((f) => f.owner === b.id) || q.game.bases[0];
}
// Raid the nearest rival's rear deck. A sofa has to be carried all the way
// home to score, and can change hands on the journey.
function raid(o, b) {
  const { q, t } = o,
    g = q.game;
  const fort = nearest(
    b,
    g.bases.filter((f) => f.owner !== b.id && f.raid < t),
    4.8,
  );
  if (!fort) return;
  const i = g.modules.findLastIndex((a) => a.owner === fort.owner);
  if (i < 0) return;
  const cargo = nearest(
    b,
    g.items.filter((f) => f.held < 0),
  );
  if (!cargo) return;
  const [m] = g.modules.splice(i, 1);
  fort.raid = t + 4;
  Object.assign(cargo, { k: m.k, held: b.id, cool: t + 1.3, hard: 0 });
  b.held = cargo.id;
  o.burst(fort, 2);
  o.news(shortName(b) + ' repossessed a deck from ' + playerLabel(q, fort.owner));
}
export function install(o, b, a) {
  const { q, t } = o,
    g = q.game;
  const type = a.k;
  if (g.modules.length < 56)
    g.modules.push({ k: type, owner: b.id, at: t, id: ++q.serial, life: 3, next: t + 1 });
  if (type === 5) b.shield = t + 6;
  if (type === 4) b.hp = Math.min(100, b.hp + 25);
  if (type === 1) b.coins += 8;
  b.ridePoints += 1 + a.k;
  b.points += a.k * 6;
}
export function collect(o, b, f) {
  const { q, t } = o,
    g = q.game,
    k = f.k;
  b.inventory |= 1 << k;
  if (q.index === 4) install(o, b, f);
  else g.deliveries.push({ owner: b.id, k, id: ++q.serial, side: b.side });
  const pos = mark(q, g.deliveries.length + f.id + 3, 0.62);
  f.x = pos.x;
  f.z = pos.z;
  f.hard = k === 5 ? 2 : k === 2 ? 1 : 0;
}
export function wreck(o, b, i) {
  const { q, t } = o,
    g = q.game,
    garage = g.parkingCars;
  if (garage.wrecks.some((a) => a.i === i)) return;
  garage.wrecks.push({ i, until: t + 12 });
  if (garage.wrecks.length > 44) garage.wrecks.shift();
  b.coins += 1;
  b.points += 3;
}
export const laneCount = 12,
  carsPerLane = 18;
export function trafficAt(q, t, i) {
  const g = q.game.parkingCars,
    r = Math.floor(i / carsPerLane),
    direction = r % 2 ? -1 : 1;
  const edge = q.size.x - 1;
  const d = t - g.at,
    step = ((i % carsPerLane) * 2 * edge) / carsPerLane;
  return {
    x: wrap(step + direction * d * (3 + (r % 4)) + g.seed * (1 + r * 0.22), edge),
    z: (r - 5.5) * ((q.size.z * 1.72) / 12),
    angle: direction * 1.571,
    id: i,
  };
}
function garage(o, dt) {
  const { q, t } = o,
    g = q.game,
    slots = g.parkingCars,
    drivers = living(q);
  slots.wrecks = slots.wrecks.filter((a) => t < a.until);
  for (const b of drivers) {
    const row = Math.round(b.z / ((q.size.z * 1.72) / 12) + 5.5);
    if (row < 0 || row > 11 || b.h > 1.8) continue;
    for (let j = row * carsPerLane; j < (row + 1) * carsPerLane; j++) {
      const car = trafficAt(q, t, j);
      if (dist(b, car) > 1.95 || slots.wrecks.some((a) => a.i === j)) continue;
      if ((b.ride && Math.hypot(b.vx, b.vz) > 5) || b.fire > t) {
        wreck(o, b, j);
        o.burst(car, 2);
        impulse(b, car, 2);
      } else if (dist(b, g.parking) > 3.5 && !(b.scrape > t)) {
        b.scrape = t + 1;
        impulse(b, car, 8);
        o.hurt(b, 6);
        b.h = 0.28;
      }
    }
  }
}
export function partyExtras(o, dt) {
  const { q, t } = o,
    j = q.index,
    g = q.game,
    players = living(q);
  if (!players.length) return;
  if (j === 0 || j === 4) {
    for (const b of players) {
      if (b.held >= 0) continue;
      const item = nearest(
        b,
        g.items.filter((a) => a.hard > 0 && a.held < 0),
        7,
      );
      if (item && b.fire > t && !(item.cut > t)) {
        item.cut = t + 0.5;
        item.hard--;
        o.burst(item, 1);
      }
    }
  }
  if (j === 1 || j === 9) {
    for (const b of players)
      if (b.debtDue > 0 && t >= b.debtDue) {
        b.debtDue = 0;
        if (b.coins >= 8) {
          b.coins -= 8;
          continue;
        }
        const mine = g.items.find((a) => a.owner === b.id);
        if (mine) {
          mine.level = 0;
          mine.owner = -1;
        }
        b.bankrupt++;
        b.coins = 9;
        for (const a of players) {
          if (a === b) continue;
          a.v = 12;
          impulse(a, b, 11);
        }
        o.hazard(b, 6, 1.7, 12, 'Foreclosure');
        carve(o, b, 4.4, 4);
        o.news(shortName(b) + ' declared bankruptcy. The fault line is solvent.');
      }
    for (const f of g.items)
      if (f.level > 0 && t > (f.repaired || 0)) {
        const enemy = players.find(
          (a) =>
            a.id !== f.owner &&
            o.rival(a, q.crew[f.owner]) &&
            a.ride &&
            dist(a, f) < 2.3 &&
            Math.hypot(a.vx, a.vz) > 7,
        );
        if (!enemy) continue;
        if (--f.level <= 0) {
          f.owner = -1;
          enemy.coins += 4;
          enemy.points += 14;
        }
        f.repaired = t + 1.27;
        o.burst(f, 0);
      }
  }
  if (j === 2) {
    const b = q.crew[g.ball];
    if (b && !b.ghost)
      for (const a of players)
        if (a !== b && dist(a, b) < 2.8 && Math.hypot(b.vx, b.vz) > 5 && !(a.claim > t)) {
          a.claim = t + 3;
          a.claims++;
          a.coins += 7;
          a.v = 15;
          impulse(a, b, 16);
          o.score(a, 1);
          o.note(shortName(a) + ' files an insurance claim');
        }
    if (b)
      for (const a of g.insurance)
        if (dist(a, b) < 3.3 && a.last <= t) {
          a.last = t + 5;
          b.v = 13;
          b.points += 18;
          o.burst(a, 2);
        }
  }
  if (j === 3) {
    g.queue = g.queue.filter((a) => {
      if (a.time > t) return true;
      const u = q.crew[a.by] || players[0];
      if (a.track) o.hazard(u, 4, 1.2, 12, calamities[a.id]);
      else o.catastrophe(a.id, u);
      return false;
    });
    if (g.fired && t >= g.clearAt && g.lit === 4) {
      o.score(players[0], 1);
      g.lit = 5;
    }
  }
  if (j === 4) {
    if (q.race) for (const b of players) if (b.fire > t && b.held < 0) raid(o, b);
    for (const a of g.modules) {
      if (a.next > t) continue;
      const p = q.crew[a.owner];
      if (!p) continue;
      const fort = fortFor(q, p);
      a.next = t + 2.35;
      if (a.k === 0) for (const b of players) if (dist(b, fort) < 7 && o.rival(p, b)) impulse(b, fort, 18);
      if (a.k === 1) p.coins++;
      if (a.k === 2) {
        const z = nearest(fort, o.targets(p), 14);
        if (z) {
          o.hit(z, p, 29);
          o.ray(fort, z, 1);
        }
      }
      if (a.k === 3) p.points += 4;
      if (a.k === 4 && dist(fort, p) < 10) p.hp = Math.min(100, p.hp + 5);
      if (a.k === 5) p.shield = t + 0.67;
      const attacker = nearest(fort, q.mobs, 3);
      if (attacker) {
        a.life--;
        impulse(attacker, fort, 13);
      }
    }
    g.modules = g.modules.filter((a) => a.life > 0);
  }
  if (j === 6) {
    for (const a of q.props)
      if (a.life && dist(g.hub, a) < 3.65) {
        o.smash(a, players[0]);
        impulse(a, g.hub, 20);
        a.v = 9;
      }
    if (g.demand >= 2 && g.anger > 4 && g.next <= t) {
      const a = nearest(g.hub, players);
      g.next = t + 2.8;
      o.drop(a, 2.9, g.demand === 2 ? 2 : 1);
    }
  }
  if (j === 7) {
    if (t >= g.scanner) {
      g.pulse = t + 1;
      g.scanner = t + 6;
      for (const a of players)
        if (a.disguise > t && Math.hypot(a.vx, a.vz) > 1.25) {
          a.disguise = 0;
          a.exposed = t + 3;
        }
    }
  }
  if (j === 8 && g.roar > t) {
    for (const z of q.mobs)
      if (dist(g.hub, z) < 8) {
        z.stall = t + 0.3;
        impulse(z, g.hub, 8);
      }
  }
  if (j === 10) garage(o, dt);
  if (j === 11) {
    const bouquet = g.bouquet;
    for (const a of g.cakes) {
      o.physics(a, dt);
      for (const b of players)
        if (
          b.id !== a.by &&
          dist(a, b) < 2.6 &&
          Math.abs(b.h - a.h) < 2 &&
          a.expire > t &&
          (!q.race || o.rival(b, q.crew[a.by]))
        ) {
          o.burst(b, 1);
          b.v = 13;
          impulse(b, a, 12);
          a.expire = t;
          if (b.held >= 0) {
            if (bouquet.held === b.id) bouquet.held = -1;
            b.held = -1;
          }
        }
    }
    g.cakes = g.cakes.filter((a) => a.expire > t);
    if (bouquet.held >= 0) {
      const b = q.crew[bouquet.held];
      if (!b || b.left) {
        bouquet.held = -1;
        return;
      }
      bouquet.x = b.x;
      bouquet.z = b.z;
      if (b.ghost || b.v > 10 || b.held !== 1) {
        bouquet.held = -1;
        bouquet.v = 11;
        impulse(bouquet, b, -8);
        b.held = -1;
      }
    } else o.physics(bouquet, dt);
    for (const b of players)
      if (b.held >= 0) {
        const u = nearest(
          b,
          players.filter((u) => o.rival(b, u) && u.held < 0),
          3,
        );
        if (u && u.fire > t && !(u.catchAt > t)) {
          u.held = b.held;
          b.held = -1;
          u.catchAt = t + 1;
          impulse(b, u, 12);
          b.v = 14;
          if (bouquet.held === b.id) bouquet.held = u.id;
          o.note(shortName(u) + ' intercepted the procession');
        }
      }
  }
  if (j === 12) {
    g.outer = Math.min(1, g.radius + 0.15);
    g.inner = Math.min(g.radius - 0.19, 0.024 + g.stop * 0.08);
    for (const b of players) {
      const r = Math.hypot(b.x / q.size.x, b.z / q.size.z);
      if (r > g.outer) {
        b.x *= g.outer / r;
        b.z *= g.outer / r;
        b.vx *= -0.5;
        b.vz *= -0.5;
      }
      if (r < g.inner && t > q.start + 3 && !(b.zone > t)) {
        b.zone = t + 1.65;
        b.v = 10;
        impulse(b, q.pad, 7);
        o.hurt(b, 9);
      }
    }
  }
  if (j === 14) {
    const a = mark(q, 1 + Math.floor((t - q.start) / 7), 0.54);
    toward(g.shell, a, dt * 3.2);
    if (t >= g.next) {
      g.next = t + 4.5;
      g.door = (g.door + 1) % 4;
      const p = front(g.shell, g.door * 1.57, 6);
      o.hazard(p, 3.4, 1.59, 13, 'Lockdown');
    }
  }
}
