import { shortName } from './botKit.js'
import { flight, split, bond, staple } from './disasterArsenal.js';
import { instruments, mutations, haunting, professions } from './disasterData.js';
import {
  dist,
  team,
  living,
  nearest,
  toward,
  impulse,
  heading,
  front,
  body,
  block,
  bounded,
  carve,
  spot,
  clamp,
} from './disasterSpace.js';
import { absorb, wear, impact } from './scrap.js';

export const has = (b, n) => b.power.includes(n);
const take = (b, n) => {
  b.power = b.power.filter((x) => x !== n);
};
export function fuse(o, b, n, starting = false) {
  if (!has(b, n)) {
    b.power.push(n);
    if (b.power.length > 4) b.power.shift();
  }
  if (has(b, 2)) b.legs = Math.min(8, b.legs + 1);
  if (!has(b, 2)) b.legs = 0;
  if (!has(b, 6)) b.scale = 1;
  if (!has(b, 10)) b.momentum = 0;
  if (n === 3) {
    b.rewind = o.t + 1;
    if (!starting) restore(o, b);
  }
  if (n === 9) for (let j = 0; j < 3; j++) helper(o, b, 1, b);
  if (n === 11) {
    const p = nearest(
      b,
      o.q.props.filter((p) => p.life && !p.locked),
      7,
    );
    b.costume = p?.kind ?? 7;
    b.disguise = o.t + 16;
  }
  b.nextPower = (n + 1) % mutations.length;
  if (!starting) o.note(shortName(b) + ' • ' + mutations[n] + ' • ' + b.power.length + '/4');
}
export function restore(o, b) {
  const { q, t } = o;
  let changed = 0;
  for (const p of q.props)
    if (!p.life && !p.locked && !p.test && !p.foe && dist(p, b) < 13) {
      p.life = p.max;
      p.h = p.tier * 2.35 || 0;
      p.v = 0;
      p.vx = p.vz = 0;
      changed++;
    }
  const before = q.pits.length;
  q.pits = q.pits.filter((p) => dist(p, b) > 14);
  if (before > q.pits.length || changed) {
    b.rewind = t + 16;
    o.burst(b, 2);
    o.note(
      'Weaponized Nostalgia • ' + changed + ' rebuilt, ' + (before - q.pits.length) + ' craters patched',
    );
  } else b.rewind = t + 1;
}
export function revive(o, b) {
  b.hp = 84;
  b.ghost = false;
  b.soul = 0;
  b.shield = o.t + 3;
  b.revives++;
  b.seat = null;
  b.v = 8;
  b.h = 1;
  b.shards = 0;
  b.costume = null;
  o.news(shortName(b) + ' is alive. HR has been notified.');
  o.burst(b, 1);
}
export function hurt(o, b, amount, by) {
  const { q, t } = o;
  if (!b || b.ghost || b.left || b.shield > t || o.g.god || q.intermission || amount <= 0) return;
  if (!by && has(b, 5)) return;
  if (has(b, 0) && o.rand(4) === 0) {
    b.shield = t + 1.5;
    b.v = 8;
    o.burst(b, 3);
    return;
  }
  if (b.ride && b.rig) amount = absorb(o, b, amount);
  if (has(b, 6)) {
    b.scale = Math.min(2.6, b.scale + 0.16);
    amount *= 0.46;
  }
  if (has(b, 8)) {
    if (by) {
      b.rush = t + 5;
      impulse(by, b, 8);
    } else b.v = 11;
    amount *= 0.7;
  }
  b.shield = t + 0.76;
  b.hp = Math.max(0, b.hp - Math.round(amount));
  if (b.hp > 0) return;
  if (has(b, 13)) {
    take(b, 13);
    b.hp = 65;
    b.shield = t + 5;
    b.v = 16;
    o.news('A piano missed ' + shortName(b) + '. It hit the paperwork.');
    return;
  }
  if (has(b, 12) && !b.shards) {
    take(b, 12);
    b.shards = t + 9;
    b.hp = 1;
    b.shield = t + 9;
    return;
  }
  b.ghost = true;
  b.back = t + 16;
  b.soul = 0;
  b.seat = null;
  b.edit = null;
  b.deaths++;
  b.role = (b.role + b.revives) % haunting.length;
  b.skill = t + 0.3;
  b.carry = null;
  b.disguise = 0;
  if (q.type === 'party' && q.index === 12 && q.race) b.out = --b.lives <= 0;
  if (by?.player) {
    by.points += 15;
    by.pvp++;
    by.coins += 4;
  }
  o.news(shortName(b) + ' clocks in as ' + haunting[b.role] + ' • J switch • H haunt');
}
export function damage(o, z, b, amount) {
  const { q, t } = o;
  if (!z || !(z.hp > 0) || !b || !(amount > 0)) return;
  if (z.player) {
    if (z !== b && o.rival(b, z)) hurt(o, z, amount * 0.48, b);
    return;
  }
  if (z === q.boss) return o.bossHit(b, amount);
  if (z.armor > 0) {
    const n = Math.min(z.armor, amount * 0.65);
    z.armor -= n;
    amount -= n;
  }
  if (z.variant === 4 && b.tool === 5) amount *= 1.5;
  z.hp = Math.max(0, z.hp - amount);
  if (z.hp > 0) return;
  b.ko++;
  b.points += 6;
  b.coins += 3;
  q.kills++;
  q.city.credits += 1;
  if (z.tax) b.coins += z.tax;
  if (z.rebuilt)
    for (const k of z.rebuilt)
      if (q.scrap.length < 30)
        q.scrap.push({ ...front(z, o.rand(628) / 100, 1.4), id: ++q.serial, k, at: t });
  if (z.heavy || o.rand(5) === 0) o.pickup(z, o.rand(14));
  if (q.corpses.length < 12) q.corpses.push({ x: z.x, z: z.z, kind: z.kind, until: t + 9 });
  o.burst(z, 2);
}
function helper(o, b, kind, at, target) {
  const { q, t } = o;
  if (q.helpers.length >= 18) q.helpers.shift();
  q.helpers.push({
    ...body(at.x, at.z),
    id: ++q.serial,
    owner: b.id,
    kind,
    next: t + 0.1,
    until: t + (kind === 0 ? 13 : 9),
    hunt: target?.id,
    skin: b.costume,
  });
}
export function assistants(o, dt) {
  const { q, t } = o;
  for (const h of q.helpers) {
    const b = q.crew[h.owner];
    if (!b) continue;
    const list = o.targets(b);
    const z = list.find((a) => a.id === h.hunt) || nearest(h, list);
    const at = z || front(b, t * 1.4 + h.id, 3);
    if (h.v || h.h) o.physics(h, dt);
    toward(h, at, (h.kind === 0 ? 13 : h.kind === 1 ? 6 : 9) * dt);
    if (!z || h.next > t || dist(z, h) > (h.kind === 0 ? 2 : 9)) continue;
    const miss = h.kind === 1 && o.rand(5) === 0;
    if (miss) h.v = 9;
    else {
      o.hit(z, b, h.kind === 0 ? 13 : 9);
      o.ray(h, z, h.kind);
    }
    h.next = t + 0.68;
  }
  q.helpers = q.helpers.filter((h) => h.until > t);
}
export function haunt(o, b, k) {
  const { q, t } = o;
  if (k & 2) b.role = (b.role + 1) % haunting.length;
  if (k & 4) b.role = (b.role + haunting.length - 1) % haunting.length;
  if (!b.out && (t > b.back || b.soul >= 4)) return o.revive(b);
  if (!(k & 17) || t < b.skill) return;
  const ally = nearest(b, living(q)),
    prop = nearest(
      b,
      q.props.filter((p) => p.life && !p.locked),
    ),
    z = nearest(b, o.targets(b));
  let helped = true;
  switch (b.role) {
    case 0:
      if (prop) {
        impulse(prop, z || b, -18);
        prop.v = 9;
        b.costume = prop.kind;
        b.grip = prop.id;
        b.disguise = t + 2.5;
        o.burst(prop, 0);
      } else helped = false;
      break;
    case 1:
      if (ally) {
        ally.v = 6;
        ally.hp = Math.min(100, ally.hp + 20);
        ally.shield = t + 2;
        ally.h = Math.min(ally.h, 3);
        o.ray(b, ally, 1);
      } else helped = false;
      break;
    case 2:
      if (!nearest(b, o.targets(b), 14)) {
        helped = false;
        break;
      }
      for (const m of o
        .targets(b)
        .filter((a) => dist(a, b) < 14)
        .slice(0, 5)) {
        o.hit(m, b, 24);
        o.ray(b, m, 3);
      }
      break;
    case 3:
      if (!nearest(b, q.mobs, 10)) {
        helped = false;
        break;
      }
      for (const m of q.mobs.filter((a) => dist(a, b) < 10).slice(0, 4)) {
        m.friend = t + 7;
        m.master = b.id;
      }
      break;
    case 4:
      if (ally?.rig) {
        ally.rig.boost = t + 2;
        ally.rig.health = ally.rig.health.map((n, i) => (ally.rig.kit[i] ? Math.min(100, n + 30) : 0));
        o.ray(b, ally, 1);
      } else helped = false;
      break;
    case 5:
      for (const a of [...q.mobs, ...q.traffic, ...living(q)])
        if (dist(a, b) < 13) {
          a.vx = -a.vx;
          a.vz = -a.vz;
          a.stall = t + 1;
          impulse(a, b, 13);
        }
      break;
    case 6:
      for (const a of [...q.mobs, ...q.props])
        if (dist(a, b) < 11 && !a.locked) {
          toward(a, b, 4);
          a.v = 6;
        }
      break;
    case 7:
      if (q.boss.hp > 0) {
        q.boss.next += 0.65;
        o.hit(q.boss, b, 32);
        o.ray(b, q.boss, 2);
      } else if (z) {
        z.stall = t + 2;
        o.hit(z, b, 28);
      } else helped = false;
      break;
  }
  b.skill = t + (helped ? 2.1 : 0.55);
  if (helped) {
    b.soul = Math.min(4, b.soul + 1);
    b.points += 4;
    o.burst(b, b.role % 4);
  } else o.note('No target • J changes the afterlife');
}
export function shoot(o, b, aimed = false) {
  const { q, t } = o,
    k = b.tool;
  if (t < b.fire || b.stall > t) return;
  if (b.bill?.rounds > 0 && b.bill.gun === k) {
    if (b.coins < 3) {
      b.fire = t + 0.57;
      o.note('Out of cash • change weapons to skip the fee.');
      return;
    }
    b.coins -= 3;
    b.bill.rounds--;
  }
  b.fire =
    t +
    [0.92, 1.15, 0.4, 0.36, 0.74, 1.25, 0.36, 0.27, 1.1, 0.42, 0.95, 0.5, 1.2, 0.77, 1.45, 0.48, 1.5, 2.3][k];
  if (has(b, 0)) b.fire = t + (b.fire - t) * 0.72;
  const list = o.targets(b),
    props = q.props.filter((p) => p.life && !p.locked && p.h < 8);
  const rayTarget = front(b, b.face, 9);
  const inCone = list.filter((z) => Math.cos(heading(b, z) - b.face) > 0.54);
  const z = (aimed ? nearest(rayTarget, inCone, 14) : nearest(b, inCone, 20)) || nearest(b, list, 22);
  const p =
    nearest(
      b,
      props.filter((p) => Math.cos(heading(b, p) - b.face) > 0.6),
      13,
    ) || nearest(b, props, 7);
  const a = z || p || rayTarget,
    f = heading(b, a),
    force = has(b, 10) ? 1 + b.momentum * 0.025 : 1;
  const strike = (n, enemy = z) => {
    if (enemy) o.hit(enemy, b, Math.round(n * force));
    else if (p) o.smash(p, b);
  };
  const ray = (to = a, style = k % 4) => o.ray(b, to, style);
  b.shots++;
  (b.histogram ??= Array(18).fill(0))[k]++;
  q.usage[0]++;
  b.disguise = 0;
  if (has(b, 7) && p && !b.stored && (b.tool === 16 || !z) && !(b.unpack > t)) {
    b.stored = { kind: p.kind, life: p.life };
    p.life = 0;
    o.note('Pocketed a building. Fire again to unpack.');
    return;
  }
  if (b.stored) {
    const building = block(o, bounded(q, a.x, a.z), b.stored.kind, b.stored.life, { h: 7 });
    if (has(b, 11) && k === 16)
      for (let i = 0; i < 4; i++) {
        helper(o, b, 2, front(b, i * 1.57, 2.3), z);
        q.helpers.at(-1).skin = b.stored.kind;
      }
    b.stored = null;
    b.unpack = t + 6;
    if (building) o.drop(building, 4, 0, b.id);
    return;
  }
  if ([0, 2, 3, 4, 5, 7, 9, 11, 13, 15, 16].includes(k)) flight(o, b, a, k);
  switch (k) {
    case 0:
      break;
    case 1:
      for (let j = -1; j <= 1; j++) o.vehicle(front(b, f + Math.PI / 2, j * 2.2), f, 23, b.id);
      break;
    case 2:
      if (p && b.vacuum < 4) {
        p.life = 0;
        b.vacuum++;
        ray(p);
        if (z) toward(z, b, 3);
      } else {
        strike(28 + 19 * b.vacuum);
        b.vacuum = 0;
        impulse(a, b, 18);
        ray();
      }
      break;
    case 3:
      if (a !== q.boss) staple(o, b, a, props);
      strike(18);
      ray();
      break;
    case 4:
      if (p) {
        p.life = 0;
        for (const s of [-1, 1])
          block(o, bounded(q, p.x + s * 1.35, p.z), p.kind, 1, { mini: true, vx: s * 6, v: 5 });
      }
      if (z?.rig) split(o, z, b);
      strike(52);
      ray();
      break;
    case 5:
      q.surge = { x: b.x, z: b.z, start: t, hit: [b.id] };
      q.floodUntil = t + 6;
      q.tide = 2.5;
      for (const x of list)
        if (dist(x, b) < 14) {
          impulse(x, b, 14);
          strike(24, x);
        }
      o.burst(b, 1);
      break;
    case 6:
      a.stall = t + 3;
      if (z?.rig) {
        z.rig.active = false;
        z.rig.jetLost = t + 4;
      }
      strike(24);
      ray();
      break;
    case 7: {
      const anchor = nearest(a, props, 6);
      if (anchor && a !== q.boss) {
        const u = front(anchor, t * 3, 2.13);
        toward(a, u, 4.3);
        if (!z) {
          impulse(b, anchor, -8);
          b.v = 7;
        }
      } else if (a !== q.boss) toward(a, b, Math.min(4, dist(b, a)));
      strike(19);
      ray();
      break;
    }
    case 8:
      o.drop(a, 4, 1, b.id);
      break;
    case 9:
      a.debt = (a.debt || 0) + 1;
      a.v = -10;
      strike(27);
      ray();
      if (a.debt >= 3) {
        carve(o, a, 4, 5);
        a.debt = 0;
      }
      break;
    case 10: {
      const other = nearest(
        a,
        q.mobs.filter((x) => x !== a && x.hp > 0),
        15,
      );
      if (z && !z.player && z !== q.boss && other) {
        z.hybrid = other.kind;
        z.heavy = true;
        z.hp += other.hp * 0.3;
        other.hp = 0;
        o.ray(z, other, 3);
      }
      strike(65);
      ray();
      break;
    }
    case 11:
      if (p) {
        p.glowing = true;
        const near = nearest(
          p,
          props.filter((t) => t !== p && !t.glue),
          9,
        );
        if (near) bond(o, near, p);
      }
      a.stall = t + 1.5;
      if (z) strike(26);
      ray();
      break;
    case 12:
      if (z?.player) {
        z.remote = t + 2.5;
        z.pilot = b.id;
      } else if (z && z !== q.boss) {
        z.friend = t + 7;
        z.master = b.id;
      }
      strike(42);
      ray();
      break;
    case 13:
      for (const x of list)
        if (dist(a, x) < 8) {
          x.ring = t + 2.4;
          x.center = { x: a.x, z: a.z };
          strike(19, x);
        }
      o.burst(a, 3);
      break;
    case 14:
      helper(o, b, 0, b, z);
      strike(15);
      break;
    case 15:
      if (a !== q.boss) {
        impulse(a, b, 36);
        a.v = 25;
        a.orbit = t + 2.3;
      }
      strike(42);
      ray();
      break;
    case 16:
      helper(o, b, 2, b);
      if (p) block(o, bounded(q, b.x + 2, b.z), p.kind, 2, { mini: true });
      strike(24);
      break;
    case 17:
      o.catastrophe(o.rand(12), b);
      strike(70);
      o.burst(a, 2);
      break;
  }
  if (q.apology > t && !(q.sorry > t)) {
    o.note('The ' + instruments[k] + ' regrets its recent behavior.');
    q.sorry = t + 1.8;
  }
}
