import {
  body,
  nearest,
  living,
  team,
  heading,
  dist,
  point,
  front,
  mark,
  bounded,
  impulse,
  block,
  carve,
  toward,
  clamp,
} from './disasterSpace.js';
import { animal } from './disasterWildlife.js';
import { cleanDesign } from './rigLinks.js';

const roadNames = [
  'Griddle',
  'Trouser',
  'Pigeon',
  'Cabbage',
  'Walrus',
  'Bean',
  'Pothole',
  'Miracle',
  'Breakfast',
  'Cheddar',
  'Motor',
  'Chimney',
];
const towns = [
  'Falls',
  'Bend',
  'Springs',
  'Heights',
  'Beach',
  'Canyon',
  'Crossing',
  'Point',
  'City',
  'Oaks',
  'Gulch',
  'Landing',
];
export function route(c, step) {
  const seed = (c.seed % 104729) + step * 7919 + (c.detour || 0) * 179;
  const name = roadNames[seed % 12] + ' ' + towns[Math.floor(seed / 12) % 12];
  const path = Array.from(
    { length: 6 },
    (_, j) => (seed * (j + 1) + 17 * j + Math.floor(seed / (j + 1))) % 251,
  );
  return { name, path, night: step === 6, event: Math.floor(seed / 19) % 5 };
}
export function beginFront(o) {
  const { q, t } = o,
    g = q.game,
    c = q.city;
  g.routes = [];
  g.any = t + 2;
  g.power = t + 3;
  g.escaped = 0;
  if (q.type === 'campaign') {
    if (q.index === 0) {
      if (q.task === 'convoy')
        for (let i = 0; i < 4; i++) {
          const p = mark(q, i, 0.48);
          const z = o.spawn(7, p, true);
          if (z) {
            z.car = true;
            z.cavalry = true;
            z.rush = t + 4;
          }
        }
      if (q.task === 'farm' || q.task === 'fortify') {
        for (let i = 0; i < q.goal; i++) {
          const p = mark(q, i + q.chapter * 2 + 1, 0.65);
          g.routes.push({ ...p, id: i, kind: q.task === 'farm' ? 1 : 0 });
        }
      }
      if (q.task === 'drill')
        for (let i = 0; i < 3; i++) g.routes.push({ ...mark(q, i + 1, 0.44), id: i, kind: 2 });
    }
    if (q.index === 1) {
      const stage = (g.road = route(c, q.chapter));
      if (q.task !== 'boss')
        q.title =
          stage.name +
          ' • ' +
          ['Fuel stop', 'Toll plaza', 'Detour', 'Hitchhikers', 'Supply depot', 'Convoy', 'Night watch'][
            q.chapter
          ];
      for (let i = 0; i < 3; i++) {
        const p = mark(q, stage.path[i], 0.46 + i * 0.12);
        g.routes.push({ ...p, id: i, kind: 3 + i, used: false });
      }
      if (q.task === 'defend') {
        g.shelter = { ...point(0, 0), hp: 100 };
        for (let i = 0; i < 4; i++) block(o, front(q.pad, i * 1.57, 5), 12, 4, { fort: true });
      }
      if (q.task === 'cross') g.collapse = t + 2;
      if (q.task === 'trade')
        for (let i = 0; i < 5; i++) block(o, mark(q, i + 1, 0.37), 5, 4, { fort: true });
      if (q.task === 'toll')
        for (let i = 0; i < 3; i++) {
          const z = o.spawn(2, mark(q, stage.path[i], 0.58));
          if (z) z.toll = true;
        }
    }
    if (q.index === 2 && q.task === 'boss') {
      if (c.decision === 1)
        for (let i = 0; i < 5; i++) {
          const p = mark(q, i, 0.61);
          carve(o, p, 4.3, 3.6);
          o.hazard(p, 4.6, 4 + i, 16, 'Demolition');
        }
      if (c.decision === 2) for (let j = 0; j < 3; j++) o.pickup(mark(q, j, 0.42), j === 2 ? 13 : 8);
      if (c.decision === 3)
        for (let i = 0; i < 3; i++) {
          const z = o.spawn(2, mark(q, i, 0.48));
          if (z) {
            z.master = team(q)[0].id;
            z.friend = t + 90;
          }
        }
    }
    if (q.index === 3) {
      g.holes = [];
      g.nextBreach = t + 4;
      for (let i = 0; i < 4; i++) {
        const p = mark(q, i + q.chapter * 2 + 1, 0.65);
        g.routes.push({ ...p, id: i, kind: 6 });
        if (q.task === 'seal' || q.task === 'engines') g.holes.push({ ...p, id: i });
      }
    }
  }
  if (q.task === 'invade' || q.task === 'past') {
    g.flags = [];
    g.homeGuard = t + 4;
    g.challenge = c.rivals.length > 0;
    if (q.task === 'invade' && q.teamGame) {
      for (const r of c.sites.slice(0, 5)) {
        const [k, x, z, lv] = r;
        block(o, bounded(q, -x, -z), 20 + k, 3 + lv, { outpost: true, locked: true });
      }
    }
  }
  if (q.task === 'city') {
    g.invasion = t + 7.8;
    g.raided = false;
    g.alive = 0;
    g.council = 0;
    q.guide = 'Build or improve five lots. Repel the invasion and elect a mayor. K picks the next building.';
  }
  if (q.task === 'escort') g.cartHp = 120;
}
export function frontUse(o, b, p) {
  const { q, t } = o,
    g = q.game,
    c = q.city;
  const i = o.progress(b);
  if (q.task === 'invade') {
    g.flags.push({ x: p.x, z: p.z, id: ++q.serial, by: b.id, side: b.side });
    const z = o.spawn(13, p);
    if (z) {
      z.copy = b.id;
      z.mirror = true;
      z.car = true;
      z.stall = t + 1.41;
    }
  }
  if (q.task === 'chase') {
    const a = nearest(
      b,
      q.props.filter((a) => a.life && a.kind === 0),
    );
    if (a) {
      a.v = 13;
      a.vx = 11;
      o.burst(a, 3);
    }
  }
  if (q.type === 'campaign' && q.index === 0) {
    if (q.task === 'drill') {
      const x = g.routes[i % 3];
      carve(o, x, 2.8, 2.81);
      o.pickup(x, 9);
    }
    if (q.task === 'forge') {
      for (const u of team(q)) {
        u.coins += 3;
        u.nextPower = (i + 4) % 14;
      }
      q.city.bulk = (q.city.bulk || 0) | (1 << i);
    }
    if (q.task === 'farm') c.funds += 12;
  }
  if (g.road) {
    c.distance += Math.round(dist(b, g.previous || q.pad));
    g.previous = point(b.x, b.z);
    if (q.task === 'toll') o.vehicle(front(b, b.face, 10), b.face + Math.PI, 11, -1, true);
    if (q.task === 'rescue' && i === 1) animal(o, 7, p, true);
  }
  if (g.holes) {
    const hole = nearest(b, g.holes, 5);
    if (hole) {
      g.holes = g.holes.filter((a) => a.id !== hole.id);
      o.burst(hole, 2);
    }
    if (q.task === 'engines') q.zero = t + 6;
    if (q.task === 'pods') g.escaped++;
  }
}
export function roadGoal(q, i, p) {
  const r = q.game.road;
  if (!r || !Number.isFinite(i)) return p;
  const step = r.path[i % 6];
  return mark(q, step, 0.45 + (step % 6) * 0.051);
}
export function advanceFront(o, dt) {
  const { q, t } = o,
    g = q.game,
    c = q.city;
  const players = living(q);
  if (!players.length) return;
  if (g.road) {
    for (const v of g.routes)
      if (!v.used) {
        const b = nearest(v, players, 3);
        if (!b) continue;
        v.used = true;
        o.burst(v, 1);
        if (v.kind === 3) {
          q.fuel = Math.min(100, q.fuel + 22);
          b.hp = Math.min(100, b.hp + 25);
          b.rig.health = b.rig.health.map((h, j) => (b.rig.kit[j] ? Math.min(100, h + 25) : 0));
          o.note('Pit stop • repairs and fuel');
        } else if (v.kind === 4) {
          b.coins += 12;
          b.rush = t + 6;
          c.detour = (c.detour + 1) % 10;
          o.note('Shortcut • a different town tomorrow');
        } else if (v.kind === 5) {
          c.citizens++;
          o.pickup(b, 9);
          o.note('New passenger • amateur mechanic');
        }
      }
    if (t >= g.any && g.road.event < 5) {
      g.any = t + 10;
      const b = players[o.rand(players.length)];
      switch (g.road.event) {
        case 0:
          o.vehicle(mark(q, q.chapter), heading(q.pad, b), 14, -1, true);
          break;
        case 1:
          o.hazard(front(b, b.face, 4), 4, 2, 13, 'Sinkhole');
          break;
        case 2:
          if (!q.boss.hp) animal(o, 7, mark(q, 2));
          break;
        case 3:
          for (const p of g.routes.filter((p) => !p.used)) o.spawn(12, p);
          break;
        case 4:
          o.drop(front(b, b.face, 7), 4.7, 1);
          break;
      }
    }
    if (g.collapse <= t) {
      const d = roadGoal(q, q.progress + 1);
      carve(o, d, 3.3, 4.61);
      o.hazard(d, 3.3, 2.4, 15, 'Bridge collapse');
      g.collapse = t + 4;
    }
  }
  if (g.holes) {
    if (g.nextBreach < t) {
      const id = q.serial++;
      g.holes.push({ ...mark(q, id, 0.69), id });
      if (g.holes.length > 6) g.holes.shift();
      g.nextBreach = t + 9.4;
    }
    q.air = Math.max(0, q.air - dt * g.holes.length * 1.31);
    for (const p of g.holes)
      for (const b of players) {
        if (dist(b, p) < 5.6) {
          if (q.task !== 'seal') impulse(b, p, -dt * 6);
          if (b.fire > t && !(p.weld > t)) {
            p.progress = (p.progress || 0) + 1;
            p.weld = t + 0.61;
            o.ray(b, p, 1);
          }
        }
      }
    for (const p of g.holes)
      if (p.progress >= 2) {
        q.air = Math.min(100, q.air + 12);
        o.burst(p, 1);
      }
    g.holes = g.holes.filter((a) => !(a.progress >= 2));
  }
  if (g.shelter) {
    const a = g.shelter;
    for (const z of q.mobs)
      if (dist(z, a) < 5 && !(z.raid > t)) {
        z.raid = t + 2.6;
        a.hp = Math.max(0, a.hp - 5);
        o.ray(z, a, 1);
      }
    if (players.some((b) => dist(b, a) < 4)) a.hp = Math.min(100, a.hp + dt * 5);
    if (a.hp <= 0) {
      q.deadline = t;
      o.news('The motel lost its last wall. Retry the night.');
    }
  }
  if (q.task === 'escort') {
    const z = nearest(g.hub, q.mobs, 5);
    if (z) {
      g.fort = Math.max(0, g.fort - dt * 4.5);
      toward(z, g.hub, dt * 3);
    }
    if (g.fort <= 0) {
      q.deadline = t;
      o.news('Fortress stranded. Repair on the next run.');
    }
  }
  if (q.task === 'city') {
    const active = q.props.filter((a) => a.life && a.site != null);
    if (!g.raided && g.invasion < t && active.length) {
      g.raided = true;
      for (let j = 0; j < Math.min(8, players.length + 3); j++) {
        const a = active[j % active.length];
        const e = front(a, j * 1.57, 9);
        const z = o.spawn([0, 6, 7, 12][j % 4], bounded(q, e.x, e.z));
        if (z) {
          z.raidSite = a.id;
          z.car = j % 2 === 1;
        }
      }
      o.news('The zoning board is here • protect your blocks!');
    }
    for (const z of q.mobs)
      if (z.raidSite) {
        const target = active.find((a) => a.id === z.raidSite);
        if (target && !(z.stall > t)) toward(z, target, dt * 4.2);
      }
  }
}
