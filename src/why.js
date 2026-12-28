import { Vector3 as V } from 'three';
import { shape, group, mint, gold, red } from './tour.js';
import { modes, bases, places, arms } from './leagueData.js';
import { isTown, rideFor, attacks } from './whyData.js';
import { prize } from './prize.js';
import { town } from './town.js';
import { Chaos } from './chaos.js';
import { Wrong } from './wrong.js';
import { Rivals } from './rivals.js';
const gates = [
  [-4, -8],
  [4, -7],
  [5, 9],
  [-4, 10],
  [0, -12],
  [4, 3],
  [-5, 4],
  [0, 11],
];
const goals = [5, 3, 4, 3, 3, 15, 4, 4, 3, 3, 8, 3, 7, 3, 5, 3, 8, 6, 5, 6, 3, 3, 3, 4];
const icons = [16, 10, 8, 5, 7, 6, 15, 9, 7, 3, 22, 2, 10, 16, 11, 20, 18, 14, 10, 12, 3, 11, 23, 19];
const ad = [
  'Butter Tires • Brakes sold separately',
  'Oops Airlines • We try to land',
  'Moo Lite • Now with less cow',
  'HOA Patrol • We see your grass',
  'Chair Insurance • Covers sitting',
];
const flat = (p, x, z) => Math.hypot(p.x - x, p.z - z);
function shop(p) {
  return (p.x > 0 ? 6 : 0) + Math.max(0, Math.min(5, Math.round((p.z + 15) / 6)));
}
const open = (p) => Math.abs(p.x) > 6.2 && Math.abs(p.x) < 14 && Math.abs(p.z) < 18;
export const WorldTour = {
  ...Rivals,
  ...Wrong,
  ...Chaos,
  openWorld() {
    const { s, mode: r, m } = this;
    this.job = 8;
    s.why = {
      task: isTown(r) ? 0 : r === 63 ? 30 : r,
      n: 0,
      done: [],
      next: 0,
      beat: 6,
      core: 100,
      carrier: -1,
      x: 0,
      z: 0,
      icon: 16,
      owner: 0,
      deadline: 16,
      tech: 0,
      resist: {},
      votes: {},
      bid: 0,
      fuel: 100,
      depart: 0,
      last: 0,
      cycle: 0,
      stage: 0,
    };
    for (const u of Object.values(m.s.players)) Object.assign(u, { tech: 0, spin: 0, streak: 0 });
    if (r >= 85) this.openChaos();
    else if (r >= 65) this.startWrong();
    this.history = [];
    this.observed = new Map();
  },
  drawTown() {
    this.downtown?.dispose();
    this.downtown = null;
    const { world: w, s } = this;
    if (isTown(this.mode)) {
      this.downtown = town(w);
      this.vendor.visible = false;
    }
    this.badges = new Map();
    this.goalRing = shape(w, mint, 0, 0.2, 0, 3.2, 0.5, 3.2, 2);
    this.goalRing.rotation.x = Math.PI / 2;
    this.island = shape(w, mint, 0, 0, 0, 5, 0.35, 5);
    this.island.visible = false;
    this.pins = group(w);
    for (let n = 0; n < 6; n++) {
      const x = ((n % 3) - 1) * 0.72,
        z = Math.floor(n / 3) * 0.76;
      shape(this.pins, '#fff8de', x, 0.56, z, 0.4, 1.1, 0.4, 1);
      shape(this.pins, red, x, 0.97, z, 0.32, 0.28, 0.32);
      shape(this.pins, '#fff8de', x, 1.2, z, 0.35, 0.4, 0.35, 1);
    }
    this.pins.visible = false;
    this.pickups = new Map();
    this.helpers = [];
    if (this.mode >= 85) this.buildChaos();
    else if (this.mode >= 65) this.buildWrong();
    if (isTown(this.mode))
      for (let i = 0; i < 12; i++) {
        const citizen = group(w, i < 6 ? -7 : 7, 0, -15 + (i % 6) * 6);
        shape(citizen, i % 2 ? gold : mint, 0, 0.9, 0, 0.55, 0.93, 0.55);
        shape(citizen, '#ffb891', 0, 1.67, 0, 0.68, 0.7, 0.67, 1);
        shape(citizen, i % 2 ? red : '#6337ee', 0, 2, 0, 0.8, 0.2, 0.8);
        for (const j of [-1, 1]) {
          shape(citizen, '#322345', j * 0.17, 1.73, i < 6 ? 0.26 : -0.26, 0.1);
          shape(citizen, '#322345', j * 0.16, 0.22, 0, 0.22, 0.5, 0.35);
        }
        this.helpers.push(citizen);
      }
    if (this.c.pet) ((this.buddy = prize([0, 17, 1, 2][this.c.pet])), w.add(this.buddy.root));
    if (this.mode === 62 && this.m.host && !s.why.placed) {
      s.why.placed = true;
      this.c.work.slice(10).forEach((cell, j) => {
        if (cell)
          this.object(
            ['', 'wall', 'turret', 'fence', 'pad', 'hoop'][cell],
            new V(((j % 5) - 2) * 3, 0, (Math.floor(j / 5) - 3) * 3.6),
            0,
            1800,
          );
      });
    }
  },
  showGoal() {
    const { s, t, m, g } = this,
      q = s.why;
    const visible = q.icon >= 0;
    this.goalRing.visible = visible;
    const carrier = this.who(q.carrier);
    const x = carrier?.pos.x ?? q.x,
      z = carrier?.pos.z ?? q.z;
    const h = q.task === 20 ? Math.max(1.3, Math.min(3, (t - (q.start || 0)) * 0.08) + 0.5) : 0;
    this.island.visible = q.task === 20;
    this.island.position.set(x, h - 0.17, z);
    this.pins.visible = q.task === 37;
    this.pins.position.set(x, 0, z);
    this.goalRing.position.set(x, h + 0.18, z);
    this.goalRing.scale.setScalar(q.task === 39 ? 0.55 + Math.min(1, Math.max(0, q.beat - t) * 0.2) : 1);
    if (this.shownPrize !== q.icon || !this.currentPrize) {
      if (this.currentPrize) this.currentPrize.root.visible = false;
      this.shownPrize = q.icon;
      if (visible) {
        if (!this.pickups.has(q.icon)) {
          const item = prize(q.icon);
          this.pickups.set(q.icon, item);
          this.world.add(item.root);
        }
        this.currentPrize = this.pickups.get(q.icon);
        this.currentPrize.root.visible = true;
      } else this.currentPrize = null;
    }
    if (visible) {
      const a = this.currentPrize;
      a.root.position.set(x, carrier ? carrier.pos.y + 3 : h + 1.45 + 0.13 * Math.sin(3 * t), z);
      a.root.rotation.y = t * 1.3;
      a.tick(t, g.save.calm);
    }
    this.downtown?.tick(t, g.save.calm);
    this.helpers.forEach((h, i) => {
      h.position.y = 0.09 * Math.sin(t * 4 + i);
      h.rotation.y = i < 6 ? 1.5 : -1.5;
      h.visible = !q.done.includes(i + 18);
    });
    if (this.buddy) {
      const p = g.player;
      this.buddy.root.position
        .copy(p.pos)
        .add(
          new V(
            1.3 * Math.cos(p.yaw) + Math.sin(p.yaw),
            0.8 + 0.2 * Math.sin(t * 4),
            -1.3 * Math.sin(p.yaw) + Math.cos(p.yaw),
          ),
        );
      this.buddy.root.scale.setScalar(0.45);
      this.buddy.tick(t, g.save.calm);
    }
    for (const [id, p] of m.list) {
      const mark = this.mode === 42 || ([44, 46, 51].includes(this.mode) && q.owner === id);
      if (!mark && !this.badges.has(id)) continue;
      if (!this.badges.has(id)) {
        const b = group(this.world);
        shape(b, this.mode === 42 ? '#ff7417' : red, 0, 0, 0, 2, 2, 2, 1);
        for (let j = 0; j < 3; j++)
          shape(b, '#261331', 0, 0, 0, 2.03, 2.03, 0.3, 2).rotation.set(
            j === 1 ? 1.57 : 0,
            j === 2 ? 1.57 : 0,
            0,
          );
        this.badges.set(id, b);
      }
      const b = this.badges.get(id);
      b.visible = mark && id !== m.id;
      b.position.copy(p.pos).y += this.mode === 42 ? 1 : 3;
      b.rotation.x = t * 3;
    }
  },
  whyHud() {
    if (this.mode >= 85) return this.chaosHUD();
    if (this.mode >= 65) return this.wrongHud();
    const { s, m, t, g, mode: r } = this,
      q = s.why,
      k = q.task;
    const position = g.player.pos,
      d = Math.round(flat(position, q.x, q.z));
    const target = q.icon >= 0 ? ' • ' + d + ' m' : '';
    if (isTown(r) && !k)
      return q.stage === 1
        ? 'Defeat the board'
        : q.stage === 2
          ? 'Pick up the milk' + target
          : open(position)
            ? 'L • ' + modes[18 + shop(position)][0]
            : 'Buy milk • ' + q.done.length + '/3 shops • L by a vendor';
    if (k >= 18 && k <= 41)
      return (
        modes[k][0] +
        ' • ' +
        Math.floor(q.n) +
        '/' +
        goals[k - 18] +
        target +
        '\n' +
        modes[k][2] +
        (k === 22 && this.guard && !this.guard.dead
          ? ' • Defeat the guard'
          : k === 38
            ? ' • ' + this.me.spin + ' / ' + (q.n % 3)
            : [39, 40].includes(k)
              ? ' • ' + Math.max(0, Math.ceil(q.beat - t)) + 's'
              : '') +
        ([19, 25].includes(k) ? ' • Store ' + Math.ceil(q.core) : '')
      );
    return this.rivalHud() + target;
  },
  contract(k, id) {
    const { s, t, g, m } = this,
      q = s.why;
    Object.assign(q, {
      task: k,
      n: 0,
      next: t + 0.35,
      beat: t + 6,
      core: 100,
      carry: false,
      icon: icons[k - 18],
      x: -4,
      z: -8,
      start: t,
      stage: 0,
      carrier: -1,
    });
    if (rideFor[k] != null) {
      s.mount = rideFor[k];
      s.hp = 500;
      s.ride = [0, 0, 4];
      s.seats = [id];
      s.engine = null;
    }
    if (k === 22 || k === 26) this.guard = this.recruit('brute', 0, -9);
    this.say(modes[k][0], modes[k][2]);
  },
  recruit(type, x, z) {
    if (this.g.clowns.length >= 22) return;
    return this.g.spawn(type, new V(x, 0, z));
  },
  medal() {
    const { s, t, m, mode: r } = this,
      q = s.why,
      k = q.task;
    if (!k) return;
    this.signal('honor', { title: 'Gold • ' + modes[k][0] });
    q.done.push(k);
    this.signal('heal', { n: 45 });
    for (const u of Object.values(m.s.players)) u.cash += 90;
    this.sunset();
    if (isTown(r)) {
      q.task = 0;
      q.icon = -1;
      q.carry = false;
      s.seats = [];
      q.n = 0;
      if (q.done.length >= 3) {
        q.stage = 1;
        s.boss = 23;
        if (!this.g.boss || this.g.boss.dead) this.g.spawnBoss();
      } else this.say('City permit ' + q.done.length + '/3', 'Find another storefront');
    } else if (r === 63 && k < 41) {
      s.seats = [];
      this.contract(k + 1, 0);
    } else this.finish(r === 63 ? 'Twelve gold medals' : modes[k][0] + ' cleared');
  },
  sunset() {
    this.water.position.y = -10;
    this.signal('flash', { pos: [0, 1, 0], r: 6, color: gold });
  },
  whyAct(id, arm) {
    const { s, m, t, g } = this,
      q = s.why,
      p = this.who(id),
      u = m.s.players[id],
      k = q.task;
    if (t < (u.useAt || 0)) return;
    u.useAt = t + 0.5;
    if (this.mode >= 85) return this.chaosUse(id, arm);
    if (this.mode >= 65) return this.wrongAction(id, arm);
    if (isTown(this.mode) && !k) {
      const choice = 18 + shop(p.pos);
      if (!q.stage && open(p.pos) && !q.done.includes(choice)) this.contract(choice, id);
      else this.say('Buy milk', q.stage ? 'Clear the objective' : 'Find a new vendor on either side');
      return;
    }
    if (k === 23) {
      for (const c of g.clowns)
        if (c.pos.distanceTo(p.pos) < 9) c.kick.add(c.pos.clone().sub(p.pos).normalize().multiplyScalar(28));
      u.useAt = t + 2;
    } else if (k === 25) {
      this.object('fence', p.pos.clone(), id, 60);
      q.n = Math.min(4, q.n + 1);
      this.recruit('walker', q.x, q.z);
    } else if (k === 27 && q.carry) {
      q.carry = false;
      q.x = p.pos.x;
      q.z = p.pos.z;
    } else if (k === 31 || k === 37)
      m.emit('impact', { to: id, kick: [-Math.sin(p.yaw) * 18, k === 31 ? 17 : 6, -Math.cos(p.yaw) * 18] });
    else if (k === 38) u.spin = (u.spin + 1) % 3;
    else if (k >= 42) this.rivalAct(id, arm);
    else if (rideFor[k] != null) {
      u.actionAt = 0;
      this.action(id, { key: 0, arm, rank: 0 });
    } else this.signal('lift', { to: id, v: 12 });
  },
  whyRound(n) {
    if (this.mode >= 85) return this.chaosRound(n);
    if (this.mode >= 65) return this.wrongRound(n);
    const { s, m, mode: r } = this;
    if (r === 53 && n > 1) {
      s.place = (s.place + 1 + (n % 4)) % 15;
      m.s.map = bases[s.place];
      s.engine = null;
      s.falls = {};
      s.stress = {};
      s.broken = [];
      s.pillars = {};
      s.objects = [];
      m.setupMap();
      this.say('Floor ' + n, places[s.place]);
    }
    if (r === 56) {
      this.g.z.wait = 0;
      this.g.spawnT = 10;
      for (const u of Object.values(m.s.players)) u.cash += 100;
    }
    if (r === 62) this.scripted(0);
  },
  whyScore(id) {
    const q = this.s.why;
    if (this.mode === 46 && id === q.owner) this.m.s.players[id].points += 4;
    if (this.mode === 62) this.scripted(3);
  },
  whyKill(c, o, id, boss) {
    if (this.mode >= 85) return this.chaosKill(c, id, boss);
    if (this.mode >= 65) return this.wrongKill(c, o, id, boss);
    const { s, mode: r } = this,
      q = s.why;
    if (isTown(r) && q.stage === 1 && boss != null) {
      if (boss !== 23) {
        this.s.boss = 23;
        this.nextBoard = true;
      } else Object.assign(q, { stage: 2, x: 0, z: 0, icon: 0 });
    }
    if (q.task === 28 && s.seats.includes(id)) q.n++;
    if (r === 55) {
      const key = o.leagueArm ?? o.gid ?? -1;
      q.resist[key] = (q.resist[key] || 0) + 1;
    }
    if (r === 62) this.scripted(2);
  },
  whyTick(dt) {
    const { s, m, g, t, mode: r } = this,
      q = s.why,
      p = g.player,
      k = q.task;
    this.showGoal();
    if (r >= 85) return this.chaosTick(dt);
    if (r >= 65) return this.wrongTick(dt);
    if (isTown(r) && !k && !q.stage && open(p.pos)) {
      const n = shop(p.pos);
      if (n === 11 && s.found && !this.foundKey) {
        this.foundKey = true;
        this.award('Conspiracy • The dairy is a front', 70);
      }
    }
    if (k === 20 && q.start != null) {
      const h = Math.min(3, (t - q.start) * 0.08);
      if (h > 0) {
        this.water.position.y = h - 0.22;
        if (p.pos.y < h && flat(p.pos, q.x, q.z) > 3 && t > (this.burn || 0)) {
          this.burn = t + 1;
          g.hurt(9, p.pos.clone(), 'LAVA');
        }
      }
    }
    if (q.carry && [21, 22, 27, 29, 38, 41].includes(k)) p.vel.multiplyScalar(0.87);
    if (k === 32 && s.engine && m.host) s.engine.vz += dt * 3;
    if (k >= 42) this.rivalLocal(dt);
    if (!m.host) return;
    if (!this.introduced) {
      this.introduced = true;
      if (r === 63 || (k >= 18 && k < 42)) this.contract(r === 63 ? 30 : r, 0);
      if (r === 58) {
        s.seats = [0];
        s.ride = p.pos.toArray();
      }
    }
    if (s.why.task >= 18 && s.why.task <= 41 && rideFor[s.why.task] != null && s.hp <= 0) {
      s.hp = 250;
      s.engine = null;
      s.ride = [0, 0, 4];
      s.seats = [];
      this.say('Loaner vehicle', 'Board at center court');
    }
    if (this.c.rate && t > (this.scout || 0)) {
      this.scout = t + 8;
      for (const [id, actor] of m.list) {
        const last = this.observed.get(id);
        if (last && last.distanceTo(actor.pos) < 1.25 && actor.hp > 0 && ![23, 34, 39, 40].includes(k)) {
          this.warn('eviction', actor.pos, 3, 1.7, 20);
          this.say('Rent is due', 'Move before the floor evicts you');
        }
        this.observed.set(id, actor.pos.clone());
      }
      const top = m.list.slice().sort(([a], [b]) => m.s.players[b].points - m.s.players[a].points)[0];
      if (m.pvp && top && m.s.players[top[0]].points >= 10) {
        q.bounty = top[0];
        this.say('Wanted • ' + (top[0] + 1), 'Leader KO pays double');
      }
    }
    if (t > (this.adAt ?? 28)) {
      this.adAt = t + 34;
      this.say('A word from our sponsors', ad[Math.floor(t / 34) % 5]);
    }
    if (isTown(r) && !k) {
      if (this.nextBoard && (!g.boss || g.boss.dead)) {
        this.nextBoard = false;
        g.spawnBoss();
      }
      if (q.stage === 2 && m.list.some(([, a]) => flat(a.pos, 0, 0) < 2.4))
        this.finish('Wrong milk • Go back for oat');
      return;
    }
    if (k >= 42) return this.rivalTick(dt);
    if (!k || t < q.next) return;
    const near = m.list.filter(([, a]) => a.hp > 0 && flat(a.pos, q.x, q.z) < 2.85);
    const car = s.engine,
      speed = car ? Math.hypot(car.vx, car.vz) : 0;
    const wave = [18, 19, 22, 23, 25, 26, 28, 29, 35, 39].includes(k);
    if (wave && t > (this.invasion || 0) && g.clowns.length < 9) {
      this.invasion = t + (k === 28 ? 1.4 : 4);
      this.recruit('walker', q.n % 2 ? -4 : 4, -11);
    }
    if ([19, 25].includes(k)) {
      q.core -= dt * 5 * g.clowns.filter((c) => flat(c.pos, 0, 0) < 5).length;
      if (q.core <= 0) return this.finish('Store condemned', -1);
    }
    let ok = near.length > 0;
    if ([18, 32, 33, 36].includes(k))
      ok =
        near.some(([id]) => s.seats.includes(id)) &&
        (k === 33 ? speed < 2 && Math.cos(s.yaw) < -0.55 : k === 36 ? speed > 3 : true);
    if (k === 20 || k === 31) ok = near.some(([, a]) => a.pos.y > 1.1);
    if (k === 23 || k === 34) {
      if (
        ok &&
        (k !== 34 ||
          (near.length === m.list.length &&
            near.every(([, a]) => Math.hypot(a.vel?.x || 0, a.vel?.z || 0) < 0.8)))
      )
        q.n += dt;
      else if (k === 34) q.n = 0;
      ok = false;
    }
    if (k === 25 || k === 28) ok = false;
    if (k === 28 && t > (q.siren || 0)) {
      q.siren = t + 5;
      for (const c of g.clowns)
        if (!c.dead && c.type !== 'boss')
          c.kick.add(new V(...s.ride).sub(c.pos).normalize().multiplyScalar(17));
    }
    if (k === 25 && q.n === 4 && q.beat < t) {
      q.beat = t + 4;
      this.warn('inspection', new V(0, 0, 0), 5, 1, 18);
    }
    if (k === 26 && q.n > 0 && g.clowns.some((c) => !c.dead && c.type === 'runner')) ok = false;
    if (k === 35) ok = near.some(([id]) => s.seats.includes(id)) && speed > 4;
    if (k === 37) ok = near.some(([, a]) => Math.hypot(a.vel?.x || 0, a.vel?.z || 0) > 4);
    if (k === 39 || k === 40) {
      const left = q.beat - t;
      this.sayBeat = Math.ceil(left);
      if (k === 39) this.goalRing.scale.setScalar(0.6 + Math.max(0, left) * 0.17);
      if (left > 0) ok = false;
      else {
        g.audio.sfx('horn');
        q.beat = t + 5;
        if (!ok) this.signal('lift', { v: 15 });
      }
    }
    if (k === 22 && this.guard && !this.guard.dead) ok = false;
    if (k === 39 && ok) ok = near.some(([, v]) => flat(v.pos, q.x, q.z) < 1.45);
    if (k === 40 && q.beat - t > 0 && near.length && t > (q.early || 0)) {
      q.early = t + 2;
      for (const [id] of near) m.emit('impact', { to: id, kick: [0, 9, 9] });
    }
    if ((k === 24 && t - q.start > 75) || (k === 41 && t - q.start > 90))
      return this.finish('Missed the deadline', -1);
    if (ok) {
      const haul = [19, 21, 22, 27, 29, 38, 41].includes(k);
      if (haul && !q.carry) {
        q.carry = true;
        q.x = -q.x;
        q.z = -q.z;
        q.next = t + 0.5;
        this.say('Cargo secured', 'Find the next marker');
        return;
      }
      if (k === 38 && near.every(([id]) => m.s.players[id].spin !== q.n % 3)) {
        this.say('Rotate with L', 'Match orientation ' + (q.n % 3));
        q.next = t + 1;
        return;
      }
      q.carry = false;
      q.n++;
      q.next = t + 0.4;
      [q.x, q.z] = gates[q.n % gates.length];
      this.signal('flash', { pos: [q.x, 1, q.z], r: 2, color: mint });
      if (k === 37 || k === 35 || k === 36) {
        this.signal('lift', { to: near[0][0], v: 8 });
        this.object('wreck', near[0][1].pos, near[0][0], 2);
      }
      if (k === 26 && q.n < 3) this.recruit('runner', 0, 4);
    }
    if (q.n >= goals[k - 18] && (k !== 25 || t - q.start > 15)) this.medal();
  },
};
