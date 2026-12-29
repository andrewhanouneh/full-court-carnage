import { shootStore } from './spinner.js';
import { challenge } from './appealPlus.js';
import { Vector3 as V } from 'three';
import { attacks, strains, guns } from './complaintData.js';
export const ComplaintFight = {
  comicFire(id, arm, o, d, stop, targets) {
    const { g, m, t, s } = this,
      q = s.why,
      u = m.s.players[id],
      k = u.gun === 0 ? 1 + Math.floor(Math.random() * 14) : u.gun;
    const at = targets[0]?.aim || o.clone().addScaledVector(d, Math.min(stop, 16));
    u.disguise = 0;
    q.shots++;
    if (shootStore(this, id, o, d, targets[0]?.aim?.distanceTo(o) ?? stop)) return;
    if (o.y > 4) q.training[0]++;
    if ([1, 7, 14].includes(k)) q.training[1]++;
    if (s.seats.includes(id)) q.training[2]++;
    this.signal('bullet', {
      i: [0, 3, 4, 12, 9, 15, 10, 2, 11, 14, 6, 0, 7, 16, 18][k],
      a: o.toArray(),
      b: at.toArray(),
    });
    const hazard = (kind, r, delay, damage) => this.warn(kind, at.clone(), r, delay, damage, id);
    if (k === 1) {
      hazard('fridge', 4.5, 1.1, 230);
      this.object('wall', at.clone().setY(0), id, 6);
    }
    if (k === 4) {
      if (u.sucked) {
        this.reinforce('walker', at);
        hazard('pop', 3, 0.6, 220);
        u.sucked = false;
      } else
        for (const c of g.clowns)
          if (!c.dead && c.pos.distanceTo(o) < 13) {
            c.kick.add(o.clone().sub(c.pos).normalize().multiplyScalar(26));
            u.sucked = true;
          }
    }
    if (k === 7) for (let j = 0; j < 3; j++) hazard('pop', 3, 0.4 + j * 0.5, 55);
    if (k === 8) {
      for (const c of g.clowns) {
        const v = c.pos.clone().sub(at);
        if (v.length() < 9) c.kick.add(new V(-v.z, 1, v.x).normalize().multiplyScalar(33));
      }
      this.object('hoop', at.clone().setY(0), id, 5);
    }
    if (k === 9) this.object('pad', at.clone().setY(0), id, 6);
    if (k === 10)
      for (let i = -1; i <= 1; i++)
        this.warn('pop', at.clone().add(new V(i * 2, 0, 0)), 2, 0.4 + 0.2 * i, 70, id);
    if (k === 13) this.object('clone', at.clone().setY(0), id, 10);
    if (k === 14) {
      hazard('implosion', 6, 1, 200);
      for (const c of g.clowns)
        if (c.pos.distanceTo(at) < 10) c.kick.add(at.clone().sub(c.pos).multiplyScalar(3));
    }
    const active = (n) => u.comboAt > t && u.genes.includes(n);
    if (active(3)) hazard('pop', 3, 0.7, 90);
    if (active(6)) this.object('clone', o.clone().setY(0), id, 4);
    if (active(7)) hazard('implosion', 4, 0.5, 70);
    if (active(8)) hazard('freeze', 5, 0.6, 45);
    if (active(1))
      for (const c of [...g.clowns])
        if (c.pos.distanceTo(at) < 4) this.hit(c, id, arm, 45, new V(0, 3, 0), 0.6);
    if (active(2))
      for (const car of q.fleet)
        if (car.driver === id) {
          const e = this.engines[q.fleet.indexOf(car)];
          if (e) {
            e.vx += d.x * 10;
            e.vz += d.z * 10;
          }
        }
    const hits =
      k === 11 || active(4)
        ? this.target(id, o, d, Math.min(stop, 14), 4)
        : targets.slice(0, k === 10 ? 4 : 1);
    for (const { c } of hits) {
      if (k === 2) u.cash += 12;
      if (k === 6 && c.type && c.type !== 'boss') c.hp = Math.min(18, c.hp);
      if (k === 12 && c.type) c.next = t + 7;
      const power =
        (k === 3 ? Math.min(330, 65 + t * 2) : [1, 14].includes(k) ? 56 : 105) * (active(4) ? 1.6 : 1);
      this.hit(
        c,
        id,
        arm,
        power,
        d
          .clone()
          .multiplyScalar([5, 11].includes(k) ? 35 : 7)
          .setY(k === 9 ? 26 : 4),
        k === 5 || k === 12 ? 2.3 : 0,
      );
      if (c.type && k === 5) c.stun = 3;
    }
    if (k === 13) {
      const target = g.clowns
        .filter((c) => !c.dead)
        .sort((a, b) => a.pos.distanceTo(at) - b.pos.distanceTo(at))[0];
      if (target) this.hit(target, id, arm, 125, new V(0, 12, 0), 1);
    }
    return true;
  },
  comicEnemy(c, id, p, boss, dist) {
    const { s, m, g, t } = this,
      q = s.why,
      u = m.s.players[id],
      at = p.pos;
    const impact = (kick, d = 0, snare = 0) => m.emit('impact', { to: id, d, kick, snare });
    if (!boss) {
      const n = (c.occupation = (c.variant - 30 + this.mode) % 15);
      if (t < c.next || dist > 16 || c.stun > 0) return;
      c.next = t + 5 + (n % 4);
      const mob = g.clowns.filter((x) => x !== c && !x.dead);
      const chase = (x, speed) => x.kick.add(at.clone().sub(x.pos).normalize().multiplyScalar(speed));
      if (q.elite === 1) c.kick.y += 12;
      if (q.elite === 2) c.wall = 55;
      if (q.elite === 3 && s.seats.includes(id)) this.object('wall', at.clone(), id, 4);
      if (n === 0) for (const x of mob) chase(x, 8);
      if (n === 1) {
        u.cash = Math.max(0, u.cash - 22);
        u.mute = t + 0.65;
      }
      if (n === 2) for (const x of mob.slice(0, 6)) x.hp = Math.min(x.max * 1.25, x.hp + 18);
      if (n === 3) {
        chase(c, 22);
        this.warn('fridge', at, 2.7, 1, 15);
      }
      if (n === 4) this.object(q.beat % 2 ? 'wall' : 'pad', c.pos.clone(), id, 8);
      if (n === 5) {
        impact([0, 7, 0], 4, 0.8);
        this.object('fence', at.clone(), id, 4);
      }
      if (n === 6) this.signal('turn', { to: id });
      if (n === 7)
        for (const x of mob) {
          chase(x, 12);
          x.kick.y += 9;
        }
      if (n === 8) this.reinforce('runner', at);
      if (n === 9) this.reinforce('crawler', c.pos);
      if (n === 10) for (const x of mob.slice(0, 1)) x.wall = 60;
      if (n === 11) this.warn('pop', at, 4, 1, 18);
      if (n === 12)
        for (const x of mob.slice(0, 3)) {
          x.kick.y += 10;
          x.hp = Math.min(x.hp + 25, x.max * 1.4);
        }
      if (n === 13 && mob[0]) {
        mob[0].pos.copy(c.pos);
        chase(mob[0], 32);
        mob[0].kick.y += 9;
      }
      if (n === 14) u.mute = t + 1.5;
      q.beat++;
      return;
    }
    const phase = +(c.hp < c.max * 0.68) + +(c.hp < c.max * 0.33);
    if (s.phase !== phase) {
      s.phase = phase;
      s.armor = 2;
      this.headline(this.chiefName() + ' • phase ' + (phase + 1), 'Sports');
    }
    if (t < s.attack) return;
    s.attack = t + 5 - phase;
    const strike = (kind, x, z, r = 3, wait = 1.25) =>
      this.warn(kind, at.clone().add(new V(x, 0, z)), r, wait, 22 + phase * 5);
    this.headline(attacks[q.chief], 'News');
    switch (q.chief) {
      case 0:
        q.quizEnd = t + 4;
        this.markGoal();
        strike('fridge', 0, 0);
        if (phase && q.game === 21) challenge(this, id, true);
        break;
      case 1:
        u.cash = Math.max(0, u.cash - 30);
        for (let x = -1; x <= 1; x++) {
          strike('fridge', 4 * x, 0, 3, 1.1 + x * 0.3);
          this.object('wall', at.clone().add(new V(x * 3, 0, -3)), id, 5);
        }
        break;
      case 2:
        for (const [i, a] of m.list) {
          const v = m.s.players[i],
            back = v.monday;
          v.monday = a.pos.toArray();
          if (this.filmStrip?.[i]?.length > 4) v.rewind = { frames: this.filmStrip[i].slice(), end: t + 1.4 };
          else if (back) m.emit('warp', { to: i, at: back });
          this.reinforce('runner', a.pos);
        }
        break;
      case 3:
        impact([10, 19, -11]);
        for (let j = 0; j < 4; j++)
          strike('pop', Math.sin(t + j) * 4, Math.cos(t + j) * 4, 3, 0.9 + j * 0.25);
        break;
      case 4:
        u.mute = t + 2;
        impact([0, 4, 0], 6, 1.2);
        if (phase) m.emit('warp', { to: id, at: [-at.x, 2, -at.z] });
        strike('freeze', 0, 0);
        break;
      case 5:
        u.gun = (u.gun + 5) % 15;
        this.object('fence', at.clone(), id, 5);
        if (q.game === 21) challenge(this, id, false);
        q.glitch = t + 3;
        strike('piano', 0, 0, 5);
        break;
      case 6:
        for (const [i, a] of m.list) {
          this.warn('implosion', a.pos, 5, 1.4, 32);
          this.signal('lift', { to: i, v: 14 });
        }
        c.kick.add(at.clone().sub(c.pos).normalize().multiplyScalar(25));
        if (phase === 2) this.reinforce('brute', at);
    }
  },
};
