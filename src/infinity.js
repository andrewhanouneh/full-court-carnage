import { crackPlate, sweepSeat } from './bossRopes.js';
import { shortName } from './botKit.js';
import { openLaunch, beginToss, fly } from './friendship.js';
import { mount, absorb, valid, drive, blueprint, weld } from './scrap.js';
import { specials } from './infinitySpecials.js';
import { Orbit } from './orbit.js';
import { InfinityView } from './infinityView.js';
import {
  events,
  city,
  cityKey,
  layout,
  maps,
  sports,
  powers,
  ghosts,
  guns,
  giants,
  lots,
} from './infinityData.js';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pos = (x, z) => ({ x, z });
const clamp = (n, r) => Math.max(-r, Math.min(r, n));
const near = (a, arr) => arr.reduce((p, b) => (!p || distance(a, b) < distance(a, p) ? b : p), null);
function shove(a, b, force) {
  const d = distance(a, b) || 1;
  b.vx += ((b.x - a.x) * force) / d;
  b.vz += ((b.z - a.z) * force) / d;
}
function pull(a, b, s) {
  const d = distance(a, b) || 1;
  a.x += (b.x - a.x) * Math.min(1, s / d);
  a.z += (b.z - a.z) * Math.min(1, s / d);
}
const kinetic = (x, z) => ({ x, z, vx: 0, vz: 0, h: 0, v: 0 });
function local() {
  try {
    return JSON.parse(localStorage.getItem(cityKey));
  } catch {
    return null;
  }
}
export function resetShow(m) {
  const mode = m.apoc.mode,
    job = events[mode - 213][3];
  const q = (m.s.planet = {
    crew: {},
    city: city(m.host ? local() : null),
    job,
    round: 0,
    won: 0,
    serial: 0,
    seq: 0,
    wave: 1,
    feed: [],
    seed: Math.floor(Math.random() * 2147483646) + 1,
  });
  for (const [id] of m.list)
    q.crew[id] = {
      id,
      tool: m.apoc.c.arm % 16 || 0,
      points: 0,
      ko: 0,
      power: [],
      soul: 0,
      revives: 0,
      fire: 0,
      use: 0,
      lot: id % 10,
      role: id % 10,
    };
}
export class Show extends Orbit {
  constructor(m) {
    super(m, InfinityView);
    this.history = {};
    this.tapes = [];
    if (m.host) this.start();
  }
  tick(dt) {
    const q = this.q,
      b = q?.crew?.[this.m.id];
    if (!this.m.host && q?.j === 10 && b?.rig && !b.signed && !q.cleared && !(this.nextKit > this.g.t)) {
      this.nextKit = this.g.t + 0.45;
      this.g.net.send({ t: 'bonus', op: 'planet', kit: blueprint(), round: q.round });
    }
    if (b?.signed && b.rig && q.j === 10) {
      const { kit, pose, frame, links } = b.rig;
      const recovered = JSON.stringify(pose ? { kit, pose, frame, links } : kit);
      if (this.recovered !== recovered) {
        this.recovered = recovered;
        try {
          localStorage.setItem('why-wreck', recovered);
        } catch {}
      }
    }
    super.tick(dt);
  }
  receive(id, msg) {
    if (msg.kit) {
      const q = this.q,
        b = q.crew[id];
      if (this.m.host && b?.rig && !b.signed && msg.round === q.round && !q.cleared && valid(msg.kit)) {
        mount(b, msg.kit);
        b.signed = true;
      }
      return;
    }
    super.receive(id, msg);
  }
  save() {
    if (!this.live || !this.ready || !this.q?.ticked) return;
    try {
      localStorage.setItem(cityKey + (this.m.host ? '' : '-guest'), JSON.stringify(this.q.city));
    } catch {
      this.storageError = true;
    }
  }
  rand(n) {
    this.q.seed = (this.q.seed * 16807) % 2147483647;
    return this.q.seed % n;
  }
  news(text, radio) {
    const q = this.q;
    q.feed.unshift(text);
    q.feed.length = Math.min(q.feed.length, 6);
    this.note(text);
    if (radio !== undefined) this.call(radio);
  }
  start() {
    const { q, t } = this,
      inf = q.job < 0;
    q.round++;
    q.rock = null;
    q.skulls = 0;
    q.bounty = 0;
    q.siege = q.panic = q.raid = 0;
    const j = inf ? this.rand(22) : q.job;
    const c = this.m.apoc.c;
    let map = (c.stage || 0) - 1,
      boss = (c.titan || 0) - 1;
    if (map < 0)
      map = inf
        ? this.rand(15)
        : [7, 5, 4, 1, 14, 8, 6, 13, 12, 3, 10, 9, 11, 1, 0, 9, 0, 2, 8, 11, 7, 13, 12][j];
    if (inf && map === q.map) map = (map + 1) % 15;
    if (boss < 0) boss = inf ? this.rand(10) : (j + q.round - 1) % 10;
    const size = layout(map);
    const bonus = inf && j !== 5 ? this.rand(4) : 0;
    const seats = Object.keys(q.crew).length;
    // Giant pilots carry rapid-fire weapons. Each extra seat can fire
    // through three openings, unlike a normal one-hit contract.
    const armor = j === 5 ? 720 + (seats - 1) * (inf ? 480 : 875) : 360 + 140 * seats;
    Object.assign(q, {
      map,
      j,
      size,
      bonus,
      law: this.rand(6),
      strain: this.rand(6),
      disaster: this.rand(6),
      limit: this.rand(6),
      start: t,
      deadline: t + (inf ? 60 : 180),
      next: t + 2,
      swap: t + 15,
      boom: t + 8,
      warning: null,
      done: 0,
      goal: j === 5 ? 1 : j === 22 ? 5 : j === 11 ? 3 : 4,
      carry: -1,
      stage: 0,
      cleared: false,
      mobs: [],
      fx: [],
      props: [],
      echo: [],
      pet: { ...pos(0, 0), level: 0 },
      npc: kinetic(0, 1),
      rim: null,
      toss: null,
      ropes: null,
      nation: { tech: 0, tax: 0, policy: 0, at: t + 10, strike: 0 },
      wave: 1,
      boss: {
        ...kinetic(0, -size.z * 0.57),
        id: boss,
        hp: armor,
        max: armor,
        next: t + (j === 5 ? 2.7 : 5),
        phase: 0,
      },
      pad: pos(0, 0),
      last: 0,
    });
    q.scrap = [];
    q.finishId = null;
    q.race = q.job === 10 && !this.m.z;
    q.gates = [];
    this.history = {};
    this.tapes = [];
    this.sample = 0;
    this.frameAt = 0;
    for (const b of Object.values(q.crew)) {
      Object.assign(b, kinetic(((b.id % 4) - 1.5) * 1.65, 3 + Math.floor(b.id / 4) * 2), {
        hp: 100,
        ghost: false,
        shield: t + 3,
        coins: 35,
        load: 0,
        chain: 0,
        safe: 0,
        ride: false,
        stun: 0,
      });
      if (j === 5) {
        const theta = ((b.id + 0.5) * Math.PI) / 4;
        b.x = Math.sin(theta) * Math.min(8, size.x * 0.5);
        b.z = 2 + Math.cos(theta) * Math.min(6.5, size.z * 0.43);
      }
      b.gates = 0;
      b.rig = null;
      b.signed = b.id === this.m.id;
      if (j === 10) mount(b, b.signed ? blueprint() : [2, 2, 2, 9, 1, 0, 1, 9]);
    }
    const { x, z } = size;
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 6 + (i >= 12 ? 0.24 : 0),
        r = i >= 12 ? 0.85 : 0.5;
      const circ = [0, 3, 4, 8].includes(map),
        radius = Math.min(x, z);
      q.props.push({
        ...kinetic(Math.cos(angle) * (circ ? radius : x) * r, Math.sin(angle) * (circ ? radius : z) * r),
        id: i,
        kind: i % 6,
        life: 3,
      });
    }
    if (j === 10)
      q.gates = Array.from({ length: q.goal }, (_, i) => {
        const { x, z } = q.props[(i * 5 + q.round * 2) % 12];
        return { x, z };
      });
    if (j === 10)
      for (const p of q.props.slice(0, 10))
        q.scrap.push({ x: p.x * 0.75, z: p.z * 0.75, id: ++q.serial, k: p.id + 1, at: t });
    if (j === 22) q.city.lots.forEach((l, i) => Object.assign(q.props[i], { life: l ? 3 + l : 0, kind: i }));
    this.place();
    this.news(maps[map] + ' • ' + sports[j], q.round === 1 ? 0 : 2);
  }
  place() {
    const q = this.q,
      i = (q.done * 5 + q.round * 2) % 12,
      p = q.props[i];
    q.pad =
      q.j === 5 ? q.boss : q.j === 22 ? pos(q.props[q.done % 10].x, q.props[q.done % 10].z) : pos(p.x, p.z);
    if (q.j === 10) q.pad = q.gates[q.done] || q.pad;
    if (q.j === 1) q.pad = pos((q.done % 2 ? 1 : -1) * 3, 0);
    if (q.j === 12) openLaunch(q, this.t);
  }
  hurt(b, d) {
    const { q, t } = this;
    if (b.ghost || this.g.god || b.shield > t) return;
    if (b.rig) d = absorb(this, b, d);
    b.hp = Math.max(0, b.hp - d * (b.power.includes(6) ? 0.5 : 1));
    b.shield = t + 0.75;
    if (!b.hp) {
      b.ghost = true;
      b.soul = 0;
      b.role = (b.role + b.revives) % 10;
      b.back = t + 16;
      this.news(shortName(b) + ' is now a ' + ghosts[b.role] + '. Even death has a shift.');
    }
  }
  hit(x, b, d) {
    const { q, t } = this;
    if (!x || x.hp <= 0) return;
    if (x === q.boss && q.j === 5) {
      d = crackPlate(q, t, d);
      if (!d) return;
      b.points += Math.round(d);
    }
    x.hp = Math.max(0, x.hp - d);
    x.flash = t + 0.14;
    if (x.hp) return;
    b.coins += 6;
    b.points += 20;
    b.ko++;
    q.skulls++;
    if (x === q.boss) {
      q.city.titles |= 1 << x.id;
      this.news(giants[x.id] + ' has left the planet.', 6);
      if (q.j === 5) this.score(b);
    } else if (q.strain === 2 && !x.split && q.mobs.length < 16) this.spawn(x, true);
  }
  spawn(p, split = false) {
    const q = this.q;
    if (q.mobs.length >= 20) return;
    const a = this.rand(628) * 0.01;
    q.mobs.push({
      ...kinetic(p?.x ?? Math.sin(a) * q.size.x * 0.86, p?.z ?? Math.cos(a) * q.size.z * 0.86),
      id: ++q.serial,
      split,
      hp: split ? 18 : 40 + q.nation.tech * 4 + (q.strain === 1 ? 40 : 0),
      attack: 0,
      job: this.rand(5),
    });
  }
  ray(a, b, k) {
    const q = this.q;
    q.fx.push({ x: a.x, z: a.z, u: b.x, w: b.z, k, end: this.t + 0.24 });
    if (q.fx.length > 20) q.fx.shift();
  }
  smash(p, b) {
    if (!p?.life) return;
    if (--p.life === 0) {
      b.coins += 10;
      b.points += 8;
      this.q.bounty++;
      if (this.q.j === 22 && p.id < 10) this.q.city.lots[p.id] = 0;
      if (this.q.j === 7) b.coins += 16;
      if (this.q.j === 13) b.load++;
      if (this.q.j === 10) b.ride = true;
      this.ray(p, b, 4);
    }
  }
  fire(b) {
    const { q, t } = this;
    if (b.fire > t) return;
    const k = b.tool,
      army = [...q.mobs, q.boss].filter((x) => x.hp > 0 && !(q.ropes && x === q.boss));
    if (q.ropes && !army.length) return;
    const p = near(
        b,
        q.props.filter((p) => p.life),
      ),
      x = near(b, army);
    b.fire = t + (q.j === 5 ? 0.19 : 0.31);
    if (q.limit === 1 && b.chain >= 8 && !b.h) {
      this.note('Jump to reload');
      return;
    }
    if (q.j === 7) {
      if (b.coins < 1) return this.note('Broke. L to collect rent.');
      b.coins--;
    }
    b.chain++;
    if (q.limit === 0) b.tool = (k + 1) % 16;
    if (q.job >= 0 && q.job < 15 && !this.m.z) {
      const rival = near(
        b,
        Object.values(q.crew).filter((a) => a.id !== b.id && !a.ghost && !(a.hide > t)),
      );
      if (rival && distance(b, rival) < 8 && rival.shield <= t) {
        this.ray(b, rival, k);
        shove(b, rival, 14);
        this.hurt(rival, 20);
        if (rival.ghost) {
          b.points += 45;
          b.coins += 10;
        }
      }
    }
    if (p && distance(b, p) < 4) {
      this.smash(p, b);
      this.ray(b, p, k);
    }
    if (q.j === 6 && Math.abs(t - Math.round(t)) < 0.21) b.coins += 2;
    if (!x) return;
    b.aim = Math.atan2(x.x - b.x, x.z - b.z);
    this.ray(b, x, k);
    let damage = q.j === 5 ? 44 : 24;
    if (b.power.includes(2)) damage += 20;
    switch (k) {
      case 0:
        x.disarmed = t + 2;
        break;
      case 1:
        for (const a of army) if (a !== x) pull(a, x, 3);
        break;
      case 2:
        if (p) {
          pull(p, x, 7);
          damage += 32;
        }
        break;
      case 3:
        this.echo(b);
        break;
      case 4:
        x.small = t + 4;
        break;
      case 5:
        pull(x, p || b, 4);
        break;
      case 6:
        damage += distance(b, x) * 1.8;
        break;
      case 7:
        b.coins += 4;
        break;
      case 8:
        b.v = 10;
        for (const a of army) if (distance(a, b) < 5) a.v = 12;
        break;
      case 9:
        x.v = 16;
        break;
      case 10:
        x.sleep = t + 1.4;
        break;
      case 11:
        b.hp = Math.min(100, b.hp + 7);
        if (p) p.life = Math.min(4, p.life + 1);
        break;
      case 12:
        for (const a of army) if (distance(a, b) < 8) this.hit(a, b, 28);
        break;
      case 13:
        x.snare = t + 2;
        break;
      case 14:
        q.pet.level = Math.max(1, q.pet.level);
        q.pet.type = q.boss.id;
        break;
      case 15:
        x.friend = t + 1.4;
        break;
    }
    this.hit(x, b, damage);
    if (b.power.includes(1) || b.power.includes(5))
      for (const a of army) if (a !== x && distance(x, a) < 6) this.hit(a, b, 16);
    if (b.power.includes(8) && b.chain % 4 === 1) this.echo(b);
  }
  echo(b) {
    const q = this.q;
    if (this.tapes.length >= 12) return;
    const frames = this.history[b.id] || [];
    this.tapes.push({
      id: b.id,
      start: this.t,
      frames: frames.length ? frames.slice() : [pos(b.x, b.z)],
      until: this.t + Math.max(3, frames.length * 0.2),
      next: 0,
    });
  }
  haunt(b) {
    const { q, t } = this;
    if (b.use > t) return;
    b.use = t + 0.95;
    const mob = near(b, q.mobs) || q.boss,
      p = near(
        b,
        q.props.filter((x) => x.life),
      ),
      ally =
        near(
          b,
          Object.values(q.crew).filter((x) => !x.ghost),
        ) || b;
    this.ray(b, mob, b.role);
    switch (b.role) {
      case 0:
        if (p) {
          p.x = b.x;
          p.z = b.z;
          shove(b, mob, 24);
        }
        break;
      case 1:
        q.mobs.forEach((a) => (a.snare = t + 1));
        break;
      case 2:
        mob.v = 16;
        break;
      case 3:
        q.mobs.forEach((a) => this.hit(a, b, 12));
        break;
      case 4:
        mob.small = t + 4;
        break;
      case 5:
        mob.friend = t + 4;
        break;
      case 6:
        b.coins += 15;
        break;
      case 7:
        ally.shield = t + 4;
        break;
      case 8:
        shove(b, mob, 39);
        break;
      case 9:
        pull(b, mob, 6);
        this.hit(mob, b, 35);
        break;
    }
    if (++b.soul >= 4) this.revive(b);
  }
  revive(b) {
    b.hp = 85;
    b.ghost = false;
    b.revives++;
    b.shield = this.t + 3;
    this.news('Resurrection approved. Please retain receipt.');
  }
  fuse(b, k) {
    if (!b.power.includes(k)) {
      b.power.push(k);
      if (b.power.length > 4) b.power.shift();
    }
    this.note(powers[k] + ' • ' + b.power.length + '/4');
  }
  score(b) {
    const { q, t } = this;
    if (q.cleared) return;
    q.done++;
    q.wave++;
    b.points += 100;
    b.coins += 18;
    q.city.coins += 5;
    b.load = 0;
    q.carry = -1;
    this.fuse(b, (q.done + q.map) % 10);
    if (q.j === 8 || q.j === 21) this.echo(b);
    if (
      q.done >= q.goal ||
      (q.bonus === 1 && q.skulls >= 5) ||
      (q.bonus === 2 && q.boss.hp <= 0) ||
      (q.bonus === 3 && q.bounty >= 6)
    ) {
      q.cleared = true;
      q.won++;
      q.city.wins++;
      q.city.best = Math.max(q.city.best, q.won);
      this.news('Contract complete • ' + sports[q.j], 6);
      this.save();
    } else {
      this.place();
      this.news(shortName(b) + ' • ' + q.done + '/' + q.goal + ' • ' + sports[q.j]);
    }
  }
  use(b) {
    const { q, t } = this,
      j = q.j;
    if (b.use > t || q.cleared) return;
    b.use = t + 0.32;
    if (j === 5) return this.fire(b);
    if (b.load && [0, 15, 16].includes(j)) {
      if (Math.hypot(b.x, b.z) > 3) return this.note('Return to the center court.');
      if (j === 16) this.fuse(b, 3);
      if (j === 15) b.hp = 100;
      return this.score(b);
    }
    if (distance(b, q.race ? q.gates[b.gates] : q.pad) > 3) {
      if (b.rig) return weld(this, b);
      if (q.map === 12 && b.coins >= 3) {
        const p = q.props[23];
        Object.assign(p, pos(b.x, b.z), { life: 4 });
        b.coins -= 3;
        return;
      }
      if (q.map === 6 && Math.abs(b.x) > 12) {
        b.x = -b.x * 0.8;
        return;
      }
      if (j === 7) {
        b.coins += 6;
        return;
      }
      return this.note('Find the gold ring. Get within 3 m.');
    }
    switch (j) {
      case 0:
      case 15:
      case 16:
        b.cook = t + 10;
        b.load = 1;
        return this.note('Bring it to the center. L to deliver.');
      case 1:
        b.v = 13;
        for (const p of q.props.slice(q.done * 5, q.done * 5 + 5))
          this.smash(Object.assign(p, { life: 1 }), b);
        break;
      case 2:
        if (!b.h) return this.note('Jump, then claim midair.');
        break;
      case 3:
        if (Math.hypot(b.vx, b.vz) > 2) return this.note('Stand still to blend in.');
        b.hide = t + 6;
        break;
      case 4:
        for (const a of q.mobs) pull(a, pos(0, 0), 6);
        break;
      case 6:
        if (Math.abs(t - Math.round(t)) < 0.23) {
          b.points += 100;
          this.call(1);
        }
        break;
      case 7:
        b.coins += 25;
        break;
      case 9:
        this.swap();
        break;
      case 10:
        if (q.race) {
          b.gates++;
          if (b.gates <= q.done) {
            b.coins += 18;
            b.points += 100;
            return;
          }
          if (b.gates === q.goal) q.finishId = b.id;
        }
        b.ride = true;
        break;
      case 11:
        if (distance(b, q.npc) > 5) return this.note('Wait for your idiot.');
        break;
      case 12:
        return beginToss(this, b);
      case 13:
        q.props[q.done].life = 5;
        b.coins += 10;
        break;
      case 14:
        b.scale = 1 + this.rand(4) * 0.3;
        break;
      case 17:
        q.size.z = Math.max(12, q.size.z - 3);
        break;
      case 18:
        q.boss.hp = Math.max(0, q.boss.hp - 100);
        break;
      case 19:
        q.pet.level++;
        q.pet.type = b.tool % 10;
        break;
      case 20:
        q.nation.tech = Math.max(0, q.nation.tech - 1);
        for (let i = 0; i < 3; i++) this.spawn();
        break;
      case 22: {
        const i = b.lot;
        if (i === 4) q.pet.level = 1;
        q.city.lots[i] = Math.min(5, q.city.lots[i] + 1);
        q.props[i].life = 3 + q.city.lots[i];
        q.city.coins += i === 2 ? 20 : 0;
        this.note(lots[i] + ' built');
        break;
      }
    }
    this.score(b);
  }
  swap() {
    const ids = Object.values(this.q.crew),
      old = ids.map((b) => ({ ...pos(b.x, b.z), tool: b.tool, hp: b.hp, power: b.power }));
    ids.forEach((b, i) => {
      const a = old[(i + 1) % ids.length];
      Object.assign(b, pos(a.x, a.z), { tool: a.tool, power: a.power });
      if (ids.length === 1) b.x *= -1;
    });
    this.q.swap = this.t + 15;
  }

  physics(b, dt) {
    const { q, t } = this;
    const air = b.h > 0;
    b.v -= dt * (q.law === 0 ? 11 : q.law === 4 ? 38 : 24);
    b.h = Math.max(0, b.h + b.v * dt);
    if (!b.h) {
      b.v = 0;
      if (air && q.limit === 3 && b.power) for (const a of q.mobs) if (distance(a, b) < 5) this.hit(a, b, 40);
      if (q.map === 4 || b.power?.includes(0)) {
        b.v = 8;
        b.chain = 0;
      }
    }
    if (q.map === 3) {
      const a = b.x;
      b.x += b.z * dt * 0.48;
      b.z -= a * dt * 0.48;
    }
    if (q.map === 14) b.vx += Math.sign(b.x) * dt * 17;
    if (q.map === 10) b.vz -= dt * 22;
    if (q.map === 2) b.vx -= Math.sin(t * 0.9) * dt * 25;
    if (q.map === 8) shove(pos(0, 0), b, -dt * 18);
    if (q.law === 2) b.vx += dt * 17;
    if (q.law === 5) b.vz -= dt * 15;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.vx *= Math.exp(-dt * 4);
    b.vz *= Math.exp(-dt * 4);
    if (q.ropes && b.power && !b.ghost) {
      const dx = b.x - q.ropes.x,
        dz = b.z - q.ropes.z,
        d = Math.hypot(dx, dz);
      if (d < 4.4) {
        // A rising shield nudges pilots into view before the first cue.
        // Resolve a player exactly on its axis in a stable seat direction.
        const angle = d > 0.01 ? Math.atan2(dx, dz) : (b.id * Math.PI) / 4;
        const shift = (4.4 - d) * Math.min(1, dt * 10);
        b.x += Math.sin(angle) * shift;
        b.z += Math.cos(angle) * shift;
      }
    }
    const round = [0, 3, 4, 8].includes(q.map);
    if (round && Math.hypot(b.x, b.z) > Math.min(q.size.x, q.size.z)) {
      const s = Math.min(q.size.x, q.size.z) / Math.hypot(b.x, b.z);
      b.x *= s;
      b.z *= s;
    }
    b.x = clamp(b.x, q.size.x);
    b.z = clamp(b.z, q.size.z);
  }
  pilot(b, a, dt) {
    const { q, t } = this,
      k = a.buttons || 0;
    if (k & 2) {
      if (b.ghost) b.role = (b.role + 1) % 10;
      else b.tool = (b.tool + 1) % 16;
    }
    if (k & 4 && !b.rig) {
      if (q.j === 22) b.lot = (b.lot + 1) % 10;
      else if (b.coins >= 10) {
        b.coins -= 10;
        this.fuse(b, (b.power.length ? b.power.at(-1) + 1 : b.tool) % 10);
      } else this.note('Fusion costs $10');
    }
    if (k & 8 && !b.h) {
      b.v = 11;
      b.chain = 0;
    }
    if (k & 32 && q.limit !== 1) b.chain = 0;
    if (b.ghost) {
      if (t >= b.back) this.revive(b);
      else if (k & 1 || a.fire) this.haunt(b);
    } else if (!(b.stun > t)) {
      if (k & 17) this.use(b);
      if (a.fire) this.fire(b);
    }
    const slow = q.limit === 2 ? 0.78 : 1,
      dir = q.limit === 4 && Math.floor(t / 7) % 2 ? -1 : 1;
    const speed = (q.law === 3 ? 16 : 10) * slow * (b.ghost || b.ride || b.power.includes(3) ? 1.6 : 1) * dir;
    const ease = Math.min(1, dt * (q.law === 1 ? 4 : 16));
    if (!b.rig || b.ghost) {
      b.vx += (speed * (a.x || 0) - b.vx) * ease;
      b.vz += (-speed * (a.y || 0) - b.vz) * ease;
    }
    if (b.power.includes(3) && a.y && b.h > 0) b.v = Math.max(b.v, -2);
    if (b.power.includes(7)) for (const x of q.mobs) if (distance(b, x) < 7) pull(x, b, dt * 3);
    if (b.power.includes(4)) for (const p of q.props) if (p.life && distance(p, b) < 5) pull(p, b, dt * 2);
    if (q.limit === 5 && t % 6 < 0.45) b.vx += Math.cos(t * 30) * 3;
    if (b.rig && !b.ghost) drive(this, b, a, k, dt, speed);
    else this.physics(b, dt);
    if (
      b.rig &&
      !b.ghost &&
      !q.cleared &&
      Math.hypot(b.vx, b.vz) > 4 &&
      distance(b, q.race ? q.gates[b.gates] : q.pad) < 2.45
    )
      this.use(b);
    if (!b.h && !b.ghost && !b.power.includes(9)) {
      const hole =
        (q.map === 7 && Math.abs(b.x) < 1.6 && Math.abs(b.z) > 2) ||
        (q.map === 11 && t % 9 > 7) ||
        (q.map === 13 && Math.abs(b.x) > 20);
      if (hole) this.hurt(b, 11);
      if (
        q.j === 2 &&
        distance(b, q.pad) > 4 &&
        !Object.values(q.crew).some((c) => c !== b && distance(b, c) < 3)
      )
        this.hurt(b, 4);
    }
    if (q.j === 22 && q.city.lots[0] && Math.hypot(b.x, b.z) < 4 && !b.ghost)
      b.hp = Math.min(100, b.hp + dt * 5);
  }
  attack(target) {
    const { q, t } = this,
      x = q.boss;
    x.next = t + 5 - x.phase;
    const j = x.id;
    const damage = 12 + x.phase * 4;
    this.ray(x, target, j);
    switch (j) {
      case 0:
        target.coins = Math.max(0, target.coins - 8);
        target.stun = t + 1;
        break;
      case 1:
        this.spawn(target);
        target.tool = q.city.lastGun;
        break;
      case 2:
        for (const p of q.props.filter((p) => p.life).slice(0, 2)) pull(p, target, 10);
        target.v = 12;
        break;
      case 3:
        if (q.mobs.length) {
          x.hp = Math.min(x.max, x.hp + 45);
          q.mobs.shift();
        }
        break;
      case 4:
        q.law = (q.law + 1) % 6;
        break;
      case 5:
        target.chain = 8;
        target.stun = t + 1;
        break;
      case 6:
        target.tool = (target.tool + 9) % 16;
        break;
      case 7:
        for (const b of Object.values(q.crew)) pull(b, x, 7);
        break;
      case 8:
        target.v = 0;
        target.h = 0;
        target.ride = false;
        target.stun = t + 1;
        break;
      case 9:
        q.limit = (q.limit + 1) % 6;
        this.swap();
        break;
    }
    if (distance(x, target) < 9) this.hurt(target, damage);
    this.note(
      giants[j] +
        ' • ' +
        [
          'Permit denied',
          'Old habits',
          'Balloon payment',
          'Organ donation',
          'Law repealed',
          'Buffering',
          'Item recalled',
          'Swallowed',
          'Grounded',
          'Hotfix',
        ][j],
    );
  }
  disaster(team) {
    const { q, t } = this;
    if (!q.warning && t >= q.boom) {
      const a = team[this.rand(team.length)];
      q.warning = { ...pos(a.x, a.z), end: t + 2 };
    }
    if (!q.warning || t < q.warning.end) return;
    const at = q.warning;
    for (const b of team) {
      if (distance(at, b) < 6 && !b.h) this.hurt(b, 22);
      if (q.disaster === 1) b.v = 10;
      if (q.disaster === 2) b.chain = 8;
      if (q.disaster === 3) shove(at, b, 27);
    }
    if (q.disaster === 4 || q.disaster === 0)
      for (const p of q.props) if (distance(p, at) < 7) this.smash(p, team[0]);
    if (q.disaster === 5) for (let i = 0; i < 4; i++) this.spawn(at);
    q.boom = t + 10;
    q.warning = null;
  }
  advance(dt) {
    const { q, t, m } = this;
    q.ticked = true;
    const alive = new Set(m.list.map(([id]) => id));
    for (const b of Object.values(q.crew)) {
      if (!alive.has(b.id)) {
        delete q.crew[b.id];
        continue;
      }
      const a = this.inputs[b.id];
      const { x, z, h } = b;
      if (q.toss?.passenger !== b.id) this.pilot(b, a?.until >= t ? a : {}, dt);
      if (q.ropes) sweepSeat(this, b, x, z, h, dt);
      if (a) a.buttons = 0;
    }
    const crew = Object.values(q.crew),
      team = crew.filter((b) => !b.ghost && !(b.hide > t));
    specials(this, dt, team);
    if (t >= this.sample) {
      this.sample = t + 0.2;
      for (const b of crew) {
        const f = (this.history[b.id] ??= []);
        f.push(pos(b.x, b.z));
        if (f.length > 60) f.shift();
      }
    }
    if (q.j === 9 && t >= q.swap) this.swap();
    if (q.j === 11 && team.length) {
      pull(q.npc, near(q.npc, team), dt * 6);
      q.npc.x += Math.sin(t * 3) * dt * 2;
    }
    if (q.toss?.passenger !== -1) this.physics(q.npc, dt);
    if (q.map === 1 || q.map === 3 || q.map === 12) {
      for (const p of q.props)
        if (p.life) {
          const a = t * (q.map === 3 ? 0.8 : 0.24) + p.id;
          if (q.map === 1) {
            if (Math.sin(t * 0.8 + p.id) > 0.96) p.z = clamp(p.z + dt * 6 * Math.cos(p.id), q.size.z);
          } else {
            p.x += Math.sin(a) * dt * 2;
            p.z += Math.cos(a) * dt * 2;
          }
          for (const b of crew) if (!b.h && distance(p, b) < 1.3) shove(p, b, dt * 70);
        }
    }
    if (q.job < 0 && t > q.start + 42 && !q.last) {
      q.last = 1;
      this.news('Final eighteen seconds. The insurance has expired.', 8);
    }
    if (t >= q.next) {
      q.next = t + (m.z ? 2.3 : 4);
      if (q.nation.strike < t)
        for (let i = 0; i < Math.min(7, 1 + Math.floor(crew.length / 2) + (m.z ? q.nation.tech : 0)); i++)
          this.spawn();
    }
    const n = q.nation;
    if (m.z && t >= n.at) {
      n.at = t + 10;
      n.policy = (n.policy + 1) % 5;
      n.tech = Math.min(5, n.tech + 1);
      n.tax += q.mobs.length;
      if (n.policy === 1) {
        for (const p of q.props.slice(-4)) p.life = 6;
      }
      if (n.policy === 2) q.strain = (q.strain + 1) % 6;
      if (n.policy === 3) n.strike = t + 5;
      if (n.policy === 4) for (const a of q.mobs) a.hp += 20;
      this.news(
        [
          'Zombies elected a parking meter.',
          'Council financed fortifications.',
          'Undead scientists approved a new strain.',
          'Union walkout • five seconds',
          'Free dental for the horde.',
        ][n.policy],
        n.policy === 3 ? 12 : 4,
      );
    }
    if (q.ropes) {
      const x = q.boss;
      x.x = q.ropes.x;
      x.z = q.ropes.z;
      if (t >= q.ropes.end) {
        q.ropes = null;
        x.next = t + 0.38;
      }
    }
    if (team.length) {
      this.disaster(team);
      const x = q.boss;
      if (x.hp > 0 && !q.ropes) {
        if (q.j !== 5) x.phase = Math.floor((1 - x.hp / x.max) * 3);
        const a = near(x, team);
        if (!(x.snare > t || x.sleep > t || x.friend > t)) pull(x, a, dt * (1.1 + x.phase * 0.5));
        this.physics(x, dt);
        if (t >= x.next && !(x.disarmed > t || x.sleep > t || x.friend > t)) this.attack(a);
        if (distance(x, a) < 2 && !a.h) this.hurt(a, 12);
      }
      for (const z of q.mobs) {
        const friend = z.friend > t,
          a = friend ? x : near(z, team);
        if (!a || z.hp <= 0) continue;
        if (n.strike < t && !(z.sleep > t || z.snare > t))
          pull(z, a, dt * (q.strain === 0 ? 5 : 2.6 + n.tech * 0.27));
        this.physics(z, dt);
        if (q.strain === 3 && distance(z, a) < 6 && !z.h) z.v = 7;
        if (q.strain === 5 && t % 3 < dt) z.hp += 3;
        if (distance(z, a) < 1.65 && t >= z.attack && !(z.disarmed > t || z.sleep > t)) {
          z.attack = t + 1;
          if (friend) this.hit(a, team[0], 16);
          else if (a.h < 1.5) {
            this.hurt(a, 8);
            if (q.strain === 4) a.coins = Math.max(0, a.coins - 4);
          }
        }
      }
    }
    q.mobs = q.mobs.filter((x) => x.hp > 0);
    for (const b of crew)
      if (!b.ghost && b.load && q.j === 0 && !m.z && crew.length > 1) {
        const rival = crew.find((a) => a !== b && a.fire > t && !a.load && distance(a, b) < 2.5);
        if (rival) {
          rival.load = 1;
          b.load = 0;
          rival.points += 5;
          this.note('Custody transferred to ' + shortName(rival));
        }
      }
    if (q.pet.level) {
      const a = near(q.pet, q.mobs) || q.boss;
      pull(q.pet, a, dt * 7);
      if (!(q.pet.next > t) && distance(a, q.pet) < 5) {
        if (q.pet.type % 3 === 0) a.snare = t + 1;
        else if (q.pet.type % 3 === 1) a.v = 9;
        else crew[0].hp = Math.min(100, crew[0].hp + 3);
        this.hit(a, crew[0], 15 * q.pet.level + (q.pet.type || 0));
        q.pet.next = t + 0.7;
        this.ray(q.pet, a, 1);
      }
    }
    this.tapes = this.tapes.filter((e) => e.until > t && q.crew[e.id]);
    q.echo = this.tapes.map((e) => {
      const a = e.frames[Math.floor((t - e.start) * 5) % e.frames.length];
      const target = near(a, q.mobs) || q.boss;
      if (t > e.next) {
        e.next = t + 0.55;
        this.hit(target, q.crew[e.id], 18);
        this.ray(a, target, 1);
      }
      return a;
    });
    q.fx = q.fx.filter((f) => f.end > t);
    if (q.toss) fly(this);
    if (q.cleared || t >= q.deadline) {
      const endless = q.job < 0;
      if (endless && q.won < 3 && q.round < 6) {
        if (!q.cleared) this.news('Missed the buzzer. New world.');
        this.start();
        return;
      }
      q.city.lastGun = crew[0].tool;
      this.save();
      const win = endless ? q.won >= 3 : q.cleared;
      const top = q.crew[q.finishId] || crew.sort((a, b) => b.points - a.points)[0];
      const duel = !m.z && q.job >= 0 && q.job < 15 && crew.length > 1;
      return m.end(
        win
          ? endless
            ? 'Infinity • Three contracts'
            : sports[q.j] + ' • MVP ' + shortName(top)
          : 'The universe wins',
        win ? (duel ? top.id : undefined) : -1,
      );
    }
  }
  recap() {
    const { m, q } = this;
    this.save();
    this.live = false;
    this.view.dispose();
    const leader = q.crew[q.finishId] || Object.values(q.crew).sort((a, b) => b.points - a.points)[0];
    document.getElementById('ovS').textContent =
      'WHY TV • P' +
      (leader.id + 1) +
      ' • ' +
      leader.points +
      ' points • ' +
      leader.ko +
      ' KOs • ' +
      q.won +
      ' contracts';
    const el = document.createElement('details');
    el.innerHTML = '<summary>Read the morning edition</summary>';
    const text = document.createElement('p');
    text.textContent =
      q.feed.join(' / ') + ' • Interview with the mayor • “I was told this was a parking lot.”';
    el.append(text);
    document.getElementById('ovXp').append(el);
  }
}
