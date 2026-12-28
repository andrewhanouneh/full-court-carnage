import { Vector3 as V } from 'three';
import { bosses } from './complaintData.js';
import { titans, mutants } from './unnecessaryData.js';
const point = (x, y, z) => new V(x, y, z);
export const ChaosCombat = {
  chiefName() {
    if (this.mode >= 159) return bosses[this.s.why.chief];
    return titans[this.s.why?.chief] || 'Mayor';
  },
  chaosDamage(d) {
    const u = this.me;
    if (!u || u.expire < this.t) return d;
    if (u.gift === 2) return 0;
    if (u.gift === 7 && u.cover && d >= this.g.player.hp) {
      u.cover--;
      return Math.max(0, this.g.player.hp - 1);
    }
    if (u.gift === 9) return d * 0.2;
    return d;
  },
  chaosFire(id, i, o, d, stop, targets, power) {
    const { m, t, g, s, mode: r } = this,
      u = m.s.players[id],
      k = u.gun,
      q = s.why;
    if (r >= 159) return this.comicFire(id, i, o, d, stop, targets);
    if (!Number.isInteger(k)) return false;
    if (this.cityLots) this.hitLot(o, d, targets[0]?.aim.distanceTo(o) ?? stop, Math.min(130, power), id);
    power = 110;
    const perk = u.expire > t ? u.gift : -1;
    const reach = Math.min(stop, 16),
      end = targets[0]?.aim || o.clone().addScaledVector(d, reach);
    const beam = (a, b, index) => this.signal('bullet', { i: index, a: a.toArray(), b: b.toArray() });
    beam(o, end, [4, 2, 9, 15, 10, 18, 0, 4, 3, 12, 15, 16, 2, 10, 5, 7, 9][k]);
    if (r === 89 && t > (q.mourn || 0) && g.clowns.length < 18) {
      q.mourn = t + 1;
      g.spawn('runner', point(-5, 1, -8));
    }
    if (perk === 1 && !targets.length) u.expire = 0;
    if (perk === 4) u.cash += 5;
    if (perk === 3 || perk === 5) this.signal('lift', { to: id, v: perk === 3 ? 14 : 8 });
    if (perk === 0) for (const c of g.clowns) c.stun = Math.max(c.stun || 0, 0.5);
    if (perk === 6) this.warn('fridge', end, 3, 0.7, 50, id);
    if (perk === 8 && t > (u.turret || 0)) {
      u.turret = t + 5;
      this.object('turret', o.clone().setY(0), id, 6);
    }
    if (perk === 10) this.signal('heal', { n: 3 });
    if (k === 0) this.object('hoop', end.clone().setY(0), id, 4);
    if (k === 2) {
      u.charge = (u.charge + 1) % 5;
      this.warn('pop', end, 2 + u.charge, 0.6, 40 + 25 * u.charge, id);
    }
    if (k === 3) this.warn('piano', end, 4.4, 1.1, reach > 9 ? 240 : 100, id);
    if (k === 4) this.warn('freeze', end, 4, 0.5, 50, id);
    if (k === 5) {
      for (const c of g.clowns)
        if (c.pos.distanceTo(end) < 9) c.kick.add(end.clone().sub(c.pos).multiplyScalar(2));
      this.warn('implosion', end, 5, 1, 115, id);
    }
    if (k === 6 && t > (u.bench || 0)) {
      u.bench = t + 4;
      for (let j = -1; j <= 1; j++)
        this.object(
          'clone',
          o
            .clone()
            .setY(0)
            .add(point(j, 0, 0)),
          id,
          5,
        );
    }
    if (k === 7) this.warn('freeze', end, 6, 0.8, 38, id);
    if (k === 8) this.signal('heal', { n: 6 });
    if (k === 10)
      for (let j = -1; j <= 1; j++)
        this.warn('pop', end.clone().add(point(j * 2, 0, 0)), 2, 0.4 + Math.abs(j) * 0.2, 43, id);
    if (k === 12) this.warn(['fridge', 'pop', 'piano'][Math.floor(t * 5) % 3], end, 3.3, 0.7, 78, id);
    if (k === 14 && targets.length) this.object('wall', end.clone().setY(0), id, 3);
    if (k === 15) this.object(targets.length ? 'clone' : 'pad', end.clone().setY(0), id, 4);
    if (k === 16) this.signal('flash', { pos: end.toArray(), r: 4, color: '#ffde37' });
    const hits = [11, 16].includes(k)
      ? this.target(id, o, d, Math.min(stop, 12), 4)
      : targets.slice(0, k === 6 ? 4 : 1);
    for (const { c } of hits) {
      const bonus = perk === 1 ? 2 : perk === 10 ? 1 + m.list.length * 0.25 : 1;
      const strength = k === 11 ? 32 : k === 0 ? 16 : 7;
      const kick = d
        .clone()
        .multiplyScalar(strength)
        .setY(k === 0 ? 19 : k === 16 ? 13 : 4);
      this.hit(
        c,
        id,
        i,
        (60 + power * 0.25 + (k === 13 && c.wall ? 120 : 0)) * bonus,
        kick,
        [1, 4, 7].includes(k) ? 1.5 : 0,
      );
      if (k === 9 && c.type && c.type !== 'boss' && !c.split && g.clowns.length < 22) {
        c.split = true;
        c.hp *= 0.5;
        const copy = g.spawn('walker', c.pos.clone().add(point(1, 0, 0)));
        if (copy) {
          copy.split = true;
          copy.hp *= 0.5;
        }
      }
      if (k === 13 && c.type) {
        c.wall = 0;
        c.cracked = true;
        u.cash += 3;
      }
      if (k === 1) this.signal('heal', { to: id, n: 9 });
      const victim = c === g.player ? m.id : c.id;
      if (r === 85 && q.owner === victim) {
        q.owner = -1;
        this.nextRing();
      }
    }
    return true;
  },
  chaosEnemy(c, id, p, boss, dist) {
    const { s, t, g, m } = this,
      q = s.why,
      u = m.s.players[id],
      at = p.pos;
    if (this.mode >= 159) return this.comicEnemy(c, id, p, boss, dist);
    const impact = (extra) => m.emit('impact', { to: id, d: 0, ...extra });
    if (!boss) {
      if (t < c.next || dist > 14 || c.stun > 0) return;
      c.next = t + 5 + (c.variant % 3);
      const n = (c.variant - 30 + this.mode) % 15;
      c.d.name = mutants[n];
      if (n === 0 && g.clowns.length < 14) g.spawn('runner', c.pos.clone());
      if (n === 1) impact({ kick: [0, 10, 0], snare: 0.9 });
      if (n === 2) {
        const index = s.objects.findIndex((o) => o.kind === 'wall');
        if (index >= 0) s.objects.splice(index, 1);
      }
      if (n === 3) for (const x of g.clowns) x.kick.add(at.clone().sub(x.pos).normalize().multiplyScalar(4));
      if (n === 4) this.warn('pop', at, 3, 1, 15);
      if (n === 5) m.emit('warp', { to: id, at: [-at.x, 1, -at.z] });
      if (n === 6) c.pos.copy(at).add(point(1, 1, -2));
      if (n === 7) u.mute = t + 1;
      if (n === 8) this.signal('turn', { to: id });
      if (n === 9) c.kick.add(at.clone().sub(c.pos).normalize().multiplyScalar(19));
      if (n === 10) {
        if (q.beat % 2) this.signal('heal', { to: id, n: 8 });
        else impact({ d: 9 });
      }
      if (n === 11) c.hp = Math.min(c.max * 1.4, c.hp + 18);
      if (n === 12) for (const x of g.clowns) if (!x.dead && x !== c) x.hp = Math.min(x.max, x.hp + 9);
      if (n === 13) for (const x of g.clowns) if (x.pos.distanceTo(c.pos) < 4) x.wall = 40;
      if (n === 14) this.object('wall', at.clone(), id, 3);
      return;
    }
    const phase = +(c.hp < c.max * 0.68) + +(c.hp < c.max * 0.32);
    if (s.phase !== phase) {
      s.phase = phase;
      s.armor = 2;
      this.say(this.chiefName(), 'Phase ' + (phase + 1));
      this.signal('radio', { i: 16 + (q.chief % 20) });
    }
    if (t < s.attack) return;
    s.attack = t + 4.4 - phase * 0.8;
    const n = q.chief;
    const strike = (kind, x, z, r, wait = 1.25, power = 24) =>
      this.warn(kind, at.clone().add(point(x, 0, z)), r, wait, power + phase * 4);
    if (n === 0) {
      u.cash = Math.max(0, u.cash - 25);
      for (let j = -phase; j <= phase; j++) strike('fridge', j * 3, 0, 3, 1.25 + 0.18 * j);
    }
    if (n === 1) {
      c.kick.add(at.clone().sub(c.pos).normalize().multiplyScalar(26));
      strike('freeze', 0, 0, 4);
      if (phase) g.spawn('runner', c.pos.clone());
    }
    if (n === 2) {
      strike('piano', 0, 0, 4);
      if (s.objects.length) {
        s.objects.shift();
        c.hp = Math.min(c.max, c.hp + 25);
      }
    }
    if (n === 3) {
      this.signal('lift', { v: 13 });
      strike('pop', 0, 0, 6 + phase, 2, 42);
    }
    if (n === 4) {
      impact({ snare: 1.2 });
      for (let j = -2; j <= 2; j++) strike('audit', j * 2, 2, 2, 1.6);
    }
    if (n === 5) {
      for (let j = 0; j <= phase && g.clowns.length < 18; j++)
        g.spawn('runner', c.pos.clone().add(point(j, 0, 1)));
      strike('pop', 0, 0, 3);
    }
    if (n === 6) {
      if (u.cash >= 30) u.cash -= 30;
      else this.signal('lift', { to: id, v: 19 });
      strike('implosion', 0, 0, 5, 1.9);
    }
    if (n === 7) {
      this.signal('turn', { to: id });
      for (let j = -1; j <= 1; j++) strike('needle', j * 3, j * 3, 2.5);
    }
    if (n === 8) for (let j = -3; j <= 3; j++) strike('pop', j * 2, Math.sin(j + t) * 2, 2.2, 1.3 + j * 0.14);
    if (n === 9) {
      u.mute = t + 2;
      strike('audit', 0, 0, 4);
      this.object('fence', at.clone(), id, 4);
    }
    if (n === 10) for (const [, a] of m.list) this.warn('piano', a.pos, 4, 1.4, 35);
    if (n === 11) {
      for (let j = 0; j < 6; j++) strike('freeze', 0, j * 2 - 5, 2, 0.9 + j * 0.18);
      if (phase === 2) this.signal('turn');
    }
    if (n === 12) {
      this.pressWhy(id);
      strike('implosion', 0, 0, 5);
    }
  },
};
