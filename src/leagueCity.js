import { Vector3 as V } from 'three';
import { group, shape, gold, mint, red, black, white, bird } from './tour.js';
import { arms, places, disasters, rides, campaign } from './leagueData.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const City = {
  buildCity() {
    const { world: w, s } = this;
    this.vendor = group(w, -5, 0, -12);
    shape(this.vendor, '#64412e', 0, 1.1, 0, 1, 2, 0.8);
    shape(this.vendor, '#919298', 0, 2.2, 0, 1.2, 0.85, 0.9, 1);
    shape(this.vendor, black, 0, 2.2, 0.38, 1.13, 0.28, 0.22);
    for (const sign of [-1, 1]) {
      shape(this.vendor, mint, sign * 0.29, 2.2, 0.51, 0.12);
      shape(this.vendor, black, sign * 0.34, 2.66, 0, 0.31, 0.41, 0.32, 3);
    }
    for (let i = 0; i < 7; i++)
      shape(this.vendor, i % 2 ? white : black, 0.44 + i * 0.15, 0.3 + i * 0.17, 0, 0.34, 0.32, 0.34, 1);
    this.layers = [];
    const count =
      this.mode >= 65
        ? 0
        : [17, 64].includes(this.mode)
          ? 0
          : [4, 2, 3, 3, 5, 2, 4, 20, 2, 2, 3, 2, 3, 5, 4][s.place];
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI) / 2 + (Math.PI * (s.place % 2)) / 2,
        x = Math.round(6 * Math.cos(a)),
        z = Math.round(6 * Math.sin(a)),
        y = 3.4 + i * (count === 20 ? 2.7 : 3.35);
      const root = group(w, x, y, z);
      shape(root, i % 2 ? '#33274f' : '#273969', 0, -0.16, 0, 6, 0.32, 6);
      for (const k of [-1, 1]) shape(root, gold, k * 2.92, 0, 0, 0.14, 0.08, 6);
      const lift = group(w, x, 0, z);
      shape(lift, mint, 0, 0.07, 0, 2.6, 0.14, 2.6);
      for (const k of [-1, 1]) shape(lift, black, k * 0.43, 0.17, 0, 1, 0.1, 0.28).rotation.y = k * 0.52;
      this.layers.push({ x, z, y, root, lift });
    }
    this.water = shape(
      w,
      [1, 6, 14].includes(s.place) ? '#ff3810' : this.mode === 9 ? '#ffaa16' : '#139edc',
      0,
      -10,
      0,
      this.g.arena.terrain.plan.width * 2,
      0.18,
      2 * Math.max(-this.g.arena.terrain.plan.start, this.g.arena.terrain.plan.end),
    );
    this.light = shape(w, gold, 0, 0.3, 0, 3, 0.45, 3, 2);
    this.light.rotation.x = Math.PI / 2;
    this.light.visible = [4, 13].includes(this.mode);
    this.banner = group(w);
    for (let i = 0; i < 6; i++)
      shape(this.banner, i % 2 ? mint : gold, 0, i * 0.18, 0, 4 - i * 0.4, 0.1, 0.24);
    this.banner.visible = false;
  },
  floor(x, z, y) {
    let top = this.towerFloor(x, z, y);
    if (this.mode >= 65 && this.cityLots)
      for (const a of this.cityLots)
        if (!this.s.why.lost.includes(a.i) && y >= 4.1 && Math.abs(x - a.x) < 4 && Math.abs(z - a.z) < 4)
          top = Math.max(top, 4.5);
    if (
      this.island?.visible &&
      y >= this.island.position.y - 0.3 &&
      Math.abs(x - this.island.position.x) < 2.5 &&
      Math.abs(z - this.island.position.z) < 2.5
    )
      top = Math.max(top, this.island.position.y + 0.17);
    for (const a of this.layers || [])
      if (a.root.visible && y >= a.y - 0.48 && Math.abs(x - a.x) < 3 && Math.abs(z - a.z) < 3)
        top = Math.max(top, a.y);
    return top;
  },
  breakFloor() {
    const { m, s } = this;
    const b = m.wild.blocks.find((o) => m.wild.alive(o) && o.kind === 'span');
    if (b) m.wild.damage(b, 200);
    const k = this.layers.findIndex((a, i) => !s.broken.includes(i));
    if (k >= 0) s.broken.push(k);
  },
  object(kind, pos, id, ttl) {
    const s = this.s;
    if (s.objects.length >= 36) s.objects.shift();
    s.objects.push({
      kind,
      id: ++s.tracker,
      by: id,
      x: pos.x,
      y: Math.max(0, pos.y),
      z: pos.z,
      hp: 120,
      end: this.t + ttl,
    });
  },
  visual(a) {
    const o = group(this.world),
      k = a.kind;
    if (a.at) {
      shape(o, a.by < 0 ? red : mint, 0, 0.13, 0, a.r * 1.8, 0.13, a.r * 1.8, 2).rotation.x = Math.PI * 0.5;
      const drop = group(o);
      shape(
        drop,
        k === 'fridge' ? white : k === 'piano' ? black : a.by < 0 ? red : gold,
        0,
        0,
        0,
        1.9,
        k === 'fridge' ? 3 : 1.3,
        1.5,
        k === 'piano' || k === 'fridge' ? 0 : 1,
      );
      if (k === 'piano')
        for (let j = 0; j < 10; j++) shape(drop, white, j * 0.18 - 0.8, 0, 0.85, 0.15, 0.15, 0.45);
      if (k === 'fridge') shape(drop, black, 0.63, 0.2, 0.77, 0.1, 1, 0.11);
    } else if (k === 'wall' || k === 'fence') {
      for (let i = 0; i < 5; i++)
        shape(
          o,
          k === 'wall' ? '#ac6239' : mint,
          0,
          i * 0.38 + 0.25,
          0,
          3.5,
          k === 'wall' ? 0.35 : 0.1,
          0.35,
        );
      for (const d of [-1, 1]) shape(o, black, d * 1.55, 1, 0, 0.24, 2.2, 0.35);
    } else if (k === 'turret') {
      shape(o, black, 0, 0.64, 0, 1, 1.3, 1);
      shape(o, mint, 0, 1.55, 0, 1.2, 0.74, 0.8);
      shape(o, gold, 0, 1.6, 0.75, 0.32, 0.32, 1.6);
    } else if (k === 'pad') shape(o, mint, 0, 0.15, 0, 2, 0.28, 2);
    else if (k === 'hoop') {
      shape(o, white, 0, 1, 0, 0.18, 2, 0.18);
      shape(o, red, 0, 2, 0.55, 2, 2, 0.15, 2).rotation.x = 1.57;
    } else if (k === 'hole' || k === 'blender' || k === 'wreck') {
      shape(o, k === 'hole' ? black : gold, 0, 1, 0, 1.7, 1.7, 1.7, 1);
      for (let i = 0; i < 8; i++)
        shape(o, i % 2 ? red : white, 2 * Math.sin(i * 0.785), 1, 2 * Math.cos(i * 0.785), 0.7, 0.7, 0.7, 1);
    } else {
      shape(o, k === 'ghost' ? mint : '#7351ad', 0, 0.85, 0, 0.7, 1.24, 0.55);
      shape(o, k === 'granny' ? white : gold, 0, 1.7, 0, 0.78, 0.8, 0.8, 1);
      for (const d of [-1, 1]) shape(o, black, d * 0.17, 1.74, 0.38, 0.12);
    }
    this.models.set(a.id, o);
    return o;
  },
  sceneTick(dt) {
    const { g, m, t, s } = this,
      p = g.player;
    this.city.tick(g.save.calm ? t * 0.18 : t);
    this.rescue.visible = !s.found;
    this.rescue.position.set(5, 0.24 + 0.15 * Math.sin(t * 3), -10);
    this.rescue.rotation.y = t;
    const a = s.goal * 2.4;
    this.light.position.set(
      this.mode === 4 ? 0 : Math.sin(a) * 7,
      0.5,
      this.mode === 4 ? -14 : Math.cos(a) * 11,
    );
    this.light.rotation.z = t;
    if (this.mode === 15) {
      this.light.visible = true;
      this.light.position.set([6, -6, 7, -7][s.goal % 4], 0.65, [-13, 14, 14, -13][s.goal % 4]);
      if (m.host && s.seats.length && new V(...s.ride).distanceTo(this.light.position) < 3) {
        s.goal++;
        s.hp = Math.min(500, s.hp + 70);
        for (const u of Object.values(m.s.players)) u.cash += 25;
        this.say('Pit stop ' + s.goal, '+70 hull • +$25 each');
        if (s.goal % 3 === 0) this.object('turret', new V(...s.ride), s.seats[0], 25);
      }
    }
    for (const [i, l] of this.layers.entries()) {
      l.root.visible = !s.broken.includes(i);
      l.lift.visible = l.root.visible;
      l.lift.position.y = g.arena.terrain.height(l.x, l.z);
      if (
        l.lift.visible &&
        p.ground &&
        p.hp > 0 &&
        p.pos.y < l.y - 0.3 &&
        dist(l, p.pos) < 1.16 &&
        t > (this.upAt || 0)
      ) {
        const dest = this.layers.filter(
          (v) =>
            v.x === l.x && v.z === l.z && !s.broken.includes(this.layers.indexOf(v)) && v.y > p.pos.y + 0.3,
        )[0];
        if (dest) {
          p.vel.y = Math.sqrt((g.gk < 0.8 ? 20 : 38) * (dest.y - p.pos.y + 1.2));
          p.ground = false;
          this.upAt = t + 1.2;
        }
      }
    }
    const flood =
      this.mode === 9
        ? Math.min(15, t * 0.104)
        : [1, 3, 4, 6, 14].includes(s.place)
          ? s.place === 3
            ? Math.min(6, t * 0.04)
            : Math.max(-0.6, Math.sin(t * 0.5) * 1.4)
          : -10;
    if (
      this.mode !== 88 &&
      this.mode !== 98 &&
      !(this.mode >= 74 && this.mode <= 79 && s.why?.stop === 2) &&
      s.why?.task !== 20
    )
      this.water.position.y = flood - 0.25;
    if (flood > 0 && p.pos.y < flood - 0.08 && t > (this.burn || 0)) {
      this.burn = t + 1;
      g.hurt(9, p.pos.clone(), 'FLOOD');
    }
    if ([3, 11, 13].includes(s.place)) p.vel.x += Math.sin(t * 0.75) * dt * 7;
    if (s.place === 10 && !p.ground) p.vel.y += dt * 7;
    if (s.place === 8 && p.pos.x > 9 && Math.abs(p.pos.z) < 1 && t > (this.portal || 0)) {
      p.pos.set(-8, 3, -9);
      this.portal = t + 3;
    }
    if (s.place === 4 && p.ground) p.vel.addScaledVector(new V(-p.pos.z, 0, p.pos.x), dt * 0.5);
    if (s.place === 6 && m.host && t > (this.lava || 0)) {
      this.lava = t + 5;
      this.warn('magma', p.pos, 3, 1.6, 20);
    }
    this.traffic(dt);
    this.demolition();
    this.disaster.tick(
      t,
      s.until > t ? s.event : -1,
      Math.max(0, Math.min(1, 1 - (s.until - t) / 8)),
      g.save.calm,
    );
    const live = new Set();
    for (const a of [...s.objects, ...s.alerts]) {
      live.add(a.id);
      const o = this.models.get(a.id) || this.visual(a);
      o.position.set(a.x, a.y, a.z);
      if (a.at) {
        o.children[1].position.y = Math.max(0, (a.at - t) / a.wait) * 12;
        o.rotation.y = t * 2;
        continue;
      }
      const k = a.kind,
        d = dist(p.pos, a);
      if (k === 'clone' && this.has(11, m.s.players[a.by]) && m.host && this.targetNear(a, 2)) {
        this.warn('pop', o.position, 3, 0.3, 80, a.by);
        a.hp = 0;
      }
      if (k === 'wall' && d < 2 && Math.abs(p.pos.z - a.z) < 0.55 && Math.abs(p.pos.y - a.y) < 1.8)
        p.pos.z = a.z + (p.pos.z > a.z ? 0.58 : -0.58);
      if (k === 'pad' && p.ground && d < 1.4) {
        p.vel.y = 17;
        p.ground = false;
      }
      if (['hole', 'blender', 'wreck'].includes(k)) o.rotation.y = t * 5;
      if (!m.host) continue;
      if (
        k === 'hoop' &&
        dist(g.ball.pos, a) < 1.3 &&
        g.ball.pos.y > a.y + 1 &&
        g.ball.pos.y < a.y + 3 &&
        t > (a.next || 0)
      ) {
        a.next = t + 3;
        this.bucket(a.by, 3);
        this.say('Portable bucket', '+3 League points');
      }
      const range = {
        wall: 2,
        turret: 16,
        ghost: 8,
        hole: 7,
        granny: 6,
        blender: 4,
        wreck: 3,
        clone: 10,
        fence: 2,
      }[k];
      if (!range) continue;
      const target = this.targetNear(a, range);
      if (!target) continue;
      o.rotation.y = Math.atan2(target.pos.x - a.x, target.pos.z - a.z);
      if (k === 'hole') target.kick.addScaledVector(new V(a.x, 0, a.z).sub(target.pos), dt * 6);
      if (t < (a.next || 0)) continue;
      a.next = t + 0.65;
      if (k === 'wall') {
        target.stun = 0.35;
        target.kick.add(target.pos.clone().sub(o.position).normalize().multiplyScalar(8));
        a.hp -= 14;
        continue;
      }
      m.emit('shot', { i: 2, a: [a.x, a.y + 1.5, a.z], b: target.pos.toArray() });
      this.hit(target, a.by, 6, k === 'clone' ? 15 : 34, new V(0, 2, 0), k === 'fence' ? 0.75 : 0);
    }
    for (const [id, obj] of this.models)
      if (!live.has(id)) {
        obj.removeFromParent();
        this.models.delete(id);
      }
    if (m.host) s.objects = s.objects.filter((a) => a.end > t && a.hp > 0);
  },
  targetNear(a, r) {
    return this.g.clowns.find((c) => !c.dead && dist(a, c.pos) < r);
  },
  speed() {
    const u = this.me,
      s = this.s;
    return (
      (s.seats.includes(this.m.id) ? 0 : 1) *
      (1 + this.stats.skills[1] * 0.04 + (this.c.avatar === 1 ? 0.2 : 0)) *
      (this.has(3) ? 1.36 : 1) *
      (this.has(7) ? 1 + 0.35 * Math.sin(this.t * 2) : 1) *
      (s.event === 8 && s.until > this.t ? 0.58 : 1)
    );
  },
  hurt(d, by) {
    if (this.mode === 73 && this.m.id === 0) d *= 0.32;
    if (this.mode >= 85) d = this.chaosDamage(d);
    if (this.mode === 153 && this.s.why.crown === this.m.id) d *= 0.44;
    if (this.mode === 44 && this.s.why.owner === this.m.id) d *= 0.48;
    if (this.mode === 60 && this.m.host && this.g.net.on) return 0;
    if (this.has(13) && this.me.loan > this.t) return 0;
    if (this.has(8)) this.g.player.vel.y = this.has(14) ? 18 : 10;
    if (this.has(15)) d *= 0.65;
    if (
      this.mode === 10 &&
      this.me.catch > this.t &&
      by != null &&
      this.who(by) &&
      this.lastMirror !== this.me.catch
    ) {
      this.lastMirror = this.me.catch;
      this.g.net.relay({ t: 'pvp', from: this.m.id, to: by, d: Math.min(50, d), bounce: true });
      return 0;
    }
    return d * (this.s.seats.includes(this.m.id) ? 0.6 : 1);
  },
  override() {
    if ((this.mode === 4 && this.m.id === 0) || this.me.mute > this.t) return true;
    if (this.mode === 6) {
      if (this.me.cash <= 0) {
        if (this.t > this.next) {
          this.send(11);
          this.next = this.t + 0.4;
        }
        return true;
      }
      if (this.t > (this.lastBill || 0)) {
        this.lastBill = this.t + 0.15;
        this.send(12);
      }
    }
    return false;
  },
  bucket(id, n) {
    const u = this.m.s.players[id];
    if (!u) return;
    this.s.scored = true;
    if (this.mode >= 17) this.whyScore(id);
    u.cash += n * 15;
    u.points += n;
    if (this.mode === 5) {
      this.breakFloor();
      this.breakFloor();
    }
    if (this.has(4, u)) this.m.emit('power', { to: id, i: 7 });
    if (this.mode === 6 && u.cash > 250) this.signal('honor', { to: id, title: 'Financially Irresponsible' });
  },
  death(id, by) {
    if (this.mode >= 85 && this.m.s.players[id]) {
      const q = this.s.why,
        v = this.m.s.players[id],
        killer = this.m.s.players[by];
      v.knocked = true;
      if (this.mode === 166 && q.actor === id && killer && by !== id) {
        q.actor = by;
        this.headline('New star • P' + (by + 1), 'Sports');
      }
      if (this.mode === 163 && q.owner === id) {
        q.owner = -1;
        this.markGoal();
      }
      if (this.mode === 170) v.disguise = 0;
      if (v.insurance && killer && id !== by) {
        v.cash += 40;
        v.insurance--;
      }
      if (this.mode === 153 && id !== by && killer) {
        if (q.crown === id) {
          q.crown = by;
          this.say('Moon transfer', 'P' + (by + 1) + ' is Kevin');
        }
        if (by === q.crown && ++killer.crowns >= 5) return this.finish('Kevin keeps the moon', by);
      }
    }
    if (this.mode >= 17) this.whyDeath(id, by);
    const s = this.s;
    if (s.owner === id && this.m.s.players[by]) s.owner = by;
    if (this.mode === 4 && id === 0) this.finish('President down', by ?? -1);
    if (this.m.s.players[by] && by !== id) this.m.s.players[by].points += 2;
    if (s.event === 13 && s.until > this.t) this.object('turret', this.who(id).pos, id, 16);
  },
  ability(id, arm) {
    const { s, m, t } = this,
      p = this.who(id),
      u = m.s.players[id];
    if (t < (u.useAt || 0)) return;
    u.useAt = t + 0.6;
    const other = m.list.find(([key, a]) => key !== id && a.hp > 0 && a.pos.distanceTo(p.pos) < 4);
    if (this.mode === 3) {
      if (u.grab != null) {
        const v = m.s.players[u.grab];
        if (v) {
          v.thrown = id;
          v.air = t + 3;
          m.emit('impact', { to: u.grab, kick: [-Math.sin(p.yaw) * 26, 10, -Math.cos(p.yaw) * 26] });
        }
        delete u.grab;
      } else if (other) u.grab = other[0];
    } else if (this.mode === 7 && s.owner === id && other) {
      s.owner = other[0];
      m.emit('warp', { to: other[0], at: p.pos.toArray() });
      u.points += 3;
    } else if (this.mode === 10) u.catch = t + 1.25;
    else if (this.mode === 13) {
      s.votes[id] = arm % 14;
      this.say('Vote locked', disasters[arm % 14]);
      this.nextChaos = Math.min(this.nextChaos, t + 3);
    } else if (this.mode === 14 && s.owner === id) {
      for (const [key] of m.list) if (key !== id) this.signal('turn', { to: key });
      u.useAt = t + 5;
    } else if (this.has(12, u)) {
      this.warn('shout', p.pos, 6, 0.2, 80, id);
      u.useAt = t + 4;
    } else m.wild.trigger(id % 2);
  },
  effects(dt) {
    const { s, g, m, t, me: u, mode: r } = this,
      p = g.player;
    if (this.has(0) || this.has(3))
      if (g.input.hit('jump')) p.vel.y = Math.max(p.vel.y, this.has(0) ? 15 : 12);
    if (this.has(5) && g.input.down('jump')) p.vel.y = Math.min(12, (11 - p.pos.y) * 3);
    if (this.has(9) && !p.ground) p.vel.y = Math.max(-2, p.vel.y);
    if (this.has(13) && u.loan && t > u.loan && t < u.loan + 10) p.snared = 0.3;
    if ((r === 9 || s.place === 7) && p.pos.y < 15 && p.ground && g.input.hit('jump')) p.vel.y = 15;
    if (s.until > t) {
      if (s.event === 0 && !p.ground) p.vel.y += dt * 14;
      if (s.event === 7) p.vel.add(new V(Math.sin(t * 2) * dt * 17, dt * 8, Math.cos(t * 2) * dt * 17));
      if (s.event === 12) p.vel.z += dt * 15;
      if (s.event === 1 && g.ammo[g.gun] > 0 && t > (this.theft || 0)) {
        this.theft = t + 1;
        g.ammo[g.gun]--;
      }
    }
    for (const [id, x] of g.net.mates) {
      const v = m.s.players[id];
      if (!v) continue;
      if (v.grab === m.id && x.hp > 0) {
        p.pos.copy(x.pos);
        p.pos.x -= Math.sin(x.yaw) * 1.6;
        p.pos.z -= Math.cos(x.yaw) * 1.6;
        p.pos.y += 0.7 + Math.sin(t * 9) * 0.5;
        p.vel.set(0, 0, 0);
      }
      if (x.rig) {
        const hide = r === 8 && v.still > 1 && s.owner !== id;
        if (r === 8) {
          x.rig.root.visible = !hide;
          const o = m.props.get(id);
          if (o) {
            o.position.copy(x.pos);
            o.visible = hide;
          }
        }
        if (this.has(7, v)) x.rig.root.scale.setScalar(1 + 0.35 * Math.sin(t * 2));
      }
    }
    if (r === 7) {
      const owner = this.who(s.owner);
      if (owner && g.ball.state === 'free') g.ball.pos.copy(owner.pos).add(new V(0, 2.7, 0));
    }
    if (r === 11) {
      const co = g.net.mates.get(1);
      if (m.host && co) {
        p.yaw = co.yaw;
        p.pitch = co.pitch;
      } else if (!m.host && g.net.mates.has(0)) p.pos.copy(g.net.mates.get(0).pos);
    }
    if ([7, 14].includes(r)) {
      this.banner.visible = true;
      this.banner.position.copy(this.who(s.owner)?.pos || p.pos);
      this.banner.position.y += 3;
      this.banner.rotation.y = t;
    }
    if (r === 12 && Math.hypot(p.pos.x, p.pos.z) > 6 + t * 0.25 && t > (this.fog || 0)) {
      this.fog = t + 1;
      g.hurt(8, p.pos.clone(), 'OUTSIDE');
    }
    if (this.c.avatar === 3 && p.hp > 0) p.hp = Math.min(p.max, p.hp + dt * 1.5);
  },
  direct(dt) {
    const { g, m, s, t, mode: r } = this;
    if (r < 17 && !m.z && !m.pvp && !this.raidStarted && t > 2) {
      this.raidStarted = true;
      g.spawnBoss();
    }
    if (!this.first) {
      this.first = true;
      if (r === 4 || r === 15) {
        s.seats = [0];
        s.ride = g.player.pos.toArray();
      }
      for (const [id, p] of m.list) {
        const u = m.s.players[id];
        if (this.has(13, u)) u.loan = 10;
        if (this.has(6, u))
          for (let i = 0; i < 5; i++)
            this.object(
              'clone',
              p.pos.clone().add(new V(Math.cos(1.25 * i) * 3, 0, Math.sin(1.25 * i) * 3)),
              id,
              30,
            );
      }
    }
    if (r === 8) s.owner = m.list[Math.floor(t / 20) % m.list.length][0];
    if (!m.s.players[s.owner] || !this.who(s.owner)) s.owner = 0;
    if (r === 4 && dist(g.player.pos, this.light.position) < 2.4) this.finish('VIP escaped', 0);
    if (r === 12 && t > (this.swarm || 0) && g.clowns.length < 22) {
      this.swarm = t + Math.max(0.7, 6 - t / 15);
      g.spawn('walker', new V(0, 0, -12));
    }
    if (r === 15 && t > (this.chip || 0)) {
      this.chip = t + 1;
      s.hp = Math.max(0, s.hp - 6 * g.clowns.filter((c) => dist(c.pos, new V(...s.ride)) < 4).length);
    }
    if (s.rescued && t > (this.heal || 0)) {
      this.heal = t + 7;
      this.signal('heal', { n: 4 + s.rescued });
    }
    for (const [id, p] of m.list) {
      const u = m.s.players[id];
      if (!u) continue;
      if (u.grab != null && (!this.who(u.grab) || p.hp <= 0)) delete u.grab;
      if (r === 3 && u.air > t && Math.abs(p.pos.x) < 2.1 && Math.abs(Math.abs(p.pos.z) - 13) < 2.4) {
        u.air = 0;
        this.bucket(u.thrown, 5);
        this.signal('honor', { to: u.thrown, title: 'Nothing But Net' });
      }
      if (r === 13 && dist(p.pos, this.light.position) < 2) {
        s.goal++;
        u.points += 3;
        this.say('Spotlight +3', 'Find the next ring');
      }
      if ((r === 7 || r === 14) && id === s.owner && t > (u.hold || 0)) {
        u.hold = t + 4;
        u.points++;
      }
      if (r === 8 && id !== s.owner && u.still > 1 && t > (u.hold || 0)) {
        u.hold = t + 6;
        u.points++;
        this.signal('voice', { i: 2 });
      }
      if (this.has(9, u) && t > (u.laser || 0)) {
        u.laser = t + 2;
        const c = this.targetNear(p.pos, 14);
        if (c) {
          m.emit('shot', { i: 2, a: p.pos.toArray(), b: c.pos.toArray() });
          this.hit(c, id, 16, 40, new V(0, 3, 0));
        }
      }
      if (this.has(17, u) && t > (u.contract || 0) && g.clowns.length >= 2) {
        u.contract = t + 2;
        const [a, b] = g.clowns;
        a.stun = 1.8;
        this.hit(b, id, 6, 44, new V(0, 3, 0));
      }
      if (this.has(2, u) && t % 3 < 0.8)
        for (const c of g.clowns) if (dist(p.pos, c.pos) < 6) c.stun = Math.max(0.08, c.stun);
      if (u.points >= 25 && m.pvp) {
        this.finish('25 points', id);
        return;
      }
    }
    if (t < this.nextChaos) return;
    this.nextChaos = t + [1e7, 30, 19, 10][this.c.rate];
    const tally = Array(14).fill(0);
    for (const vote of Object.values(s.votes)) tally[vote]++;
    const high = Math.max(...tally),
      pool = tally.flatMap((n, i) => (n === high ? [i] : []));
    const i = (s.event = pool[Math.floor(Math.random() * pool.length)]);
    s.votes = {};
    s.until = t + 8;
    this.say(disasters[i], 'Apocalypse broadcast • 8 seconds');
    this.signal('voice', { i });
    s.level++;
    if (s.level === 5) this.signal('honor', { title: 'Local Man Ruins Everything' });
    if (i === 2 || i === 9) this.breakFloor();
    if (i === 3) for (let j = -2; j < 3; j++) this.object('wall', new V(3.5 * j, 0, 8), 0, 8);
    if (i === 4) {
      const all = m.list.map(([id, p]) => [id, p.pos.toArray()]);
      all.forEach(([id], j) => m.emit('warp', { to: id, at: all[(j + 1) % all.length][1] }));
    }
    if (i === 5) {
      g.ball.state = 'free';
      g.ball.vel.copy(g.player.pos).sub(g.ball.pos).normalize().multiplyScalar(32);
    }
    if (i === 10 || i === 11)
      for (let j = 0; j < (i === 10 ? 8 : 1); j++)
        g.spawn(i === 10 ? 'walker' : 'brute', new V(j - 4, 0, -11));
  },
};
