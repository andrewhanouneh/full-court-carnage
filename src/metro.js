import { avenue, laneWall } from './avenue.js';
import * as T from 'three';
import { vista } from './vista.js';
import { drive, motor } from './drive.js';
import { docks, lots } from './wrongData.js';
import { shape, group, gold, mint, red } from './tour.js';
import { batch } from './landmarks.js';

const names = ['Soup Heights', 'Flying Fish Pier', 'Orbit Park', 'The Horn Section'];
const tint = ['#ff7847', '#2bedc2', '#b799ff', '#ffcd36'];
const carNames = ['Coupe', 'Cart', 'Forklift', 'Duck'];
const chassis = [9, 1, 2, 0, 4, 8, 11, 3, 1, 6, 7, 8];
const kinds = [1, 2, 8, 11];
const stops = [
  [-32, -35],
  [32, -35],
  [32, 35],
  [-32, 35],
];
const parking = [...docks, [-9, 23], [9, 23], [-9, -23], [9, -23]];
const V = T.Vector3;
const gap = (p, x, z) => Math.hypot(p.x - x, p.z - z);
const list = (a, l) =>
  Array.isArray(a) ? [...new Set(a.filter((x) => Number.isInteger(x) && x >= 0 && x < l))] : [];
const limit = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
const checkpoint = (v = {}) => ({
  owned: list(v.owned, 6),
  lost: list(v.lost, 6),
  open: list(v.open, 4),
  levels: Array.from({ length: 6 }, (_, i) => limit(Math.floor(v.levels?.[i]), 0, 3)),
  credit: limit(v.credit, 0, 5000),
  trust: Array.from({ length: 6 }, (_, i) => limit(Math.floor(v.trust?.[i]), -3, 5)),
});
const models = new Map();
const key = (r) => ([82, 138, 156].includes(r) ? 'nightCity' : 'dayCity');
export const Metro = {
  startMetro() {
    const { s, m, mode: r } = this,
      q = s.why;
    const save = m.host && [81, 82, 137, 138, 155, 156].includes(r) ? this.stats[key(r)] : null;
    Object.assign(q, checkpoint(save || {}), {
      fleet: parking.map(([x, z]) => ({
        x,
        z,
        y: 0,
        driver: -1,
        hp: 420,
        yaw: Math.PI,
        speed: 0,
        steer: 0,
        roll: 0,
        pitch: 0,
      })),
      depot: 100,
      parts: 0,
      deliver: 0,
      routeAt: 0,
      armed: 0,
      danger: 0,
      tow: 0,
      minor: [],
      chosen: 0,
    });
    q.locals = lots.map(([x, z], i) => ({ x: x * 0.58, z, yaw: 0, ally: -1, until: 0, panic: false }));
    this.engines = [];
    this.gasPedals = {};
    this.repairs = [];
    if (save) m.s.players[0].cash = Math.max(120, save.credit);
    for (const [id, u] of Object.entries(m.s.players)) {
      u.deliveries = 0;
      u.nextStop = +id % 4;
    }
  },
  saveMetro() {
    const { m, mode: r, s } = this;
    if (!m.host || ![81, 82, 137, 138, 155, 156].includes(r)) return;
    const data = checkpoint({ ...s.why, credit: m.s.players[0].cash });
    const json = JSON.stringify(data);
    if (this.savedCity !== json) {
      this.savedCity = json;
      this.stats[key(r)] = data;
      this.g.persist();
    }
  },
  carLabel(id) {
    const q = this.s.why,
      i = q.fleet.findIndex((c) => c.driver === id),
      c = q.fleet[i];
    return c
      ? carNames[i % 4] + ' • ' + Math.round(c.hp) + ' HP • ' + Math.round(c.speed * 3.6) + ' km/h'
      : 'On foot';
  },
  boardFleet(id) {
    const { s, t, m } = this,
      q = s.why,
      p = this.who(id).pos;
    const mine = q.fleet.find((c) => c.driver === id);
    if (mine) {
      mine.driver = -1;
      s.seats = s.seats.filter((k) => k !== id);
      delete this.gasPedals[id];
      m.emit('warp', {
        to: id,
        at: [mine.x + 1.65 * Math.cos(mine.yaw), mine.y + 0.6, mine.z - 1.65 * Math.sin(mine.yaw)],
      });
      return true;
    }
    let i = -1,
      best = 3.6;
    q.fleet.forEach((c, j) => {
      const d = gap(p, c.x, c.z);
      if (d < best && c.driver < 0) {
        i = j;
        best = d;
      }
    });
    if (i < 0) return false;
    const c = q.fleet[i];
    if (!c.hp) {
      c.hp = 200;
      this.say('Roadside assistance', 'Half a tank and most of a door.');
    }
    c.driver = id;
    s.seats.push(id);
    q.car = i;
    q.offender = id;
    q.heat = Math.min(5, q.heat + 1);
    s.mount = this.mode >= 159 ? chassis[this.carIndex(i)] : kinds[i % 4];
    s.ride = [c.x, c.y, c.z];
    if (t >= q.tow) {
      this.signal('line', { i: 31, phase: i % 4 });
      q.tow = t + 6;
    }
    return true;
  },
  driveFleet(id, msg) {
    if (!this.s.why.fleet.some((c) => c.driver === id)) return;
    this.gasPedals[id] = {
      steer: limit(+msg.steer || 0, -1, 1),
      gas: limit(+msg.gas || 0, -1, 1),
      boost: !!msg.boost,
      brake: !!msg.brake,
      up: !!msg.up,
      until: this.t + 0.45,
    };
  },
  nitro(id) {
    const q = this.s.why,
      c = q.fleet.find((c) => c.driver === id);
    if (!c || this.t < (c.nitro || 0)) return;
    c.nitro = this.t + 6;
    const e = this.engines[q.fleet.indexOf(c)];
    if (e) {
      e.vx += Math.sin(c.yaw) * 18;
      e.vz += Math.cos(c.yaw) * 18;
      e.vy = 5;
    }
    this.signal('flash', { pos: [c.x, c.y, c.z], r: 4, color: mint });
  },
  fleetTick(dt) {
    const { s, m, t, g } = this,
      q = s.why,
      p = g.player;
    this.car.root.visible = false;
    const local = q.fleet.find((c) => c.driver === m.id);
    if (local) {
      const [steer, gas] = g.input.move();
      const msg = {
        t: 'bonus',
        op: 'steer',
        steer,
        gas,
        brake: g.input.down('slide'),
        boost: g.input.down('sprint'),
        up: g.input.down('jump'),
      };
      if (m.host) this.driveFleet(m.id, msg);
      else if (t >= (this.tx || 0)) {
        g.net.send(msg);
        this.tx = t + 0.05;
      }
    }
    if (m.host) {
      for (const [i, c] of q.fleet.entries()) {
        const id = c.driver;
        if (id >= 0 && (!s.seats.includes(id) || !(this.who(id)?.hp > 0) || c.hp <= 0)) {
          s.seats = s.seats.filter((n) => n !== id);
          c.driver = -1;
        }
        if (c.driver < 0 && c.speed < 0.25) continue;
        const e = (this.engines[i] ??= Object.assign(
          motor(this.mode >= 159 ? chassis[this.carIndex(i)] : kinds[i % 4]),
          {
            x: c.x,
            z: c.z,
            y: c.y,
            yaw: c.yaw,
          },
        ));
        const input = this.gasPedals[c.driver];
        drive(
          e,
          this.mode >= 159 ? chassis[this.carIndex(i)] : kinds[i % 4],
          input?.until > t ? input : { brake: true },
          dt,
          (x, z, y) => m.floor(x, z, y),
        );
        const pos = new V(e.x, e.y, e.z),
          vel = new V(e.vx, 0, e.vz),
          speed = vel.length();
        let smash = g.arena.terrain.plan.confine(pos, vel, 1, 0.42);
        if (this.mode >= 155 && this.blockCollision(pos, vel, 1)) smash = true;
        if (laneWall(pos, vel, stops, 0.94)) smash = true;
        const old = pos.clone();
        m.wild.wall(pos, 0.86);
        if (old.distanceTo(pos) > 0.02) {
          smash = true;
          vel.multiplyScalar(-0.38);
        }
        for (const [j, b] of q.fleet.entries()) {
          if (j === i || Math.abs(pos.y - b.y) > 1.6) continue;
          const diff = pos.clone().sub(new V(b.x, pos.y, b.z)),
            d = diff.length();
          if (d > 1.95 || !d) continue;
          diff.normalize();
          pos.addScaledVector(diff, 1.96 - d);
          const impulse = -vel.dot(diff);
          if (impulse > 0) {
            vel.addScaledVector(diff, impulse * 1.3);
            const other = (this.engines[j] ??= Object.assign(
              motor(this.mode >= 159 ? chassis[this.carIndex(j)] : kinds[j % 4]),
              {
                x: b.x,
                z: b.z,
                y: b.y,
                yaw: b.yaw,
              },
            ));
            other.vx -= impulse * 0.65 * diff.x;
            other.vz -= impulse * 0.65 * diff.z;
            b.speed = Math.hypot(other.vx, other.vz);
            smash = true;
          }
        }
        if (speed > 5 && id >= 0 && t > (c.bump || 0)) {
          const idx = lots.findIndex(([x, z], j) => !q.lost.includes(j) && gap(pos, x, z) < 4.7);
          if (idx >= 0 && this.mode < 159) {
            this.smash(idx, speed * 12);
            smash = true;
            vel.multiplyScalar(-0.48);
          }
          for (const mob of [...g.clowns])
            if (!mob.dead && mob.pos.distanceTo(pos) < 2.6 && t > (mob.ram || 0)) {
              mob.ram = t + 0.6;
              this.hit(mob, id, 9, Math.round(speed * 8), vel.clone().setY(8));
            }
          if (smash) {
            c.hp = Math.max(0, c.hp - Math.round(speed * 2));
            c.bump = t + 0.6;
            this.signal('flash', { pos: pos.toArray(), r: 3, color: gold });
          }
        }
        Object.assign(e, { x: pos.x, z: pos.z, vx: vel.x, vz: vel.z });
        Object.assign(c, {
          x: e.x,
          y: e.y,
          z: e.z,
          speed: vel.length(),
          steer: e.steerAngle,
          yaw: e.yaw,
          roll: e.roll,
          pitch: e.pitch,
        });
        if (c.driver === s.seats[0]) {
          s.ride = pos.toArray();
          s.yaw = e.yaw;
          s.hp = c.hp;
        }
      }
    }
    if (local && local.driver === m.id) {
      p.pos.set(local.x, local.y + 0.55, local.z);
      p.yaw = local.yaw - Math.PI;
      p.vel.set(0, 0, 0);
    }
  },
  buildMetro() {
    const w = this.world;
    this.zones = stops.map(([x, z], i) => {
      const a = group(w, x, 0, z);
      avenue(a, i, tint[i], x, z);
      if (!models.has(i)) models.set(i, vista(i));
      const building = models.get(i).clone();
      building.position.set(Math.sign(x) * 7, 0, Math.sign(z) * 6);
      building.rotation.y = Math.atan2(-x, -z);
      a.add(building);
      const ring = shape(a, tint[i], 0, 0.2, 0, 8, 0.5, 8, 2);
      ring.rotation.x = Math.PI / 2;
      const pole = group(a);
      for (const side of [-1, 1]) shape(pole, tint[i], side * 4, 3, 0, 0.22, 6, 0.22);
      for (let j = -4; j <= 4; j++) {
        shape(a, '#352755', j * 2.3, 0.04, 0, 2.22, 0.08, 9);
        shape(a, tint[i], j * 2.3, 0.1, 4.2, 2.08, 0.1, 0.3);
      }
      const label = ['SOUP HEIGHTS', 'FLYING FISH', 'ORBIT PARK', 'HORN DISTRICT'][i];
      this.streetSign(a, label, 0, 5.65, 0, Math.atan2(-x, -z), tint[i]);
      batch(a);
      return { a, ring, pole, building };
    });
    const roads = group(w);
    for (const [x, z] of stops) {
      const l = Math.hypot(x, z);
      const road = group(roads, x * 0.81, 0.015, z * 0.81);
      road.rotation.y = Math.atan2(x, z);
      shape(road, '#332b47', 0, 0, 0, 7, 0.06, l * 0.67);
      for (let j = -6; j <= 6; j++) shape(road, '#ffe2ac', 0, 0.05, j * 2.3, 0.16, 0.045, 1.1);
      for (const k of [-1, 1]) shape(road, mint, 3.25 * k, 0.06, 0, 0.15, 0.055, l * 0.67);
      batch(road);
    }
    this.dispatch = shape(w, gold, 0, 1, 0, 5, 0.5, 5, 2);
    this.dispatch.rotation.x = Math.PI / 2;
  },
  drawMetro() {
    const { s, m, t, mode: r } = this,
      q = s.why,
      u = this.me;
    this.trafficArt.forEach((rig, i) => {
      const c = q.fleet[i];
      if (!c) return;
      rig.root.visible = gap(this.g.player.pos, c.x, c.z) < 57;
      rig.root.position.set(c.x, c.y, c.z);
      rig.root.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
      if (rig.root.visible) rig.tick(t, c.speed, c.steer, 1 - c.hp / 420);
    });
    const target = r === 83 ? u.nextStop : r === 84 ? q.parts : [0, 1, 2, 3].find((i) => !q.open.includes(i));
    this.zones.forEach(({ a, ring, pole, building }, i) => {
      pole.visible = target === i;
      ring.rotation.z = t * 0.9;
      building.position.y = q.open.includes(i) ? 0.18 : 0;
      ring.visible = !q.open.includes(i) || r >= 83;
    });
    this.dispatch.visible = r >= 81;
    const [x, z] = r === 84 && u.cargo ? [0, 18] : stops[target] || [0, 18];
    this.dispatch.position.set(x, 0.45 + Math.sin(t * 3) * 0.2, z);
  },
  metroUse(id) {
    const { m, s, t, g, mode: r } = this,
      q = s.why,
      p = this.who(id).pos,
      u = m.s.players[id];
    const zone = stops.findIndex(([x, z]) => gap(p, x, z) < 5);
    if (r === 83) return this.boardFleet(id);
    if (zone >= 0) {
      if (r === 84) {
        if (zone === q.parts) u.cargo = true;
        this.say(u.cargo ? 'Parts collected' : 'Wrong platform', 'Deliver to the north train');
        return true;
      }
      if (!q.open.includes(zone)) {
        q.open.push(zone);
        u.cash += 65;
        this.signal('honor', { title: names[zone] + ' • lights on' });
        this.saveMetro();
      } else {
        m.emit('warp', { to: id, at: [0, 1, Math.sign(p.z) * 14] });
        this.signal('train', { to: id });
      }
      return true;
    }
    if (gap(p, 0, 18) < 4 || gap(p, 0, -18) < 4) {
      if (r === 84) {
        if (gap(p, 0, 18) >= 4) return false;
        if (u.cargo && q.parts < 4) {
          for (const rider of Object.values(m.s.players)) rider.cargo = false;
          q.parts++;
          q.depot = Math.min(100, q.depot + 32);
          u.cash += 40;
        } else if (q.depot < 100 && u.cash >= 20) {
          u.cash -= 20;
          q.depot = Math.min(100, q.depot + 20);
        }
        if (q.parts >= 4 && g.z.round >= 6 && g.z.left === 0) this.finish('Tram saved • standing room only');
        return true;
      }
      if (q.open.length === 4 && q.owned.length >= 3 && (r === 81 || (g.z?.round >= 5 && g.z.left === 0))) {
        this.saveMetro();
        this.finish('Mayor of Whymania');
        return true;
      }
      const [x, z] = stops[[0, 1, 2, 3].find((i) => !q.open.includes(i)) ?? 0];
      this.signal('train', { to: id });
      this.signal('line', { i: 30, phase: q.open.length % 4 });
      m.emit('warp', { to: id, at: [x, 1, z] });
      q.heat = 0;
      return true;
    }
    const i = lots.findIndex(([x, z]) => gap(p, x, z) < 4.4);
    if (i >= 0 && q.owned.includes(i) && !q.lost.includes(i) && q.levels[i] < 3 && u.cash >= 65) {
      u.cash -= 65;
      q.levels[i]++;
      this.say('Renovation • level ' + q.levels[i], 'Rent increased');
      this.saveMetro();
      return true;
    }
    return false;
  },
  metroTick(dt) {
    const { s, g, m, t, mode: r } = this,
      q = s.why;
    if (!s.seats.includes(m.id)) laneWall(g.player.pos, g.player.vel, stops, 0.32);
    if (!m.host) return;
    if ((r === 82 || r === 84) && t > 4 && !q.welcome) {
      q.welcome = true;
      this.signal('line', { i: 32, phase: 0 });
    }
    q.locals.forEach((a, i) => {
      const [x, z] = lots[i],
        f = this.who(a.ally),
        ally = f && f.hp > 0 && t < a.until;
      const danger = g.clowns.find((c) => !c.dead && gap(c.pos, a.x, a.z) < 6);
      const panic = danger || q.alarm > t || q.lost.includes(i);
      let X = x * 0.5 + Math.sin(t * 0.38 + i) * 3,
        Z = z + Math.cos(t * 0.4 + i) * 3;
      if (ally) {
        X = f.pos.x + 2 * Math.sin(i + 1);
        Z = f.pos.z + 2 * Math.cos(i + 1);
        if (t > (a.service || 0)) {
          a.service = t + 5;
          if (i === 1) this.signal('heal', { to: a.ally, n: 18 });
          if (i === 2) for (const c of q.fleet) if (c.driver === a.ally) c.hp = Math.min(420, c.hp + 38);
          if (i === 0 || i === 4) m.s.players[a.ally].cash += 6;
          if (i === 5 && danger) this.object('turret', f.pos, a.ally, 4);
        }
      } else if (panic) {
        X = Math.sign(x) * 21;
        Z = z * 1.6;
      } else if (t % 90 > 64) {
        X = x;
        Z = z + 1;
      }
      a.panic = !!panic;
      const dist = gap(a, X, Z);
      if (dist > 0.1) {
        a.yaw = Math.atan2(X - a.x, Z - a.z);
        const speed = Math.min(dist, dt * (panic ? 6 : ally ? 5 : 2.1));
        a.x += Math.sin(a.yaw) * speed;
        a.z += Math.cos(a.yaw) * speed;
      }
    });
    if (t > (this.syncCity || 0)) {
      this.syncCity = t + 2;
      this.saveMetro();
    }
    if (r === 83) {
      for (const [id, a] of m.list) {
        const u = m.s.players[id],
          [x, z] = stops[u.nextStop];
        if (gap(a.pos, x, z) < 5 && q.fleet.some((c) => c.driver === id)) {
          u.nextStop = (u.nextStop + 1) % 4;
          u.deliveries++;
          u.points += 2;
          this.signal('flash', { pos: [x, 1, z], r: 6, color: mint });
          if (u.deliveries === 8) return this.finish('Express champion', id);
        }
      }
    }
    if (r === 84) {
      q.depot -= dt * g.clowns.filter((a) => !a.dead && gap(a.pos, 0, 18) < 6).length * 2;
      if (q.depot <= 0) return this.finish('Depot overrun', -1);
      if (t > (q.danger || 8) && g.z.left > 0) {
        q.danger = t + 9;
        if (g.clowns.length < 20) g.spawn('runner', new V(3, 0, 21));
      }
    }
    if ((r === 82 || r === 84) && g.z.round >= (r === 82 ? 5 : 6) && g.z.left === 0 && g.z.wait > 0)
      g.z.wait = 6;
  },
  metroHUD(i, k) {
    const { mode: r, s, me: u, g, m } = this,
      q = s.why,
      p = g.player.pos;
    const n = r === 83 ? u.nextStop : r === 84 ? q.parts : [0, 1, 2, 3].find((i) => !q.open.includes(i));
    const [x, z] = r === 84 && u.cargo ? [0, 18] : stops[n] || [0, 18];
    const target =
      (r === 84 && u.cargo ? 'Tram' : names[n] || 'Train') + ' ' + Math.round(gap(p, x, z)) + 'm';
    const seated = s.seats.includes(m.id);
    const action = seated
      ? 'L exit'
      : k >= 0
        ? 'L drive'
        : i >= 0
          ? q.lost.includes(i)
            ? 'L rebuild'
            : q.owned.includes(i)
              ? 'L upgrade / work'
              : 'L buy / work'
          : 'L interact';
    if (r === 83) return target + ' • ' + u.deliveries + '/8 • ' + action;
    if (r === 84) return target + ' • Parts ' + q.parts + '/4 • Tram ' + Math.ceil(q.depot) + '% • ' + action;
    return action + ' • ' + target + ' • ' + q.open.length + '/4 lit • ' + q.owned.length + '/3 deeds';
  },
};
