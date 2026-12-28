import { Vector3 as V } from 'three';
import { attacks, kitNames } from './whyData.js';
import { places, arms } from './leagueData.js';
const near = (a, b, r) => a.pos.distanceTo(b.pos) < r;
export const Rivals = {
  rewindLife() {
    const { g, t, m } = this;
    if (!this.lastSteps?.length || t < (this.savedAt || 0)) return false;
    this.savedAt = t + 12;
    g.player.pos.fromArray(this.lastSteps[0]);
    g.player.vel.set(0, 0, 0);
    g.player.hp = Math.ceil(g.player.max * 0.55);
    if (m.host) this.echo(m.id);
    else g.net.send({ t: 'bonus', op: 'echo' });
    return true;
  },
  echo(id) {
    const u = this.m.s.players[id];
    if (!u || this.mode !== 59 || this.t < (u.reviveAt || 0) || !this.who(id)) return;
    u.reviveAt = this.t + 12;
    const path = this.history.map((frame) => frame[id]).filter(Boolean);
    if (path.length) {
      this.object('ghost', this.who(id).pos, id, 6);
      this.s.objects.at(-1).path = path;
      this.say('Yesterday called', 'Your ghost is fighting back');
    }
  },
  issue(j, c, id, p, phase) {
    const { m, s, g, t } = this;
    const spot = p.pos.clone(),
      power = 15 + phase * 5;
    const boom = (x, z, r = 3, delay = 1) =>
      this.warn(attacks[j], spot.clone().add(new V(x, 0, z)), r, delay, power);
    const strike = (to, data) => m.emit('impact', { to, ...data });
    this.say(
      attacks[j],
      [
        'Keep moving',
        'Find a gap',
        'Jump the fine print',
        'Switch weapons',
        'Leave the nursery',
        'Hide your cash',
        'Signal lost',
        'Sidestep the cart',
        'Watch your back',
        'Brace for orbit',
        'Dodge the fan club',
        'Outvote the board',
      ][j],
    );
    boom(0, 0);
    switch (j) {
      case 0:
        strike(id, { snare: 0.8 });
        for (let a = 1; a < 6; a++) boom(a * 2 - 6, 3, 1.8, 0.6 + a * 0.18);
        break;
      case 1:
        for (let a = -3; a <= 3; a++) if (a !== phase - 2) boom(a * 3, 0, 1.7, 1.4);
        this.breakFloor();
        break;
      case 2:
        for (const [key, a] of m.list)
          if (a.pos.y < 0.5) {
            strike(key, { lock: 1.1 });
            m.s.players[key].cash = Math.max(0, m.s.players[key].cash - 8);
          }
        break;
      case 3:
        m.s.players[id].mute = t + 2.6;
        c.hp = Math.min(c.max, c.hp + 16);
        this.object('hole', spot, id, 3);
        break;
      case 4:
        c.yv = 13;
        this.warn('quake', c.pos, 7, 0.9, 32);
        m.wild.explode(c.pos, 6, 115);
        for (const [to] of m.list) strike(to, { kick: [0, 11, 5] });
        break;
      case 5:
        for (const [to] of m.list) {
          const u = m.s.players[to];
          if (u.cash < 15) strike(to, { d: 10 });
          else {
            u.cash -= 15;
            c.hp = Math.min(c.max, c.hp + 12);
          }
        }
        break;
      case 6:
        for (const [to, a] of m.list) {
          strike(to, { blind: true });
          if (this.delayed?.[to]) m.emit('warp', { to, at: this.delayed[to] });
        }
        this.delayed = Object.fromEntries(m.list.map(([key, a]) => [key, a.pos.toArray()]));
        break;
      case 7:
        c.kick.add(spot.clone().sub(c.pos).normalize().multiplyScalar(48));
        for (let a = 0; a < 5; a++)
          this.warn('cart', c.pos.clone().lerp(spot, a / 4), 2, 0.45 + 0.14 * a, 23);
        break;
      case 8:
        this.signal('turn');
        for (const [to] of m.list) strike(to, { snare: 0.5 });
        this.nextChaos = t + 0.2;
        break;
      case 9:
        for (const [to, a] of m.list) strike(to, { kick: [-a.pos.z * 1.3, 19, a.pos.x * 1.3] });
        s.event = 0;
        s.until = t + 4;
        break;
      case 10:
        for (let a = 0; a < 2 + phase; a++) this.recruit(a % 2 ? 'walker' : 'brute', c.pos.x + a, c.pos.z);
        break;
      case 11:
        this.nextChaos = t + 1;
        s.votes = { 0: (phase * 4 + 3) % 14 };
        this.breakFloor();
        for (const [to, a] of m.list) this.warn('veto', a.pos, 4, 2, 32);
        break;
    }
  },
  whyDeath(id, by) {
    const { s, m, t, mode: r } = this,
      q = s.why;
    if (q.bounty === id && m.s.players[by]) {
      m.s.players[by].points += 2;
      delete q.bounty;
    }
    if (q.carrier === id) {
      q.carrier = -1;
      q.x = q.z = 0;
    }
    if (r === 44 && q.owner === id && this.who(by)) q.owner = by;
    if (r === 45 && by != null && by !== id) {
      q.trial = by;
      q.votes = {};
      q.deadline = t + 5;
      this.say('Court in session', 'L guilty • J to switch verdict');
    }
    if (r === 51 && q.owner === id && this.who(by)) q.owner = by;
    if (r === 59) this.object('ghost', this.who(id)?.pos || new V(), id, 12);
  },
  rivalHud() {
    const { s, t, me: u, m, mode: r } = this,
      q = s.why,
      sec = Math.max(0, Math.ceil(q.deadline - t)),
      owner = q.owner === m.id;
    return {
      42: 'L power bounce • Land at either hoop',
      43:
        q.carrier === m.id
          ? 'Deliver to ' + (m.id % 2 ? 'red −Z' : 'blue +Z') + ' baseline'
          : 'Steal the sofa',
      44: owner ? 'Giant • L shockwave' : 'Bench • L turret',
      45:
        q.trial != null
          ? 'Trial ' + sec + 's • L ' + (this.arm % 2 ? 'pardon' : 'guilty')
          : 'A KO opens a trial',
      46: owner ? 'You are the star • Score to win' : 'L targets the star',
      47: t < 8 ? 'Hide now • ' + Math.ceil(8 - t) + 's' : u.found ? 'Stay with the group' : 'Seek the crowd',
      48: 'Tech ' + u.tech + ' • L deploys your invention',
      49:
        'Lot ' +
        ['Railgun', 'Moon jump', 'Truck'][q.cycle % 3] +
        ' $' +
        q.bid +
        ' • L bid $' +
        (this.arm + 1) * 5 +
        ' • ' +
        sec +
        's',
      50: 'L launch • Crash for points',
      51: (owner ? 'Pass it with L!' : 'Avoid the bomb') + ' • ' + sec + 's',
      52: 'L invest $50 • ' + q.n + '/8 sales',
      53: 'Floor ' + (this.g.z?.round || 1) + ' • ' + places[s.place],
      54: 'Escort • ' + Math.round(q.core) + ' HP • ' + q.n + '/5',
      55: 'Resistance ' + Math.min(75, (q.resist[this.arm] || 0) * 25) + '% • J switches',
      56: 'Core ' + Math.ceil(q.core) + ' • Protect five nights',
      57: 'L infect • ' + q.n + '/12',
      58: 'Fuel ' + Math.ceil(q.fuel) + ' • Gates ' + q.n + '/8',
      59: 'L rewind • ' + Math.ceil(Math.max(0, (u.useAt || 0) - t)) + 's',
      60: m.host ? 'Commander • L send horde • $' + u.cash : 'Survive the host for five waves',
      61: 'Errors ' + q.n + '/5 • ' + sec + 's • L purge',
      62: this.c.work
        ? 'Workshop • ' + kitNames[this.c.work[1]] + ' + ' + kitNames[this.c.work[2]] + ' • L fire'
        : '',
    }[r];
  },
  rivalAct(id, arm) {
    const { s, t, m, g, mode: r } = this,
      q = s.why,
      u = m.s.players[id],
      p = this.who(id);
    const close = m.list.filter(([key, a]) => key !== id && a.hp > 0 && near(a, p, 6));
    const launch = (v) =>
      m.emit('impact', { to: id, kick: [-Math.sin(p.yaw) * v, v * 0.7, -Math.cos(p.yaw) * v] });
    if (r === 42 || r === 50) {
      launch(r === 42 ? 20 : 36);
      u.useAt = t + 2;
    }
    if (r === 44) {
      if (id === q.owner) {
        for (const [to, a] of close)
          m.emit('impact', {
            to,
            by: id,
            d: 45,
            kick: a.pos.clone().sub(p.pos).normalize().multiplyScalar(32).setY(9),
          });
      } else {
        this.object('turret', p.pos, id, 10);
        this.warn('sentry', this.who(q.owner).pos, 3, 1.1, 55, id);
      }
      u.useAt = t + 4;
    }
    if (r === 45 && q.trial != null && q.trial !== id) q.votes[id] = arm % 2 ? -1 : 1;
    if (r === 46 && id !== q.owner) {
      this.warn('stunt', this.who(q.owner).pos, 3, 1, 40, id);
      u.useAt = t + 3;
    }
    if (r === 48 && u.tech) {
      const level = Math.min(u.tech, 4);
      this.fire(id, [0, 18, 6, 11, 19][level], level);
      u.tech--;
      u.useAt = t + 1;
    }
    if (r === 49) {
      const cost = (arm + 1) * 5;
      if (cost > q.bid && cost <= u.cash) {
        q.bid = cost;
        q.buyer = id;
        this.say('High bid', '$' + cost);
      }
    }
    if (r === 51 && id === q.owner && close.length && t > (q.pass || 0)) {
      q.owner = close[0][0];
      q.pass = t + 1.25;
      u.points++;
    }
    if (r === 52 && u.cash >= 50) {
      u.cash -= 50;
      this.object('turret', p.pos, id, 45);
      q.auto = (q.auto || 0) + 1;
    }
    if (r === 57) {
      const target = g.clowns.find((c) => !c.dead && c.type !== 'boss' && near(c, p, 4));
      if (target) {
        this.object('clone', target.pos, id, 25);
        g.killClown(target, { by: id });
        q.n++;
        this.signal('heal', { to: id, n: 15 });
      }
    }
    if (r === 59 && this.history.length) {
      const path = this.history.map((frame) => frame[id]).filter(Boolean);
      if (path.length) {
        m.emit('warp', { to: id, at: path[0] });
        this.object('ghost', p.pos, id, 6);
        s.objects.at(-1).path = path;
        u.useAt = t + 8;
      }
    }
    if (r === 60 && (id === 0 || !g.net.on) && u.cash >= 25) {
      u.cash -= 25;
      this.recruit(arm % 2 ? 'brute' : 'runner', p.pos.x, p.pos.z);
      this.recruit('walker', p.pos.x + 1, p.pos.z);
      u.useAt = t + 2;
    }
    if (r === 61) {
      for (const c of [...g.clowns]) if (near(p, c, 6) && c.type !== 'boss') g.killClown(c, { by: id });
      u.useAt = t + 9;
    }
    if (r === 62) {
      for (const mod of this.c.work.slice(1, 3)) {
        if (mod === 0) launch(14);
        else if (mod === 2)
          for (const c of g.clowns)
            if (near(p, c, 9)) c.stun = 2;
            else this.fire(id, [0, 6, 1, 9, 15, 11][mod], 2);
      }
      u.useAt = t + 1.4;
    }
  },
  scripted(trigger) {
    const w = this.c.work;
    if (!w || trigger !== w[3] || this.t < (this.scriptAt || 0)) return;
    this.scriptAt = this.t + 1;
    switch (w[4]) {
      case 0:
        this.object('turret', new V(2, 0, 2), 0, 24);
        break;
      case 1:
        this.signal('heal', { n: 40 });
        break;
      case 2:
        this.recruit('brute', 0, -10);
        break;
      case 3:
        this.nextChaos = this.t;
        break;
      case 4:
        this.signal('lift', { v: 16 });
        break;
    }
  },
  rivalLocal(dt) {
    const { s, g, m, t, mode: r } = this,
      q = s.why,
      p = g.player;
    if (r === 59 && t > (this.saveStep || 0)) {
      this.saveStep = t + 0.4;
      this.lastSteps ??= [];
      this.lastSteps.push(p.pos.toArray());
      if (this.lastSteps.length > 12) this.lastSteps.shift();
    }
    if (r === 44 && q.owner === m.id) p.vel.y += dt * 4;
    if (r === 42 && p.ground && p.hp > 0) p.vel.y = 9;
    if (r === 44) {
      m.bigPlayer = m.id === q.owner;
      for (const [id, x] of g.net.mates) if (x.rig) x.rig.root.scale.setScalar(id === q.owner ? 2.25 : 1);
    }
    if (r === 57) p.vel.y += dt * 3;
    if (r === 62) {
      p.vel.y += dt * [0, 11, -10, 5][this.c.work[0]];
      if (this.c.work[9] === 1 && p.ground) p.vel.y = 10;
      if (this.c.work[9] === 2 && p.ground && t > (this.floorBurn || 0)) {
        g.hurt(5, p.pos.clone(), 'HOT FLOOR');
        this.floorBurn = t + 2;
      }
      if (this.c.work[9] === 3 && p.ground) p.vel.multiplyScalar(1 + dt * 3);
      if (this.c.work[8] === 3 && g.boss?.c) g.boss.c.scale = 3.25;
    }
    if (this.me.moon > t) p.vel.y += dt * 12;
  },
  rivalTick(dt) {
    const { s, g, m, t, mode: r } = this,
      q = s.why,
      list = m.list,
      owner = this.who(q.owner);
    if (!owner || !m.s.players[q.owner]) q.owner = 0;
    if (!q.started) {
      q.started = true;
      q.icon = { 43: 3, 48: 23, 52: 10, 54: 1, 56: 9, 58: 0, 61: 23 }[r] ?? -1;
      q.x = 0;
      q.z = r === 58 ? -10 : r === 54 ? 10 : 0;
      q.deadline = t + (r === 61 ? 65 : 13);
      if (r === 47) {
        m.s.players[0].found = true;
        m.emit('warp', { to: 0, at: [-7, 1, -12] });
      }
    }
    if (q.carrier >= 0 && !this.who(q.carrier)) q.carrier = -1;
    const next = () => {
      q.n++;
      q.x = Math.sin(q.n * 2.6) * 7;
      q.z = q.n % 2 ? 11 : -11;
      q.next = t + 0.6;
    };
    if (r === 45 && q.trial != null && t > q.deadline) {
      const guilty = Object.values(q.votes).reduce((a, b) => a + b, 0) > 0;
      if (guilty) m.emit('impact', { to: q.trial, d: 45, kick: [0, 17, 0] });
      this.say(guilty ? 'Guilty' : 'Acquitted', 'Next case');
      q.trial = null;
    }
    if (r === 49 && t > q.deadline) {
      const u = m.s.players[q.buyer];
      if (u && u.cash >= q.bid && this.who(q.buyer)) {
        u.cash -= q.bid;
        u.points += 4;
        if (q.cycle % 3 === 0) u.fused = 0;
        else if (q.cycle % 3 === 1) u.moon = t + 18;
        else {
          s.mount = 1;
          s.engine = null;
          s.seats = [q.buyer];
          s.hp = 500;
          s.ride = this.who(q.buyer).pos.toArray();
        }
      }
      q.cycle++;
      q.deadline = t + 14;
      q.bid = 0;
      delete q.buyer;
    }
    if (r === 51 && t > q.deadline) {
      if (owner) this.warn('planet', owner.pos, 6, 0.3, 90);
      for (const [id] of list) if (q.owner !== id) m.s.players[id].points += 3;
      q.owner = list[(q.cycle++ + 1) % list.length][0];
      q.deadline = t + 10;
    }
    if (r === 44 && t > (q.attack || 0) && owner) {
      q.attack = t + 4;
      for (const o of s.objects)
        if (o.kind === 'turret' && o.by !== q.owner && Math.hypot(o.x - owner.pos.x, o.z - owner.pos.z) < 13)
          this.warn('sentry', owner.pos, 3, 0.8, 40, o.by);
    }
    if (r === 60 && !g.net.on && t > (this.strikeAt || 0)) {
      this.strikeAt = t + 8;
      this.recruit('brute', 0, -6);
    }
    if (r === 59 && t > (this.memoryAt || 0)) {
      this.memoryAt = t + 0.4;
      this.history.push(Object.fromEntries(list.map(([id, p]) => [id, p.pos.toArray()])));
      if (this.history.length > 12) this.history.shift();
    }
    if (r === 59)
      for (const a of s.objects)
        if (a.path) {
          const v = a.path[Math.min(a.path.length - 1, Math.max(0, Math.floor((6 + t - a.end) * 2)))];
          [a.x, a.y, a.z] = v;
        }
    if (r === 62 && t > (this.ruleBeat ?? 15)) {
      this.ruleBeat = t + 15;
      this.scripted(1);
    }
    if ([54, 56].includes(r)) {
      q.core -= dt * 4 * g.clowns.filter((c) => Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < 4).length;
      if (q.core <= 0) return this.finish('Cargo destroyed', -1);
    }
    if (r === 60 && m.list.length > 1) {
      const guests = list.filter(([id]) => id !== 0);
      if (guests.length && guests.every(([, a]) => a.hp <= 0) && t > 5)
        return this.finish('The horde wins', 0);
    }
    if (r === 58) {
      q.fuel -= dt * (s.seats.length ? 1.8 : 0.3);
      if (q.fuel <= 0 || s.hp <= 0) return this.finish('Stranded', -1);
    }
    if (r === 61 && t > q.deadline) {
      q.n = 0;
      q.deadline = t + 65;
      this.say('System reset', 'Five glitches remain');
    }
    for (const [id, p] of list) {
      const u = m.s.players[id];
      if (!u || p.hp <= 0) continue;
      const on = Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 3;
      if (
        r === 42 &&
        Math.abs(p.pos.x) < 2.5 &&
        Math.abs(Math.abs(p.pos.z) - 13) < 2.5 &&
        p.pos.y > 1.5 &&
        t > (u.goalAt || 0)
      ) {
        u.points += 4;
        u.goalAt = t + 3;
      }
      if (r === 43 && t > (q.judge || 12)) {
        q.judge = t + 14;
        const low = list.slice().sort(([a], [b]) => m.s.players[a].points - m.s.players[b].points)[0][0];
        q.carrier = low;
        this.say('Court order', 'Furniture awarded to player ' + (low + 1));
        q.next = t + 2;
      }
      if (r === 43) {
        if (q.carrier < 0 && on && t > q.next) q.carrier = id;
        if (q.carrier === id && p.pos.z * (id % 2 ? -1 : 1) > 12) {
          u.points += 5;
          q.carrier = -1;
          q.next = t + 2;
        }
      }
      if (r === 47 && t > 8) {
        if (!u.found && list.some(([k, b]) => m.s.players[k]?.found && near(b, p, 2.6))) u.found = true;
        if (u.found && t > (u.scoreAt || 0)) {
          u.points++;
          u.scoreAt = t + 2;
        }
      }
      if (r === 48 && on && t > q.next) {
        u.tech++;
        u.points += 2;
        next();
      }
      if (r === 50) {
        const v = p.vel.length();
        if (v > 14) u.crashing = t + 0.85;
        if (u.crashing > t && v < 9) {
          u.points += 2;
          u.crashing = 0;
        }
      }
      if (r === 52 && on && t > q.next) {
        next();
        u.cash += 25;
        if (q.auto) q.n++;
      }
      if (r === 54 && on && t > q.next) {
        q.x += dt * 1.8;
        q.z -= dt * 3;
        if (q.z < -9) {
          q.n++;
          q.x = -6;
          q.z = 10;
          q.next = t + 2;
        }
      }
      if (r === 58 && s.seats.includes(id) && on && t > q.next) {
        next();
        q.fuel = Math.min(100, q.fuel + 24);
        s.hp = Math.min(500, s.hp + 65);
      }
      if (r === 60 && id === 0 && t > (u.pay || 0)) {
        u.pay = t + 5;
        u.cash += 25;
      }
      if (r === 61 && on && t > q.next) {
        next();
        this.signal('flash', { pos: p.pos.toArray(), r: 3, color: '#5cffcd' });
      }
    }
    const target = { 52: 8, 54: 5, 57: 12, 58: 8, 61: 5 }[r];
    if (target && q.n >= target) return this.finish('Mission cleared');
    if (r === 47 && t > 8 && list.length > 1 && list.every(([id]) => m.s.players[id]?.found))
      return this.finish('Group discovered', 0);
    if (
      [55, 56, 59, 60, 62].includes(r) &&
      g.z?.wait > 0 &&
      g.z.left === 0 &&
      g.z.round >= (r === 62 ? 3 : 5)
    )
      this.finish('Survived', r === 60 ? list.find(([id]) => id !== 0)?.[0] : undefined);
  },
};
