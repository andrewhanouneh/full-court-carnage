import { PressBreak } from './pressBreak.js'
import { shortName, isBot } from './botKit.js'
import { salvage, collectTax, arrange, impound, shadow } from './disasterOvertime.js';
import { animalAI } from './disasterWildlife.js';
import {
  dist,
  team,
  living,
  nearest,
  toward,
  impulse,
  front,
  body,
  block,
  bounded,
  carve,
  spot,
  clamp,
  heading,
} from './disasterSpace.js';
import { calamities, professions } from './disasterData.js';
import { wear } from './scrap.js';
import { cleanDesign } from './rigLinks.js';

export const counters = ['Armor', 'Climbers', 'Burrowers', 'Roadblocks', 'Fireproof', 'Siege engines'];
export function spawn(o, kind, p, heavy = false) {
  const { q, t } = o;
  if (q.mobs.length >= Math.min(38, 21 + team(q).length * 3)) return;
  const health = (heavy ? 144 : 40) + Math.min(45, q.wave * 3) + q.rate * 4;
  const variant = q.adaptation;
  const z = {
    ...body(p.x, p.z),
    kind,
    id: ++q.serial,
    hp: health,
    max: health,
    heavy,
    armor: variant === 0 ? 38 : 0,
    variant,
    attack: t + 0.9,
    skill: t + 1 + o.rand(30) / 10,
  };
  if (variant === 2) z.underground = t + 2;
  if (variant === 3 && o.rand(3) === 0) z.car = true;
  if (variant === 5 && o.rand(3) === 0) z.siege = true;
  q.mobs.push(z);
  return z;
}
export function catastrophe(o, id, by) {
  const { q, t } = o,
    players = living(q);
  const target = by || players[0] || team(q)[0];
  if (!target) return;
  q.events++;
  q.disaster = id;
  q.eventEnd = t + 8;
  o.news(
    calamities[id] + ' • ' + (by ? shortName(by) + ' requested this.' : 'The forecast got worse.'),
    [3, 9, 14, 18, 22, 27, 31, 35][id % 8],
  );
  switch (id) {
    case 0:
      q.zero = t + 8;
      for (const b of players) b.v = 8;
      break;
    case 1:
      q.mood = t + 9;
      for (const b of players)
        if (b.ride) {
          b.rig.active = !b.rig.active;
          b.rig.boost = t + 2;
        }
      break;
    case 2:
      for (let i = 0; i < 5; i++)
        o.hazard(front(target, i * 1.257, i === 0 ? 0 : 7), 4.5, 1.8 + i * 0.4, 24, 'Sunfall');
      break;
    case 3:
      for (let i = 0; i < 5; i++) o.spawn(o.rand(15), front(target, i * 1.25, 7));
      q.nested = t + 10;
      break;
    case 4:
      q.migration = t + 10;
      for (const a of q.props)
        if (a.life && !a.locked && !a.tier) {
          a.vx = o.rand(15) - 7;
          a.vz = o.rand(15) - 7;
          a.v = 6;
        }
      break;
    case 5:
      q.fold = t + 9;
      for (const a of players) {
        a.v = 12;
        a.vx -= Math.sign(a.x) * 16;
      }
      break;
    case 6:
      q.foam = t + 9;
      q.floodUntil = t + 9;
      break;
    case 7: {
      // Move each rig with its damage, cargo, switch state and orientation intact.
      const drivers = players.filter((b) => b.ride);
      if (drivers.length > 1) {
        const slots = drivers.map((b) => ({ rig: b.rig, x: b.x, z: b.z, h: b.h, vx: b.vx, vz: b.vz }));
        drivers.forEach((b, i) => Object.assign(b, slots[(i + 1) % slots.length]));
      } else {
        target.v = 14;
        target.rush = t + 6;
        target.vz *= -1;
      }
      break;
    }
    case 8:
      q.hand = { x: target.x, z: target.z, at: t + 2 };
      o.hazard(target, 6, 2, 22, 'Hand');
      break;
    case 9:
      q.duel = t + 9;
      for (const b of players) {
        b.orbit = t + 6;
        b.v = 18;
        o.drop(b, 3, 3);
      }
      break;
    case 10:
      q.apology = t + 12;
      break;
    case 11:
      for (const b of players) {
        o.echo(b, true);
        o.vehicle(front(b, b.face, 12), b.face + Math.PI, 14, -1);
      }
      break;
  }
}
function adapt(o) {
  const { q, t } = o;
  let n = 0;
  for (let i = 1; i < 6; i++) if (q.usage[i] > q.usage[n]) n = i;
  if (q.usage[n] > 0.5 && q.adaptation !== n) {
    q.adaptation = n;
    o.news('The horde learned • ' + counters[n]);
    if (n === 3)
      for (const b of living(q)) {
        const p = front(b, b.face, 7);
        block(o, bounded(q, p.x, p.z), 12, 5);
      }
    if (n === 5)
      for (const b of living(q)) {
        const z = o.spawn(0, front(b, b.face, 14), true);
        if (z) z.siege = true;
      }
  }
  q.usage = q.usage.map((x) => x * 0.12);
  q.evolve = t + 16;
}
function trick(o, z, b, kind) {
  const { q, t } = o;
  const near = dist(z, b);
  const props = q.props.filter((a) => a.life && !a.locked);
  const active = q.mobs.filter((u) => u.hp > 0 && dist(u, z) < 8);
  switch (kind) {
    case 0: {
      const p = front(z, heading(z, b), 2.5);
      block(o, bounded(q, p.x, p.z), 12, 4, { foe: true });
      for (const u of active) u.armor = Math.min(42, u.armor + 8);
      break;
    }
    case 1:
      salvage(o, z, b);
      break;
    case 2:
      collectTax(o, z, b);
      break;
    case 3:
      b.exposed = t + 6;
      for (let j = 0; j < 2; j++) o.spawn(5, front(z, j * Math.PI, 2));
      break;
    case 4: {
      const dead = q.corpses.pop();
      if (dead) {
        const a = o.spawn(dead.kind, dead, true);
        if (a) a.hybrid = o.rand(15);
      }
      break;
    }
    case 5: {
      const p = front(b, b.face, 2.1);
      block(o, bounded(q, p.x, p.z), 13, 2, { expires: t + 7, foe: true });
      break;
    }
    case 6:
      for (const u of active) {
        u.rush = t + 4;
        u.focus = b.id;
      }
      o.hazard(b, 3, 2, 12, 'Strike');
      break;
    case 7:
      o.vehicle(z, heading(z, b), 18, -1, true);
      break;
    case 8:
      for (let j = 0; j < Math.min(4, active.length); j++) {
        const p = front(b, j * 1.57, 6);
        Object.assign(active[j], bounded(q, p.x, p.z));
        o.burst(active[j], 3);
      }
      break;
    case 9:
      for (const u of active) {
        u.rush = t + 4;
        u.hp = Math.min(u.max, u.hp + 10);
      }
      break;
    case 10: {
      arrange(o, z);
      break;
    }
    case 11:
      o.hazard(b, 4, 1.3, 14, 'Lightning');
      break;
    case 12:
      impound(o, z, b);
      break;
    case 13:
      z.copy = b.id;
      z.car = b.ride;
      z.facing = b.face;
      z.rush = t + 2;
      if (b.ride && b.rig) z.mirror = true;
      if (b.shots && near < 15) {
        o.ray(z, b, 1);
        o.hurt(b, 7, z);
      }
      break;
    case 14:
      z.borrow = o.rand(14);
      trick(o, z, b, z.borrow);
      break;
  }
}
export function director(o, dt) {
  const { q, t } = o,
    alive = living(q);
  if (!alive.length) return;
  const lead = alive.reduce((a, b) => (b.points > a.points ? b : a));
  for (const b of alive) {
    if (b.h > 2) q.usage[1] += dt * 2;
    if (b.under > t) q.usage[2] += dt * 3;
    if (b.ride) q.usage[3] += dt * 1.8;
    if (Math.hypot(b.vx, b.vz) < 1.3) q.usage[5] += dt * 1.5;
  }
  const average = alive.reduce((n, b) => n + b.hp, 0) / (team(q).length * 100);
  q.intensity = clamp(
    0.18 + q.mobs.length * 0.031 + q.wave * 0.026 + (q.boss.hp > 0 ? 0.23 : 0) + (q.eventEnd > t ? 0.22 : 0),
    0,
    1,
  );
  if (q.forecast && t >= q.forecast.at) {
    const storm = q.forecast.id;
    q.forecast = null;
    o.catastrophe(storm);
  }
  if (t >= o.paceAt) {
    // Escalate when several pilots have made progress in the same 11-second
    // window. One very strong player can't trigger it for a struggling team.
    const size = team(q).length;
    let coordinated = 0;
    for (const b of alive) {
      const mark = b.ko + b.revives + b.builds + b.meter + (b.seat != null && b.fire > t ? 1 : 0);
      const last = o.pace.get(b.id);
      if (last != null && mark > last) coordinated++;
      o.pace.set(b.id, mark);
    }
    o.paceAt = t + 11;
    if (
      size >= 2 &&
      !q.race &&
      average > 0.72 &&
      coordinated >= Math.ceil(size * 0.72) &&
      q.voteAt > t + 7 &&
      !(q.eventEnd > t) &&
      q.type !== 'roulette' &&
      q.type !== 'lab'
    ) {
      q.voteAt = Math.max(t + 6, q.voteAt - 6);
      q.morale = t + 5;
      o.note('Suspicious teamwork • The storm is coming early');
    }
  }
  if (t > q.relief && average < 0.4) {
    q.relief = t + 22;
    for (const b of alive) {
      o.pickup(front(b, b.face, 1.7), 13);
      b.hp = Math.min(100, b.hp + 19);
    }
    o.news('Emergency snacks • The insurance company blinked.');
  }
  if (t > q.evolve && q.outbreak) adapt(o);
  if (t >= q.spawnAt && q.outbreak) {
    q.spawnAt =
      t + Math.max(1.45, 4.8 - q.rate * 0.45 - Math.min(q.wave, 5) * 0.22) + (average < 0.35 ? 2 : 0);
    const group = 1 + Math.floor(alive.length * 0.5) + (q.wave > 2 ? 1 : 0);
    for (let n = 0; n < group; n++) {
      const b = alive[o.rand(alive.length)],
        p = front(b, o.rand(628) / 100, 11 + o.rand(7));
      o.spawn((q.wave + n + o.rand(15)) % 15, bounded(q, p.x, p.z), q.wave > 5 && o.rand(5) === 0);
    }
  }
  if (q.voteAt <= t) {
    const ballots = team(q).filter((b) => !isBot(b) && b.vote >= 0);
    const tally = calamities.map((x, i) => ballots.filter((b) => b.vote === i).length);
    const selected = ballots.length ? tally.indexOf(Math.max(...tally)) : o.rand(12);
    q.votes++;
    q.wave++;
    q.voteAt = t + (q.type === 'roulette' ? 13 : 26);
    for (const b of team(q)) b.vote = -1;
    if (q.type === 'roulette' || average > 0.42 || ballots.length) o.catastrophe(selected);
    else {
      o.pickup(lead, 9);
      o.note('Storm postponed. Interns on the way.');
    }
  }
  if (q.hand && t >= q.hand.at) {
    for (const p of q.props)
      if (p.life && !p.locked && dist(p, q.hand) < 10) {
        p.x = -p.x;
        p.z = -p.z;
        p.v = 8;
      }
    q.hand = null;
  }
  if (q.nested > t && q.nextInner < t) {
    q.nextInner = t + 4;
    o.catastrophe([0, 4, 6, 10][o.rand(4)]);
  }
  if (q.duel > t && q.nextOrbit < t) {
    q.nextOrbit = t + 2.2;
    o.drop(lead, 3, 3);
  }
}
export function horde(o, dt) {
  const { q, t } = o,
    alive = living(q);
  if (!alive.length) return;
  const visible = alive.filter((b) => !(b.disguise > t) || b.exposed > t || b.vx * b.vx + b.vz * b.vz > 3);
  const exposed = alive.find((b) => b.exposed > t);
  // One team decision every 200 ms, with the same wake-up and disguise rules
  // as a solo pursuer. Pets and charmed enemies keep their own behavior.
  if (q.undead || q.outbreak) {
    if(o.pressRound!==q.round||!o.press){
      o.press=new PressBreak(q.seed+q.round)
      o.pressRound=q.round
      o.nextPress=t
    }
    if(o.nextPress<=t){
      o.nextPress=t+.2
      o.matchups=o.press.update(t,q.mobs.filter(z=>!(z.friend>t)&&z.species==null&&!z.wind),
        visible,q.adaptation,q.size)
    }
  }else o.matchups=null
  for (const z of q.mobs.slice()) {
    if (z.hp <= 0) continue;
    const friend = z.friend > t;
    const play=!friend&&!z.wind&&!(z.stall>t)&&o.matchups?.get(z.id)
    const mark=play&&visible.find(u=>u.id===play.mark)
    if(mark){
      z.mark=mark.id;z.defense=play.role
      z.signal=play.warn
    }else if(z.mark!=null){delete z.signal;delete z.mark;delete z.defense}
    const b = friend
      ? nearest(
          z,
          q.mobs.filter((a) => a.hp > 0 && !(a.friend > t)),
        ) || (q.boss.hp > 0 ? q.boss : null)
      : exposed || visible.find((u) => u.id === z.focus) || mark || nearest(z, visible) || nearest(z, alive);
    if (!b) continue;
    const d = dist(z, b);
    if (z.species != null && !friend) animalAI(o, z, b, dt);
    else if (!friend && z.skill <= t && !(z.stall > t)) {
      z.skill = t + 4.5 + o.rand(35) * 0.1;
      trick(o, z, b, z.kind);
      if (z.hybrid != null) trick(o, z, b, z.hybrid);
      if (z.siege) {
        o.drop(b, 4, 1);
        const p = nearest(
          z,
          q.props.filter((a) => a.site != null && a.life),
        );
        if (p) o.smash(p, b);
      }
    }
    const towing = !friend && shadow(o, z, b, dt);
    const hidden = !friend && b.disguise > t && !(b.exposed > t) && Math.hypot(b.vx, b.vz) < 1.2 && d > 1.5;
    if (z.variant === 1 && b.h > 1.4) z.h = Math.min(8, b.h);
    if (z.variant === 2 && z.underground > t) {
      toward(z, b, dt * 8);
      if (d < 2) {
        z.underground = 0;
        carve(o, b, 2.3, 2);
        z.v = 10;
      }
    }
    if (z.stall > t && z.pin) {
      z.x = z.pin.x;
      z.z = z.pin.z;
    } else if (z.ring > t) {
      Object.assign(z, front(z.center, t * 3 + z.id, 3));
    } else if (!(z.stall > t) && !hidden && !towing) {
      const speed =
        (z.wind ? 0 : z.car ? 7.1 : z.heavy ? 2.5 : 3.3) + Math.min(2, q.wave * 0.09) + (z.rush > t ? 2 : 0);
      if (z.copy != null && q.crew[z.copy]) {
        const src = q.crew[z.copy];
        z.x += src.vx * dt * 0.37;
        z.z += src.vz * dt * 0.37;
      }
      const run=mark===b && d>2.8 && hidden===false
      toward(z, run?play:b, dt * speed * (run?play.pace:1));
    }
    o.physics(z, dt);
    if (d < (z.species != null ? 2.84 : 1.8) && z.attack <= t && !(z.stall > t || z.underground > t)) {
      z.attack = t + 1.18;
      if (friend) o.hit(b, q.crew[z.master], 24);
      else if (Math.abs(b.h - z.h) < 2.6 || z.variant === 1) o.hurt(b, z.heavy ? 15 : 9, z);
    }
    if (!friend && z.attack <= t) {
      const site = nearest(
        z,
        q.props.filter((a) => a.life && a.site != null),
        2.9,
      );
      if (site) {
        o.smash(site, b);
        z.attack = t + 1;
      }
    }
  }
  q.mobs = q.mobs.filter((z) => z.hp > 0);
  q.corpses = q.corpses.filter((c) => c.until > t);
}
