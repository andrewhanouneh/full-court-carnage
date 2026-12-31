import { shortName, playerLabel } from './botKit.js'
import { fortFor, addRules, partyExtras, releaseStorm, collect } from './disasterRules.js';
import {
  carve,
  dist,
  nearest,
  team,
  living,
  front,
  toward,
  body,
  clamp,
  mark,
  point,
  bounded,
  block,
  heading,
  impulse,
  spot,
} from './disasterSpace.js';
import { jobs, calamities } from './disasterData.js';
import { fuse } from './disasterCombat.js';
export const fixtures = ['Couch', 'Dining table', 'Plumbing', 'Framed drawing', 'Fridge', 'Foundation'];
const demands = ['Airtime', 'No collision', 'Speed over 8', 'Drive backward'];
export const partsOfBody = [
  'Left leg',
  'Right leg',
  'Left hand',
  'Right hand',
  'Head',
  'Tail',
  'Wings',
  'Stomach',
];
const toys = ['Blue block', 'Moon biscuit', 'Squeaky goose', 'Receipt', 'Toy truck'];
export const partyGoals = [6, 11, 19, 5, 8, 18, 7, 5, 7, 12, 6, 6, 7, 6, 6];
const depots = [
  [-0.6, 0.34],
  [0.6, -0.34],
];
export const depot = (q, b) => {
  const d = depots[b.id % 2];
  return { x: d[0] * q.size.x, z: d[1] * q.size.z };
};
const destination = (q, n) => mark(q, n + q.round * 13, 0.68);
export function partyStart(o) {
  const { q, t } = o,
    j = q.index,
    crew = team(q);
  q.goal = partyGoals[j];
  q.race = !o.m.z && crew.length > 1 && ![3, 8, 14].includes(j);
  q.teamGame = q.race && [0, 11].includes(j);
  q.teamTotals = [0, 0];
  q.title = jobs[j][0];
  q.guide = jobs[j][1];
  q.spawnMounted = [4, 5, 10, 12].includes(j);
  const g = (q.game = {
    turn: 0,
    clock: t + 10,
    ball: crew[0].id,
    stop: 0,
    step: 0,
    rate: 0,
    items: [],
    base: body(0, 0),
    hub: body(0, 0),
    next: t + 1,
    private: t + 10,
    ring: 0,
    inspect: t + 12,
    passengers: [],
    meter: 0,
  });
  if ([0, 4].includes(j)) {
    for (let i = 0; i < 12; i++) {
      const p = destination(q, i);
      g.items.push({ ...p, id: i, k: i % 6, held: -1, hard: j === 0 && [2, 5].includes(i % 6) ? 2 : 0 });
    }
    if (j === 4) {
      g.bases = (q.race ? crew : crew.slice(0, 1)).map((b, i, a) => {
        const offset = (2 * Math.PI * i) / a.length;
        return {
          ...body(12 * Math.sin(offset), 11 * Math.cos(offset)),
          owner: q.race ? b.id : -1,
          offset,
          face: offset + Math.PI / 2,
          raid: 0,
        };
      });
    }
  }
  if (j === 1 || j === 9) {
    for (let i = 0; i < 10; i++)
      g.items.push({ ...destination(q, i), id: i, owner: -1, level: 0, value: 3 + (i % 4), wear: 0 });
  }
  if (j === 2) {
    for (let row = 0; row < 4; row++)
      for (let i = 0; i <= row; i++)
        g.items.push({ ...body((i - row / 2) * 2.7, -3 - row * 2.45), id: g.items.length, down: false });
  }
  if (j === 3) g.fuses = Array.from({ length: 4 }, (_, i) => ({ ...destination(q, i), id: i }));
  if (j === 5 || j === 6 || j === 7 || j === 11 || j === 13 || j === 14)
    g.items = Array.from({ length: 6 }, (_, i) => ({ ...destination(q, i), id: i }));
  if (j === 6) {
    g.hub.hp = 100;
    g.anger = 0;
    g.demand = 0;
  }
  if (j === 7) {
    g.ball = crew.at(-1).id;
    g.next = t + 3;
  }
  if (j === 8) {
    g.hub.face = 0;
    g.hub.limbs = Array(8).fill(0);
    g.hub.jump = 0;
  }
  if (j === 10) {
    g.parking = destination(q, 0);
    g.clock = t + 14;
  }
  if (j === 11) g.altar = point(0, -6);
  if (j === 12) {
    g.radius = 0.31;
    for (const b of crew) b.lives = 3;
  }
  if (j === 13) {
    g.tapes = [];
    g.next = t + 5;
  }
  if (j === 14) {
    g.exit = destination(q, 4);
    g.lock = 0;
    g.clock = t + 14;
  }
  for (const b of crew) {
    b.ballot = -1;
    b.held = -1;
    b.bonus = 0;
    b.fare = -1;
    b.pass = -1;
    b.home = depot(q, b);
    b.stars = 0;
    b.side = b.id % 2;
    b.step = 0;
    b.homeValue = 0;
    b.roleName = partsOfBody[b.id % 8];
    if (j === 1) b.coins = 28;
  }
  addRules(o, j);
}
const seat = (q, b) => q.index === 2 && q.game.ball === b.id;
const isCrasher = (q, b) => q.teamGame && b.side === 1;
function flag(p, name, reach = 3.4) {
  return { ...p, name, reach };
}
export function partyGoal(o, b) {
  const { q, t } = o,
    g = q.game,
    j = q.index;
  const my = o.progress(b);
  switch (j) {
    case 0:
    case 4: {
      if (b.held >= 0)
        return flag(
          j === 0 ? b.home : fortFor(q, b),
          j === 0 ? 'Deliver to your side' : q.race ? 'Bolt to your fortress' : 'Bolt to the fortress',
          5.2,
        );
      const available = g.items.filter((a) => a.held < 0);
      const item =
        j === 0
          ? nearest(
              b,
              available.filter((a) => !(b.inventory & (1 << a.k))),
            ) || nearest(b, available)
          : nearest(b, available);
      if (!item) return flag(b.home, 'Intercept a carrier');
      return flag(item, (item.hard ? 'Break loose • ' : 'Take ') + fixtures[item.k], 4);
    }
    case 1:
    case 9: {
      const owned = g.items.filter((i) => i.owner === b.id);
      const target =
        nearest(
          b,
          g.items.filter((a) => a.owner === b.id && a.level < 3),
        ) ||
        nearest(
          b,
          g.items.filter((a) => a.owner < 0),
        );
      const lot = target || nearest(b, g.items);
      return flag(
        lot,
        j === 1
          ? (lot.owner === b.id ? 'Upgrade' : 'Buy') + ' • $' + (lot.value + lot.level * 2)
          : 'Build an extension • $4',
        4,
      );
    }
    case 2:
      return flag(
        nearest(
          b,
          g.items.filter((a) => !a.down),
        ) || g.items[0],
        seat(q, b) ? 'Roll through pins • L dash' : 'Move a pin or build a bumper',
        5,
      );
    case 3:
      if (g.lit === 4) return flag(b, 'Survive the storm • ' + Math.max(0, Math.ceil(g.clearAt - t)) + 's');
      return flag(
        g.fuses[q.progress % 4],
        g.private > t ? 'Vote in secret • L ignite' : 'Ignite the next fuse',
        4,
      );
    case 5:
      return b.fare < 0
        ? flag(g.items[b.step % 6], 'Collect a fare')
        : flag(g.items[(b.fare + 3) % 6], 'Drop off • ' + demands[b.step % 4], 4.5);
    case 6:
      return b.held < 0
        ? flag(g.items[g.demand], 'Fetch ' + toys[g.demand])
        : flag(g.hub, 'Feed the toddler', 5);
    case 7: {
      const seeker = q.race && g.ball === b.id;
      if (seeker) {
        const players = team(q).filter((a) => a !== b && !(a.tagged > t));
        const other = nearest(
          b,
          players.filter((u) => !(u.disguise > t) || u.exposed > t || dist(b, u) < 4),
        );
        return other
          ? flag(other, 'Tag a fake', 4)
          : flag(g.items[Math.floor(t / 5) % 6], 'Scan for a fake', 4);
      }
      const prop = nearest(
        b,
        q.props.filter((a) => a.life),
      );
      return flag(prop || g.items[0], b.disguise > t ? 'Hold still • fool the scan' : 'Copy a prop', 4);
    }
    case 8:
      return flag(destination(q, q.progress), b.roleName + ' • L coordinate a stomp', 4.5);
    case 10:
      return flag(g.parking, 'Stop inside • L handbrake', 4);
    case 11: {
      if (isCrasher(q, b))
        return b.held < 0 ? flag(g.altar, 'Steal a ring') : flag(b.home, 'Run off with it');
      if (b.held < 0 && my % 5 === 1 && g.bouquet.held < 0) return flag(g.bouquet, 'Catch the bouquet', 4.5);
      return b.held < 0
        ? flag(
            g.items[my % 5],
            ['Find the rings', 'Find the flowers', 'Find the cake', 'Find the band', 'Find the officiant'][
              my % 5
            ],
          )
        : flag(g.altar, 'Walk down the aisle', 4.4);
    }
    case 12:
      return flag(
        mark(q, my + 2, g.radius),
        my >= 2 && !b.ride
          ? 'R board a machine'
          : my
            ? 'Upgrade transport at beacon'
            : 'Claim expanding beacon',
        4,
      );
    case 13: {
      if (b.pass < 0) return flag(g.items[b.step % 6], 'Stamp this timeline');
      if (!b.stamped) return flag(g.items[(b.step + 2) % 6], 'Stamp the future');
      const echo = q.echo.find((a) => a.owner === b.id && !a.hostile);
      return flag(
        echo || g.items[(b.step + 2) % 6],
        echo ? 'Meet your past self' : 'Deliver before the rewind',
        4,
      );
    }
    case 14:
      if (q.progress === 4) return flag(g.shell, 'Unlock the moving outer room', 5);
      return q.progress < 3
        ? flag(g.items[q.progress], 'Key ' + (q.progress + 1) + ' of 3')
        : flag(g.exit, q.progress === 3 ? 'Catch the exit' : 'Escape the outer room', 4.8);
  }
}
function roll(o, b) {
  const { q } = o,
    g = q.game,
    p = partyGoal(o, b);
  const a = heading(b, p);
  b.vx += Math.sin(a) * 22;
  b.vz += Math.cos(a) * 22;
  b.rolling = o.t + 1.2;
}
function pin(o, b, p) {
  p.down = true;
  p.v = 9;
  impulse(p, b, 12);
  o.burst(p, 3);
  o.score(b, 1);
}
function build(o, b, f) {
  const { q } = o,
    g = q.game;
  if (f.owner >= 0 && f.owner !== b.id) {
    const owner = q.crew[f.owner];
    if (q.race && owner) {
      owner.coins = Math.max(0, owner.coins - 3);
      b.coins += 3;
      if (--f.level <= 0) {
        f.owner = -1;
        f.level = 0;
        o.score(b, 1);
      }
      o.burst(f, 0);
      return;
    }
  }
  if (f.level >= 3) {
    b.coins += f.value;
    return o.note('Rent collected • Find another lot');
  }
  const cost = q.index === 1 ? f.value + f.level * 2 : 4;
  if (b.coins < cost) {
    b.coins += 12;
    b.debtDue = o.t + 11;
    for (const u of team(q)) if (u !== b) u.v = 9;
    carve(o, b, 3, 3);
    o.news('Emergency loan • The bank shook the floor.');
    return;
  }
  b.coins -= cost;
  f.level++;
  f.owner = b.id;
  f.wear = 0;
  if (q.index === 1) for (const u of team(q)) if (o.rival(u, b)) u.coins = Math.max(0, u.coins - 1);
  b.homeValue += f.value;
  o.score(b, 1);
}
export function partyUse(o, b) {
  const { q, t } = o,
    g = q.game,
    j = q.index;
  const here = j === 8 ? g.hub : b;
  const p = partyGoal(o, b);
  if (j === 2) {
    if (seat(q, b)) {
      roll(o, b);
      return;
    }
    const a = nearest(
      b,
      g.items.filter((a) => !a.down),
      5,
    );
    if (a) {
      const next = front(b, b.face, 2);
      Object.assign(a, bounded(q, next.x, next.z));
      b.points += 3;
    } else block(o, b, 12, 2, { expires: t + 6, bumper: true });
    return;
  }
  if (j === 8) {
    const i = b.id % 8;
    g.hub.limbs[i] = t + 0.72;
    if (i < 2) {
      g.hub.jump = t + 0.74;
      g.hub.v = 13;
    } else if (i < 4)
      for (const z of q.mobs.filter((z) => dist(z, g.hub) < 8)) {
        o.hit(z, b, 24);
        impulse(z, g.hub, 15);
      }
    else if (i === 4) g.roar = t + 1.5;
    else if (i === 5) {
      for (const p of q.props)
        if (p.life && dist(p, g.hub) < 8) {
          impulse(p, g.hub, 22);
          p.v = 12;
        }
    } else if (i === 6) g.hub.v = 21;
    else for (const u of living(q)) u.hp = Math.min(100, u.hp + 6);
  }
  if (j === 11 && t >= (b.batter || 0) && dist(b, p) > p.reach && g.cakes.length < 10) {
    const a =
      nearest(
        b,
        living(q).filter((u) => o.rival(b, u)),
      ) ||
      nearest(b, q.mobs) ||
      g.altar;
    const f = heading(b, a);
    b.batter = t + 2.8;
    g.cakes.push({
      ...body(b.x, b.z),
      by: b.id,
      id: ++q.serial,
      v: 10,
      h: 1,
      vx: Math.sin(f) * 23,
      vz: Math.cos(f) * 23,
      expire: t + 2,
    });
    return;
  }
  if (j === 10) {
    b.brake = t + 1.6;
    b.vx = b.vz = 0;
  }
  if (j === 13 && b.pass >= 0 && dist(b, p) > p.reach && b.rewind && t > b.rewindAt) {
    Object.assign(b, b.rewind);
    b.rewindAt = t + 3;
    o.burst(b, 3);
    return;
  }
  if ([1, 9].includes(j)) {
    const f = g.items[p.id] ?? nearest(b, g.items, 4);
    const enemy = nearest(
      b,
      g.items.filter((a) => a.owner >= 0 && a.owner !== b.id),
      2.8,
    );
    if (enemy && q.race) return build(o, b, enemy);
    if (f && dist(b, f) < 4) return build(o, b, f);
  }
  if (dist(here, p) > p.reach) return o.note(p.name + ' • follow the gold trail');
  switch (j) {
    case 0:
    case 4:
      if (b.held < 0) {
        const f = g.items[p.id];
        if (f.hard) {
          f.hard--;
          o.burst(f, 0);
          b.points += 3;
          return;
        }
        f.held = b.id;
        b.held = f.id;
        o.note(shortName(b) + ' got the ' + fixtures[f.k]);
        return;
      } else {
        const a = g.items[b.held];
        collect(o, b, a);
        a.held = -1;
        b.held = -1;
        g.meter++;
        o.score(b, 1);
        return;
      }
    case 3:
      if ((g.lit || 0) >= 4) return;
      g.lit = (g.lit || 0) + 1;
      if (g.lit >= 4) releaseStorm(o);
      o.score(b, 1);
      return;
    case 5: {
      if (!b.ride) return o.note('Board a vehicle with R to take a passenger');
      if (b.fare < 0) {
        b.fare = b.step % 6;
        b.trip = t;
        b.bonus = 0;
        b.startHP = b.hp;
        return;
      }
      const met = [b.bonus > 0, b.hp >= b.startHP, b.bonus > 0, b.bonus > 0][b.step % 4];
      const stars = 2 + (met ? 2 : 0) + (t - b.trip < 14 ? 1 : 0);
      b.stars += stars;
      b.points += stars * 4;
      b.fare = -1;
      b.step++;
      o.score(b, stars);
      o.news(
        stars + ' stars • ' + (met ? 'Please stop following me.' : 'The trunk was surprisingly spacious.'),
      );
      break;
    }
    case 6:
      if (b.held < 0) b.held = g.demand;
      else {
        if (b.held === g.demand) {
          g.anger = 0;
          g.demand = (g.demand + 1) % 5;
          o.score(b, 1);
        }
        b.held = -1;
      }
      break;
    case 7:
      if (q.race && g.ball === b.id) {
        const u = q.crew[p.id];
        if (u && b !== u && dist(b, u) < 4 && !(u.tagged > t)) {
          u.disguise = 0;
          u.tagged = t + 4;
          u.v = 8;
          o.score(b, 1);
        } else {
          const suspect = nearest(
            b,
            team(q).filter((u) => u !== b),
            12,
          );
          if (suspect) suspect.exposed = t + 2.6;
          g.pulse = t + 1;
          o.burst(b, 3);
        }
      } else if (!(b.tagged > t) && !(b.disguise > t)) {
        b.costume = p.kind ?? 0;
        b.disguise = t + 13;
        b.hiding = t + 0.85;
        b.vx = b.vz = 0;
      }
      break;
    case 8:
      g.hub.jump = t + 1;
      g.hub.v = 11;
      o.score(b, 1);
      break;
    case 10:
      if (!b.ride) o.note('Board with R and hold the space');
      break;
    case 11:
      if (b.held < 0) {
        b.held = isCrasher(q, b) ? 0 : o.progress(b) % 5;
        if (b.held === 1) {
          if (g.bouquet.held >= 0) {
            b.held = -1;
            return o.note('Escort the bouquet');
          }
          g.bouquet.held = b.id;
        }
        o.note(isCrasher(q, b) ? 'Steal the ring before the vows' : 'Escort the procession');
      } else {
        if (g.bouquet.held === b.id) {
          g.bouquet.held = -1;
          Object.assign(g.bouquet, destination(q, 1));
        }
        b.held = -1;
        g.ceremony += isCrasher(q, b) ? -1 : 1;
        o.score(b, 1);
        o.burst(p, 2);
        for (const a of q.mobs) if (dist(a, p) < 8) impulse(a, p, 22);
      }
      break;
    case 12: {
      if (o.progress(b) >= 2 && !b.ride) return o.note('Bring your vehicle to the next beacon • R boards');
      g.stop = Math.max(g.stop, o.progress(b) + 1);
      g.radius = Math.min(0.94, 0.31 + g.stop * 0.092);
      const i = b.rig.kit.indexOf(0);
      if (i >= 0) {
        b.rig.kit[i] = [1, 7, 4, 11, 16, 9, 6][b.step % 7];
        b.rig.health[i] = 100;
        b.rig.rev = ++b.revision;
      }
      b.step++;
      b.rush = t + 5;
      o.score(b, 1);
      o.pickup(b, o.rand(14));
      break;
    }
    case 13:
      if (b.pass < 0) {
        b.pass = b.step;
        b.stamped = false;
        b.rewind = point(b.x, b.z);
        b.rewindAt = t + 1;
        o.echo(b, false);
      } else if (!b.stamped) {
        b.stamped = true;
        Object.assign(b, b.rewind);
        b.vx = b.vz = 0;
        o.burst(b, 3);
        o.echo(b, false);
      } else {
        b.step++;
        b.pass = -1;
        o.score(b, 1);
        o.burst(b, 2);
      }
      break;
    case 14:
      if (q.progress >= 3) {
        g.outside = true;
        const next = destination(q, ++g.lock + 4);
        Object.assign(g.exit, next);
        for (const u of team(q)) {
          u.x = 0;
          u.z = 0;
        }
        o.catastrophe(5);
      }
      o.score(b, 1);
      break;
  }
}
export function jointMove(o, dt) {
  const { q, t } = o,
    g = q.game,
    h = g.hub,
    players = living(q);
  let x = 0,
    z = 0,
    f = 0;
  for (const u of players) {
    const a = o.inputs[u.id] || {},
      i = u.id % 8;
    const w = i < 2 ? 1.4 : i === 6 ? 1.15 : 0.85;
    if (Math.abs(a.x) + Math.abs(a.y) > 0.1) {
      x += a.x * w;
      z -= a.y * w;
      f += w;
      g.hub.limbs[i] = t + 0.24;
    }
    if (i === 6 && g.hub.limbs[6] > t && h.h < 3) h.v = 5;
    if (i === 7 && g.hub.limbs[7] > t) for (const a of players) a.hp = Math.min(100, a.hp + dt * 3);
  }
  const size = Math.max(1, f * 0.62, Math.hypot(x, z));
  h.vx = (x / size) * 10;
  h.vz = (z / size) * 10;
  if (f) h.face = Math.atan2(x, z);
  o.physics(h, dt);
  for (const u of players) {
    const p = front(h, h.face + (u.id * Math.PI) / 4, 1.32);
    u.x = p.x;
    u.z = p.z;
    u.h = h.h + 1.9;
  }
  if (h.jump > t) for (const m of q.mobs) if (dist(m, h) < 4) o.hit(m, players[0], 4);
}
// A player with three wrecks stays in the match as an active hazard.
// Simultaneous knockouts go to the pilot with the most beacons, then points.
function lastStanding(q) {
  const eligible = team(q).filter((b) => !b.out);
  if (eligible.length > 1) return false;
  const winner = eligible[0] || team(q).sort((a, b) => b.meter - a.meter || b.points - a.points)[0];
  if (!winner) return false;
  q.top = winner.id;
  q.complete = true;
  return true;
}
export function partyTick(o, dt) {
  const { q, t } = o,
    j = q.index,
    g = q.game,
    players = living(q);
  if (j === 12 && q.race && lastStanding(q)) return;
  if (j === 10) for (const b of team(q)) if (b.ghost || !b.ride || b.seat != null) b.stopped = 0;
  if (!players.length) return;
  partyExtras(o, dt);
  if ([0, 4].includes(j)) {
    if (j === 4)
      for (const fort of g.bases) {
        const a = (t - q.start) * 0.315 + fort.offset;
        fort.x = 12 * Math.sin(a);
        fort.z = 11 * Math.cos(a);
        fort.face = a + Math.PI / 2;
      }

    for (const a of g.items)
      if (a.held >= 0) {
        const u = q.crew[a.held];
        if (!u || u.ghost || u.left) {
          a.held = -1;
          Object.assign(a, spot(q));
          if (u) u.held = -1;
          continue;
        }
        a.x = u.x;
        a.z = u.z;
        for (const rival of players)
          if (o.rival(u, rival) && rival.held < 0 && rival.fire > t && dist(u, rival) < 2 && !(a.cool > t)) {
            rival.held = a.id;
            u.held = -1;
            a.held = rival.id;
            a.cool = t + 2;
            break;
          }
      }
  }
  if (j === 1 || j === 9) {
    for (const a of g.items)
      if (a.owner >= 0 && a.level > 0) {
        const u = q.crew[a.owner];
        if (u && t >= g.next) u.coins += a.level;
        for (const p of players)
          if (u && o.rival(u, p) && dist(p, a) < 3 && t >= g.next) {
            const tax = Math.min(p.coins, a.level);
            p.coins -= tax;
            u.coins += tax;
            if (!p.coins) {
              p.v = 9;
              carve(o, p, 2, 3);
            }
          }
      }
    if (t >= g.next) g.next = t + 3;
    if (j === 9 && t >= g.inspect) {
      const a = g.items.find((i) => i.level > 0);
      if (a) {
        const z = o.spawn(2, front(a, 1, 6), true);
        if (z) z.inspector = true;
      }
      g.inspect = t + 6;
    }
    for (const z of q.mobs)
      if (z.inspector) {
        const a = nearest(
          z,
          g.items.filter((a) => a.level > 0),
        );
        if (a) {
          toward(z, a, dt * 7);
          if (dist(z, a) < 2) {
            a.level--;
            z.hp = 0;
            o.burst(a, 0);
          }
        }
      }
  }
  if (j === 2 || j === 7) {
    if (t > g.clock || (j === 2 && g.items.every((p) => p.down)) || !players.some((b) => b.id === g.ball)) {
      const i = players.findIndex((b) => b.id === g.ball);
      g.ball = players[(i + 1) % players.length].id;
      g.clock = t + 10;
      if (j === 2) {
        for (let row = 0; row < 4; row++)
          for (let n = 0; n <= row; n++) {
            const pin = g.items[n + (row * (row + 1)) / 2];
            Object.assign(pin, body((n - row / 2) * 2.7, -3 - row * 2.45), { down: false });
          }
        const next = q.crew[g.ball];
        next.x = 0;
        next.z = 5;
        next.vx = 0;
        next.vz = 0;
        g.turn++;
        o.note('Roll ' + (g.turn + 1) + ' • ' + playerLabel(q, g.ball) + ' is the ball');
      }
    }
    if (j === 2) {
      const b = q.crew[g.ball];
      if (!b) return;
      if (!g.rollers.includes(b.id)) g.rollers.push(b.id);
      if (
        g.waiting &&
        players.every((a) => g.rollers.includes(a.id)) &&
        (!q.race || g.clock < t + 1 || g.items.every((p) => p.down))
      ) {
        const high = players.sort((a, c) => o.progress(c) - o.progress(a) || c.points - a.points)[0];
        if (o.progress(high) >= q.goal) {
          q.complete = true;
          q.top = high.id;
        }
      }
      for (const p of g.items) {
        if (p.down) {
          o.physics(p, dt);
          continue;
        }
        if (dist(b, p) < 2.85 && Math.hypot(b.vx, b.vz) > 1.6) pin(o, b, p);
      }
      for (const a of q.props)
        if (a.life && a.bumper && dist(b, a) < 2.5) {
          impulse(b, a, 15);
          a.life = 0;
        }
    } else
      for (const u of players)
        if ((!q.race || u.id !== g.ball) && u.disguise > t && t >= u.hiding) {
          if (Math.hypot(u.vx, u.vz) < 1.2) {
            u.hiding = t + 1.75;
            o.score(u, 1);
          } else u.disguise = 0;
        }
  }
  if (j === 3 && t >= g.private && g.private > 0) {
    releaseStorm(o);
  }
  if (j === 5)
    for (const u of players)
      if (u.fare >= 0) {
        const d = u.step % 4;
        if ((d === 0 && u.h > 1.2) || (d === 2 && Math.hypot(u.vx, u.vz) > 8) || (d === 3 && u.vz > 4))
          u.bonus = 1;
      }
  if (j === 6) {
    const a = nearest(g.hub, players);
    toward(g.hub, a, dt * 3);
    g.anger += dt;
    if (g.anger >= 11) {
      g.anger = 0;
      for (const p of q.props) if (p.life && dist(g.hub, p) < 9) o.smash(p, a);
      o.hazard(g.hub, 8, 1.4, 20, 'Tantrum');
    }
  }
  if (j === 8) jointMove(o, dt);
  if (j === 10) {
    if (t >= g.next) {
      o.vehicle({ x: -q.size.x + 1, z: g.parking.z + o.rand(9) - 4 }, Math.PI / 2, 13 + o.rand(8), -1);
      g.next = t + 0.8;
    }
    const moveSpot = (delay) => {
      g.parking = destination(q, ++g.stop);
      g.clock = t + delay;
      for (const player of team(q)) player.stopped = 0;
    };
    if (t >= g.clock) moveSpot(13);
    for (const b of players) {
      // The handbrake resists the small impulses from traffic and wreckage.
      // A rival can still knock the vehicle beyond the stripe and reset the hold.
      const parked = dist(b, g.parking) < 3.1 && b.ride && b.seat == null;
      if (parked && b.brake > t && Math.hypot(b.vx, b.vz) < 12) b.vx = b.vz = 0;
      if (!parked || Math.hypot(b.vx, b.vz) > 1.6) {
        b.stopped = 0;
        continue;
      }
      b.stopped = (b.stopped || 0) + dt;
      if (b.stopped + 1e-9 >= 1.26) {
        o.score(b, 1);
        moveSpot(14);
        break;
      }
    }
  }
  if (j === 11 && t > g.next) {
    o.drop(g.altar, 3, 2);
    for (const u of players) if (u.held >= 0) o.drop(u, 2.82, 2);
    g.next = t + 7;
  }
  if (j === 12) g.radius = Math.min(0.94, g.radius + dt * 0.004);
  if (j === 13) {
    if (t >= g.next) {
      g.next = t + 6;
      for (const b of players) o.echo(b, false);
    }
    for (const e of q.echo) {
      const u = q.crew[e.owner];
      if (!u || e.stolen) continue;
      const thief = players.find((b) => o.rival(b, u) && dist(b, e) < 1.7 && b.fire > t);
      if (thief) {
        e.stolen = true;
        thief.points += 8;
        u.pass = -1;
        o.burst(thief, 1);
      }
    }
  }
  if (j === 14) {
    const a = destination(q, Math.floor(t / 5));
    toward(g.exit, a, dt * 4.6);
    if (g.clock < t) {
      g.clock = t + 14;
      for (const p of g.items) Object.assign(p, spot(q));
      o.news('The room changed the locks.');
    }
  }
}
