import { Vector3 as V } from 'three';
import { arms, raids, mutations, disasters, campaign } from './leagueData.js';
const dir = (p) =>
  new V(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch));
const colors = ['#fc4', '#57ffd7', '#f65', '#aa79ff'];
export const Combat = {
  send(key) {
    const data = {
      t: 'bonus',
      op: 'league',
      key,
      arm: this.arm,
      rank: Math.min(5, Math.floor((this.stats.master[this.arm] || 0) / 10)),
    };
    if (this.m.host) this.action(this.m.id, data);
    else this.g.net.send(data);
  },
  action(id, { key, arm, rank }) {
    const { m, g, s, t } = this,
      p = this.who(id),
      u = m.s.players[id];
    if (
      !m.host ||
      !u ||
      !p ||
      !Number.isInteger(key) ||
      key < 0 ||
      key > (this.mode >= 85 ? 15 : 14) ||
      !Number.isInteger(arm) ||
      !arms[arm] ||
      t < (u.actionAt || 0)
    )
      return;
    if (key === 15) {
      if (s.why.loads && s.seats.includes(id)) {
        if (t >= (u.hitchAt || 0)) {
          u.hitchAt = t + 0.35;
          this.hitch(id);
        }
        return;
      }
      if (u.exam?.until > t) {
        u.exam.pick = (u.exam.pick + 1) % 3;
        return;
      }
      if (this.mode === 170 && u.disguise) {
        u.disguise = (u.disguise % 6) + 1;
        return;
      }
      if (this.mode === 172 && id === s.why.intern) {
        u.intern = (u.intern + 1) % 12;
        return;
      }
      u.gun = (u.gun + 1) % (this.mode >= 159 ? 15 : 17);
      u.actionAt = t + 0.12;
      return;
    }
    if (key === 13) {
      if (!this.c.rate && this.mode !== 13) {
        this.say('Disasters off', 'Enable chaos in setup');
        return;
      }
      u.actionAt = t + 0.5;
      s.votes[id] = arm % 14;
      if (this.mode === 13) this.nextChaos = Math.min(this.nextChaos, t + 3);
      this.say('Crowd vote • ' + Object.keys(s.votes).length, disasters[arm % 14]);
      return;
    }
    if (key === 12) {
      if (this.mode === 6) u.cash = Math.max(0, u.cash - 3);
      return;
    }
    if (this.mode === 154 && p.hp <= 0) {
      if (key === 8 && t >= (u.haunt || 0) && g.clowns.length < 25 && !s.why.clear) {
        u.haunt = t + 6;
        s.why.recruits++;
        g.spawn('runner', p.pos.clone().add(new V(1, 0, 1)));
        this.say('New recruit', 'Courtesy of P' + (id + 1));
      }
      return;
    }
    if (this.mode >= 159 && s.why.game === 18 && key === 8 && (p.hp <= 0 || u.recruited))
      return this.sendHorde(id);
    if (p.hp <= 0) {
      if (m.z && t >= (u.ghost || 0)) {
        u.ghost = t + 3;
        m.wild.trigger(id % 2);
        this.object('ghost', p.pos, id, 3);
      }
      return;
    }
    u.actionAt = t + 0.1;
    if (key === 14) return this.special(id);
    if (key === 11) {
      if (u.mute > t) return;
      if (t < (u.gunAt || 0) || (this.mode === 4 && id === 0)) return;
      const seat = s.why?.fleet ? -1 : s.seats.indexOf(id);
      if (seat === 3) {
        u.gunAt = t + 0.35;
        s.hp = Math.min(500, s.hp + 18);
        return;
      }
      const gun = this.mode === 6 && u.cash <= 0 ? 18 : seat === 2 ? 6 : seat === 1 ? 0 : arm;
      u.gunAt =
        this.mode >= 85
          ? t + ([2, 3, 6, 10, 15].includes(u.gun) ? 0.68 : 0.28)
          : t +
            [
              0.8, 0.66, 1.5, 0.85, 0.55, 1.25, 0.1, 0.55, 0.7, 0.5, 0.9, 1.35, 0.75, 0.67, 0.45, 1.25, 0.35,
              0.65, 0.45, 2.6,
            ][gun];
      if (this.mode === 6) u.cash = Math.max(0, u.cash - 5);
      this.fire(id, gun, Number.isInteger(rank) ? Math.min(5, Math.max(0, rank)) : 0);
      if (u.fused != null && u.fused !== gun && this.mode !== 6) this.fire(id, u.fused, 0);
      if (this.has(1, u) && this.mode !== 6) {
        this.fire(id, 6, 0);
        this.fire(id, 16, 0);
      }
      return;
    }
    const car = new V(...s.ride);
    if (key === 0 && s.why?.fleet) return this.boardFleet(id);
    if (key === 0) {
      if (s.seats.includes(id)) {
        s.seats = s.seats.filter((k) => k !== id);
        return;
      }
      if (s.hp > 0 && p.pos.distanceTo(car) < 5 && s.seats.length < 4) s.seats.push(id);
      else
        this.say('Boarding zone', 'Approach the team vehicle • ' + Math.round(p.pos.distanceTo(car)) + ' m');
      return;
    }
    if (key === 7) {
      if (!s.found && p.pos.distanceTo(this.rescue.position) < 3) {
        s.rescued++;
        s.found = true;
        u.cash += 80;
        this.say(
          'Survivor rescued',
          ['Medic • healing pulse', 'Engineer • +100 hull', 'Guard • turret'][s.rescued % 3],
        );
        if (s.rescued % 3 === 1) s.hp = Math.min(500, s.hp + 100);
        if (s.rescued % 3 === 2) this.object('turret', p.pos, id, 80);
        this.signal('heal', { n: 35 });
      } else if (p.pos.distanceTo(car) < 5 && u.cash >= 10) {
        s.hp = Math.min(500, s.hp + 85);
        u.cash -= 10;
      } else this.say('Rescue', 'Stand beside the gold cross or repair near the vehicle');
      return;
    }
    if (key === 8) {
      if (this.mode >= 17) this.whyAct(id, arm);
      else this.ability(id, arm);
      return;
    }
    const cost = [0, 20, 60, 40, 25, 35, 60, 0, 0, 45, 50][key];
    if (u.cash < cost) return;
    const pos = p.pos.clone().addScaledVector(dir(p).setY(0).normalize(), 2.8);
    m.g.arena.terrain.plan.confine(pos, null, 1);
    if (key === 9 && p.pos.distanceTo(this.vendor.position) > 4) {
      this.say('Black market', 'Look for the striped tail at the blue baseline');
      return;
    }
    if (key === 10) {
      const b = m.wild.blocks
        .filter((b) => !m.wild.alive(b))
        .sort((a, b) => a.box.distanceToPoint(pos) - b.box.distanceToPoint(pos))[0];
      if (this.restore(p.pos)) this.say('Open for business', 'Tower restored');
      else if (b) m.s.structure[b.id] = b.hp;
      else if (s.broken.length) {
        const k = s.broken.pop();
        s.pillars[k] = 110;
      } else return;
    }
    s.spent = true;
    u.cash -= cost;
    if (key < 5) this.object(['', 'wall', 'turret', 'fence', 'pad'][key], pos, id, 120);
    if (key === 5 || key === 9) {
      const choice = key === 9 ? Math.floor(Math.random() * 18) : arm % 18;
      if (!u.boost.includes(choice)) {
        u.boost.push(choice);
        if (u.boost.length > 6) u.boost.shift();
        if (choice === 13) u.loan = t + 10;
        if ((choice === 3 && u.boost.includes(5)) || (choice === 5 && u.boost.includes(3)))
          this.signal('lift', { v: 24, to: id });
        if (choice === 6 || choice === 16) for (let k = 0; k < 5; k++) this.object('clone', p.pos, id, 25);
        this.say('Mutation', mutations[choice]);
      } else {
        u.cash += cost;
        this.say('Already active', 'J cycles mutation choices');
      }
    }
    if (key === 6) {
      u.fused = arm;
      this.say('Fused', arms[arm] + ' • J picks the other half');
    }
  },
  target(id, pos, d, range, width) {
    const { m, g } = this,
      targets = [];
    for (const c of [...g.clowns, ...(m.pvp ? m.list.filter(([k]) => k !== id).map(([, a]) => a) : [])]) {
      if (c.dead || c.hp <= 0) continue;
      const aim = c.pos.clone().add(new V(0, c.type === 'boss' ? 1.9 : 1, 0)),
        delta = aim.clone().sub(pos),
        l = delta.dot(d);
      if (
        l < -0.1 ||
        l > range ||
        delta.addScaledVector(d, -l).length() > width + (c.type === 'boss' ? 1.7 : 0.65)
      )
        continue;
      targets.push({ c, aim, l });
    }
    return targets.sort((a, b) => a.l - b.l);
  },
  hit(c, id, i, dmg, velocity, stun = 0) {
    const m = this.m;
    if (c.type) {
      c.kick.add(velocity);
      c.yv = Math.max(c.yv, velocity.y);
      c.stun = Math.max(c.stun || 0, stun);
      this.g.damage(c, dmg, { by: id, leagueArm: i, label: arms[i] || 'League', at: c.pos });
    } else {
      const to = c === this.g.player ? m.id : c.id,
        u = m.s.players[to];
      if (!u) return;
      if (u.catch > this.t) {
        u.catch = 0;
        u.copy = i;
        m.emit('impact', { to: id, by: to, d: 30, kick: velocity.negate().toArray() });
        return;
      }
      u.copy = i;
      m.emit('impact', { to, by: id, d: Math.min(70, dmg * 0.52), kick: velocity.toArray(), snare: stun });
    }
  },
  fire(id, i, rank) {
    const { m, g, t, s } = this,
      p = this.who(id),
      u = m.s.players[id];
    if (i === 14) i = u.copy != null && u.copy !== 14 ? u.copy : 0;
    const o = p.pos.clone().add(new V(0, 1.45, 0)),
      d = dir(p),
      r = [9, 18].includes(i) ? 5 : i === 1 ? 14 : 65;
    const power =
      [136, 52, 185, 65, 68, 23, 24, 80, 46, 50, 90, 99, 38, 65, 55, 225, 65, 68, 55, 335][i] *
      (1 + rank * 0.13 + this.stats.skills[0] * 0.04);
    const stop = m.wild.strike(o, d, r, power),
      targets = this.target(id, o, d, stop + 0.3, [1, 5, 7, 17].includes(i) ? 4 : 0.46);
    if (this.mode >= 85 && this.chaosFire(id, i, o, d, stop, targets, power)) return;
    const end = targets[0]?.aim || o.clone().addScaledVector(d, Math.min(stop, 14));
    if (this.mode >= 65 && this.cityLots) this.hitLot(o, d, targets[0]?.aim.distanceTo(o) ?? stop, power, id);
    this.signal('bullet', {
      i,
      a: o.clone().addScaledVector(d, 0.88).toArray(),
      b: end.toArray(),
      chicken: s.event === 6 && s.until > t,
    });
    if ([2, 15].includes(i)) {
      this.warn(i === 2 ? 'fridge' : 'piano', end, 3.5, 0.8, power, id);
      return;
    }
    if (i === 3) {
      g.arena.terrain.plan.confine(end, null, 1);
      end.y = g.arena.terrain.height(end.x, end.z);
      this.object('hoop', end, id, 18);
      return;
    }
    if (i === 4) this.object('granny', end, id, 6);
    if (i === 11) {
      this.object('hole', end, id, 3);
      this.warn('implosion', end, 5, 2.75, power, id);
      return;
    }
    if (i === 17) this.object('blender', end, id, 4);
    if (i === 13) {
      m.emit('impact', { to: id, kick: d.clone().multiplyScalar(24).setY(11).toArray() });
      u.cash += 5;
    }
    if (i === 5) this.signal('voice', { i });
    if (i === 10)
      for (const off of [-0.22, 0.22]) {
        const v = d.clone().applyAxisAngle(new V(0, 1, 0), off);
        m.emit('shot', { i: 2, a: o.toArray(), b: o.clone().addScaledVector(v, 18).toArray() });
        const a = this.target(id, o, v, 18, 0.6)[0];
        if (a) this.hit(a.c, id, i, 40, v.multiplyScalar(8));
      }
    if (i === 8 && targets.length > 1) this.link = [targets[0].c, targets[1].c, t + 4];
    if (i === 7) this.object('wreck', end, id, 3);
    if (i === 1 && this.has(10, u))
      for (const c of targets.slice(0, 4)) if (c.c.type !== 'boss') this.object('clone', end, id, 8);
    if (i === 10 && this.has(1, u))
      for (let j = 0; j < 3; j++)
        this.warn('shrapnel', end.clone().add(new V(j * 2 - 2, 0, 0)), 2, 0.4 + j * 0.25, 42, id);
    if (this.has(11, u) || (s.event === 6 && s.until > t)) this.warn('pop', end, 2.6, 0.4, 45, id);
    if (this.has(10, u) && u.pocket) {
      this.object('clone', end, id, 18);
      u.pocket = false;
    }
    for (const { c } of targets.slice(0, [0, 1, 5, 7, 8, 17].includes(i) ? 10 : 1)) {
      if (i === 12 || i === 1 || i === 7) {
        const at = p.pos.clone().addScaledVector(d, 2);
        if (c.type) c.pos.copy(at);
        else m.emit('warp', { to: c === g.player ? m.id : c.id, at: at.toArray() });
      }
      if (i === 19 && c.type && c.type !== 'boss') c.pos.y = 16;
      if (this.has(10, u) && c.type && !c.dead && c.type !== 'boss') {
        u.pocket = true;
        c.stun = 3;
        c.pos.y = 10;
      }
      if (i === 18) u.chairs = (u.chairs || 0) + 1;
      this.hit(
        c,
        id,
        i,
        power + (i === 18 ? Math.min(120, u.chairs * 10) : 0),
        d
          .clone()
          .multiplyScalar(i === 9 ? 48 : i === 0 ? 19 : 7)
          .setY(i === 9 ? 16 : 4),
        i === 5 ? 3 : i === 19 ? 2 : 0,
      );
    }
    if (this.has(14, u)) {
      g.ball.vel.copy(d).multiplyScalar(46);
      if (g.ball.state === 'free') g.ball.pos.copy(o);
    }
    if (this.has(4, u) && targets.length) u.cash += 3;
    if (this.has(12, u)) this.signal('voice', { i: 4 });
  },
  warn(kind, pos, r, wait, dmg, id = -1) {
    const s = this.s;
    if (s.alerts.length > 30) return;
    s.alerts.push({
      id: ++s.tracker,
      kind,
      x: pos.x,
      z: pos.z,
      y: Math.max(0, pos.y - 1),
      r,
      at: this.t + wait,
      wait,
      dmg,
      by: id,
    });
  },
  mobTick(dt) {
    const { m, g, s, t } = this;
    for (const c of [...g.clowns]) {
      if (!c.lgModel || c.dead) continue;
      const b = c.variant >= 200,
        i = c.variant - (b ? 200 : 30);
      if (b) c.lgModel.tick(t, Math.max(0, 1 - Math.abs(s.attack - t)), s.phase);
      else c.lgModel.tick(t, c.stun > 0 ? 0 : 1);
      if (!m.host) continue;
      const target = m.list
        .filter(([, p]) => p.hp > 0)
        .sort((a, b) => a[1].pos.distanceTo(c.pos) - b[1].pos.distanceTo(c.pos))[0];
      if (!target) continue;
      const [id, p] = target,
        dist = p.pos.distanceTo(c.pos),
        u = m.s.players[id];
      if (this.mode >= 85) {
        this.chaosEnemy(c, id, p, b, dist);
        continue;
      }
      if (b) {
        const phase = c.hp < c.max * 0.32 ? 2 : c.hp < c.max * 0.68 ? 1 : 0;
        if (s.phase !== phase) {
          s.phase = phase;
          this.signal('line', { i, phase });
          s.armor = 2;
          this.say(raids[i], 'Phase ' + (phase + 1) + ' • Armor recharging');
          c.c.scale = i === 3 ? 2.15 - phase * 0.45 : 2.15 + phase * 0.13;
        }
        if (t < s.attack) continue;
        s.attack = t + (4.6 - phase * 0.7) * (this.mode === 62 && this.c.work[8] === 1 ? 0.6 : 1);
        if (i >= 24) {
          this.catastrophe(i, c, id, p, phase);
          continue;
        }
        if (i >= 12) {
          this.issue(i - 12, c, id, p, phase);
          continue;
        }
        const kind = [
          'slipper',
          'crowd',
          'tax',
          'nest',
          'gravity',
          'gravy',
          'freeze',
          'rewind',
          'rider',
          'flush',
          'delete',
          'wheel',
        ][i];
        const n = [3, 6, 2, 2, 5, 4, 3, 1, 4, 5, 2, 7][i] + phase;
        for (let k = 0; k < n; k++) {
          const x = p.pos.clone(),
            a = (k * 6.28) / n;
          if (k) {
            if (i === 0 || i === 8) x.x += (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2.8;
            else if (i === 5 || i === 6) x.z += (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 3;
            else if (i === 1 || i === 11) x.lerp(c.pos, k / n);
            else x.add(new V(Math.cos(a) * (i === 4 ? 7 : 4), 0, Math.sin(a) * (i === 4 ? 7 : 4)));
          }
          this.warn(kind, x, i === 7 ? 5 : 2.7, 1 + k * 0.17, 14 + phase * 4);
        }
        if (i === 5)
          for (const [key, a] of m.list) if (a.ground !== false) m.emit('impact', { to: key, snare: 1.6 });
        if (i === 6)
          for (const [key, a] of m.list)
            if (a.pos.distanceTo(c.pos) < 7) m.emit('impact', { to: key, lock: 1.3 });
        if (i === 8) c.kick.add(p.pos.clone().sub(c.pos).normalize().multiplyScalar(32));
        if (i === 11) {
          c.yv = 10;
          c.kick.add(p.pos.clone().sub(c.pos).normalize().multiplyScalar(14));
        }
        if (i === 2) u.cash = Math.max(0, u.cash - 12);
        if ([1, 3, 8].includes(i) && g.clowns.length < 14) g.spawn('walker', c.pos.clone());
        if (i === 4 || i === 9)
          for (const [key, a] of m.list)
            m.emit('impact', {
              to: key,
              kick: c.pos.clone().sub(a.pos).normalize().multiplyScalar(14).setY(6).toArray(),
            });
        if (i === 7 && this.past) m.emit('warp', { to: id, at: this.past });
        if (i === 10) this.breakFloor();
        if (i === 0 && phase === 2 && !s.toss) {
          s.toss = true;
          this.warn('fridge', p.pos, 4, 1.4, 35);
          if (s.alerts.length) s.alerts.at(-1).launch = c.pos.toArray();
        }
        if (i === 11) m.wild.trigger(phase % 2);
        this.past = p.pos.toArray();
        continue;
      }
      if (t < c.next) continue;
      c.next = t + 3.2;
      if (i === 0 && c.faked && dist < 4) m.emit('impact', { to: id, snare: 2 });
      if (i === 1 && dir(p).dot(c.pos.clone().sub(p.pos)) < 0) c.pos.lerp(p.pos, 0.55);
      if (i === 2 && !c.disguised) {
        c.speed *= 1.55;
        c.disguised = true;
      }
      if (i === 3 && dist < 5) m.emit('impact', { to: id, kick: [9, 10, 7] });
      if (i === 4) this.warn('pass', p.pos, 2.7, 1.1, 17);
      if (i === 5) {
        for (const x of g.clowns) x.stun = 0;
        this.signal('voice', { i: 7 });
      }
      if (i === 6 && dist < 3) {
        u.cash = Math.max(0, u.cash - 25);
        u.mute = t + 3;
      }
      if (i === 7 && dist < 8) m.emit('impact', { to: id, lock: 1.3 });
      if (i === 8) c.kick.add(p.pos.clone().sub(c.pos).normalize().multiplyScalar(20));
      if (i === 9 && g.ball.pos.distanceTo(c.pos) < 3) {
        c.cracked = true;
        c.wall = 0;
      }
      if (i === 10 && dist < 5 && !c.taxed) {
        u.cash = Math.floor(u.cash / 2);
        c.taxed = true;
        m.emit('impact', { to: id, kick: [14, 8, 4] });
      }
      if (i === 11) for (const x of g.clowns) if (x.type !== 'boss') x.hp = Math.min(x.max, x.hp + 10);
    }
    if (!m.host) return;
    if (this.link) {
      const [a, b, until] = this.link;
      if (t > until || a.dead || b.dead) this.link = null;
      else if (a.type && b.type) {
        const v = a.pos
          .clone()
          .sub(b.pos)
          .multiplyScalar(dt * 12);
        a.kick.sub(v);
        b.kick.add(v);
      }
    }
    for (const h of [...s.alerts]) {
      if (t < h.at) continue;
      s.alerts.splice(s.alerts.indexOf(h), 1);
      const point = new V(h.x, h.y, h.z);
      m.emit('blast', { at: point.toArray(), r: h.r });
      m.wild.explode(point, h.r, h.dmg);
      for (const [id, p] of m.list)
        if (p.hp > 0 && p.pos.distanceTo(point) < h.r && (h.by < 0 || (m.pvp && id !== h.by)))
          m.emit('impact', {
            to: id,
            d: h.dmg * (h.by < 0 ? 1 : 0.35),
            kick: [0, 7, 0],
            snare: h.kind === 'freeze' ? 2 : 0,
            by: h.by < 0 ? undefined : h.by,
          });
      if (h.by >= 0)
        for (const c of [...g.clowns])
          if (c.pos.distanceTo(point) < h.r)
            g.damage(c, h.dmg, { by: h.by, label: h.kind, leagueArm: h.kind === 'piano' ? 15 : 2 });
    }
  },
};
