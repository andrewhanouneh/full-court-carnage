import { Vector3 as V } from 'three';
import { street, undead, lots, docks, stops, heads } from './wrongData.js';
import { Metro } from './metro.js';
import { WrongScene } from './wrongScene.js';
import { modes } from './leagueData.js';
const near = (p, x, z, d = 3) => Math.hypot(p.x - x, p.z - z) < d;
const dist = (a, b) => Math.round(Math.hypot(a.x - b[0], a.z - b[1]));
const goal = (q, x, z, icon = 16) => Object.assign(q, { x, z, icon });
const driveNames = ['Coupe', 'Cart', 'Forklift', 'Duck'];
const citizens = ['Mo • courier', 'Bea • medic', 'Ed • engineer', 'Lou • fence', 'Jen • broker', 'Pip • DJ'];
export const Wrong = {
  ...WrongScene,
  ...Metro,
  startWrong() {
    const { s, m, mode: r } = this,
      q = s.why;
    Object.assign(q, {
      icon: -1,
      lost: [],
      cracks: [0, 0, 0, 0, 0, 0],
      owned: [],
      wreck: [0, 0, 0, 0, 0, 0],
      heat: 0,
      day: 0,
      car: -1,
      weather: 16,
      alarm: 0,
      police: [0, -18],
      suspect: -1,
      stop: 0,
      wave: 1,
      route: [],
      help: 0,
      kills: 0,
      cache: 0,
      pins: 0,
      crash: 0,
      rides: 0,
      wait: 3,
      ticket: 0,
      alarmAt: 0,
      braced: {},
      lastPaid: 0,
    });
    if (street(r)) {
      goal(q, -13, -14);
      this.startMetro();
    }
    if (r === 67) goal(q, 0, 0, 3);
    if (r === 71) {
      s.seats = [0];
      goal(q, 0, -12);
    }
    if (r === 72) goal(q, ...lots[0]);
    if (undead(r)) this.wrongRound(1);
  },
  wrongRound(n) {
    const { s, mode: r } = this,
      q = s.why;
    if (!undead(r)) return;
    q.wave = n;
    if (n === 1 && q.route.length) return;
    if (n === 1 || (r === 79 && n % 2 === 1)) {
      let pool = [0, 1, 2, 3, 4].filter((i) => !q.route.includes(i));
      q.stop = r === 79 ? ((q.choice === 2 ? pool.at(-1) : pool[0]) ?? 0) : r - 74;
      q.route.push(q.stop);
      q.choice = 0;
      q.lost = [];
      q.wreck.fill(0);
      q.cracks.fill(0);
      q.core = 100;
      goal(q, n % 4 === 1 ? -6 : 6, -9, 16);
    }
    s.boss = r === 79 && n === 10 ? 29 : 24 + q.stop;
  },
  wrongKill(c, o, id, boss) {
    const { s, m, mode: r } = this,
      q = s.why;
    if (undead(r) && ++q.kills % 6 === 0) {
      q.cache++;
      for (const u of Object.values(m.s.players)) u.fused = (q.cache * 3) % 20;
      this.say('Weapon evolved', 'Free fusion • tier ' + q.cache);
    }
    if (r === 80 && boss != null) {
      q.n++;
      q.wait = this.t + 4;
      this.signal('heal', { n: 40 });
      if (q.n === 6) q.won = true;
    }
  },
  catastrophe(i, c, id, p, phase) {
    const { s, m, g, t } = this,
      u = m.s.players[id];
    const strike = (kind, at, r, d, power) => this.warn(kind, at.clone(), r, d, power);
    if (i === 24) {
      for (let j = 0; j <= phase && g.clowns.length < 28; j++)
        g.spawn('walker', c.pos.clone().add(new V(j + 1, 0, 1)));
      strike('complaint', p.pos, 5, 1.3, 31);
    } else if (i === 25) {
      u.cash = Math.max(0, u.cash - 10 - 6 * phase);
      u.mute = t + 2 + phase;
      m.emit('impact', { to: id, lock: 1 + phase * 0.4 });
      strike('audit', p.pos, 4, 1.2, 25);
    } else if (i === 26) {
      for (let j = -2; j <= 2; j++)
        strike('needle', p.pos.clone().add(new V(j * 2, 0, j * j - 2)), 2, 1 + j * 0.12, 23);
      c.kick.add(p.pos.clone().sub(c.pos).normalize().multiplyScalar(16));
    } else if (i === 27) {
      strike('prediction', p.pos.clone().addScaledVector(p.vel || new V(), 0.6), 4 + phase, 1, 28);
      this.say('The Algorithm', 'Alternate weapons to break resistance');
    } else if (i === 28) {
      for (const [key, a] of m.list) {
        m.emit('impact', { to: key, blind: true });
        strike('skip', a.pos, 3, 1.6, 35);
      }
      this.signal('ad', { n: phase + 2 });
    } else {
      for (const [, a] of m.list) strike('impact', a.pos, 5 + phase, 1.8, 48);
      if (phase === 2) {
        this.breakFloor();
        this.signal('lift', { v: 10 });
        this.signal('crater', {});
      }
    }
  },
  smash(i, force, wing) {
    const q = this.s.why;
    if (q.lost.includes(i)) return;
    if (wing != null && force >= 17) {
      q.cracks[i] |= 1 << wing;
      const [x, z] = lots[i];
      this.signal('flash', { pos: [x, 1, z], r: 2, color: '#ffc649' });
    }
    q.wreck[i] += force;
    if (q.cracks[i] === 7) q.wreck[i] = 100;
    if (q.wreck[i] < 100) return;
    q.lost.push(i);
    const [x, z] = lots[i];
    this.m.emit('blast', { at: [x, 2, z], r: 4 });
    this.warn('collapse', new V(x, 0, z), 4.6, 0.9, 24);
  },
  wrongAction(id, arm) {
    const { s, m, t, mode: r, g } = this,
      q = s.why,
      p = this.who(id).pos,
      u = m.s.players[id];
    const hit = (to, kick, d = 0) => m.emit('impact', { to, kick, d, by: id });
    const nearest = m.list
      .filter(([k, a]) => k !== id && a.hp > 0)
      .sort((a, b) => a[1].pos.distanceTo(p) - b[1].pos.distanceTo(p))[0];
    if (street(r)) {
      if (s.seats.includes(id)) return this.boardFleet(id);
      if (r >= 81 && this.metroUse(id)) return;
      if (Math.abs(p.x) < 4 && Math.abs(Math.abs(p.z) - 18) < 3) {
        if (r < 81 && q.owned.length >= 3) return this.finish('Property tycoon • Last train home');
        this.signal('train', { to: id });
        this.signal('line', { i: 30, phase: id % 2 });
        m.emit('warp', { to: id, at: [0, 1, -Math.sign(p.z) * 14] });
        q.heat = 0;
        return;
      }
      const lot = lots.findIndex(([x, z]) => near(p, x, z, 4.4));
      if (lot >= 0) {
        if (q.lost.includes(lot)) {
          q.lost = q.lost.filter((x) => x !== lot);
          q.wreck[lot] = 0;
          q.cracks[lot] = 0;
          this.saveMetro();
          return this.say('Rebuilt', 'L to purchase');
        }
        if (!q.owned.includes(lot) && u.cash >= 80) {
          u.cash -= 80;
          q.owned.push(lot);
          this.signal('deed', { i: lot });
          this.saveMetro();
          goal(q, ...(q.owned.length >= 3 ? [0, 18] : lots.find((_, i) => !q.owned.includes(i))));
          return this.say('Deed acquired', 'Rent paid every ten seconds');
        }
        if (t < (u.workAt || 0)) return;
        u.workAt = t + 5;
        u.cash += 35;
        this.signal('heal', { n: 10, to: id });
        return this.say('Shift completed', '+$35 • Come back in five seconds');
      }
      if (this.boardFleet(id)) return;
      for (let i = 0; i < 6; i++) {
        const [x, z] = this.citizen(i);
        if (near(p, x, z) && t >= (u.workAt || 0)) {
          q.locals[i].ally = id;
          q.locals[i].until = t + 18;
          u.workAt = t + 7;
          const crime = i === 3 || q.heat >= 4;
          q.trust[i] = Math.max(-3, Math.min(5, q.trust[i] + (crime ? -1 : 1)));
          if (crime) {
            q.locals[i].ally = -1;
            q.offender = id;
            q.heat = Math.min(5, q.heat + 2);
            u.grudge = i;
            u.cash += 70;
          } else {
            u.cash += 30 + 5 * q.trust[i];
            u.grudge = i;
            if (i === 1) this.signal('heal', { n: 50 });
            if (i === 2) for (const c of q.fleet) c.hp = 420;
          }
          return this.say(
            citizens[i],
            crime ? 'Grudge • police called' : 'Friendship ' + q.trust[i] + ' • +$' + (30 + q.trust[i] * 5),
          );
        }
      }
      return this.say('Street guide', 'L near a shop, pedestrian, car or subway');
    }
    if (undead(r)) {
      if (q.extract && near(p, 0, 12, 5))
        return this.finish(
          q.help >= q.route.length
            ? 'Everyone made it'
            : q.help
              ? 'Last flight • survivors saved'
              : 'Arsenal ending • Empty seats',
        );
      if (q.stop === 1 && near(p, 0, 0, 3) && u.cash >= 20) {
        q.core = Math.min(100, q.core + 45);
        u.cash -= 20;
        return;
      }
      if (!q.choice && !q.extract) {
        if (near(p, q.x, q.z, 4)) {
          q.choice = 1;
          q.help++;
          this.signal('heal', { n: 50 });
          this.object('turret', p, id, 80);
          this.signal('line', { i: 32, phase: 2 });
          this.say('Survivor recruited', 'Medic and cover fire');
        } else if (near(p, 6, 8, 4)) {
          q.choice = 2;
          u.fused = (arm + 7) % 20;
          u.cash += 90;
          this.say('Arsenal looted', 'Next route reversed');
        }
        if (q.choice) q.icon = -1;
      }
      return;
    }
    if (
      r === 67 &&
      ((q.carrier < 0 && near(p, q.x, q.z)) ||
        (q.carrier !== id && this.who(q.carrier)?.pos.distanceTo(p) < 2.5)) &&
      t > q.next
    ) {
      q.carrier = id;
      q.next = t + 1.6;
    }
    if (r === 68 || r === 70) {
      const target = r === 70 && nearest && nearest[1].pos.distanceTo(p) < 4 ? nearest[0] : id;
      const yaw = this.who(id).yaw;
      m.s.players[target].flight = t + 2.2;
      m.s.players[target].bowler = id;
      hit(target, [-Math.sin(yaw) * 33, r === 68 ? 9 : 3, -Math.cos(yaw) * 33]);
      u.useAt = t + 1.7;
    }
    if (r === 69) hit(id, [0, 15, 0]);
    if (r === 71) q.braced[id] = t + 2;
    if (r === 72) {
      if (id === q.suspect) {
        if (near(p, q.x, q.z, 4)) {
          u.points += 6;
          q.n++;
          goal(q, ...lots[(q.n * 5) % 6]);
          this.say('Burglary', 'Follow the thief');
          if (q.n === 4) this.finish('Perfect crime', id);
        }
      } else if (nearest && nearest[1].pos.distanceTo(p) < 4) {
        if (nearest[0] === q.suspect) this.finish('Caught in the act', id);
        else {
          u.useAt = t + 6;
          this.say('False arrest', 'Six second cooldown');
        }
      }
    }
    if (r === 73) {
      u.useAt = t + (id === 0 ? 4 : 2);
      if (id === 0) {
        for (const [to, a] of m.list) if (to && a.pos.distanceTo(p) < 10) hit(to, [4, 14, 6], 35);
        this.warn('stomp', p, 10, 0.7, 28, id);
      } else this.warn('counter', this.who(0).pos, 3, 0.8, 40, id);
    }
  },
  wrongTick(dt) {
    const { g, m, t, s, mode: r } = this,
      q = s.why;
    this.renderWrong(dt);
    if (street(r)) this.metroTick(dt);
    if (!m.host) return;
    const list = m.list;
    if (r === 80) {
      if (q.won) return this.finish('Planet saved • Six down');
      if (t > q.wait && (!g.boss || g.boss.dead)) {
        s.boss = 24 + q.n;
        g.spawnBoss();
        q.wait = t + 8;
      }
      return;
    }
    if (street(r)) {
      if (t >= q.lastPaid + 10) {
        q.lastPaid = t;
        for (const u of Object.values(m.s.players))
          u.cash += q.owned.reduce((x, i) => x + (q.lost.includes(i) ? 0 : 12 + q.levels[i] * 6), 0);
      }
      if (t > q.weather) {
        q.weather = t + 24;
        q.alarm = t + 9;
        this.say('Weather warning', 'Spaghetti tornado • falling furniture');
      }
      if (t < q.alarm && t > q.alarmAt) {
        q.alarmAt = t + 1.5;
        for (const [, a] of list) this.warn('fridge', a.pos, 3.5, 1.3, 20);
      }
      if (q.heat) {
        const target = q.offender ?? s.seats[0] ?? 0,
          p = this.who(target)?.pos || g.player.pos;
        const d = Math.hypot(q.police[0] - p.x, q.police[1] - p.z);
        if (d < 2.6 && t > q.ticket) {
          const u = m.s.players[target] || m.s.players[0];
          u.cash = Math.max(0, u.cash - 15);
          q.heat--;
          q.ticket = t + 4;
          this.say('Speeding ticket', '−$15 • Escape via subway');
        } else if (d > 1) {
          q.police[0] += ((p.x - q.police[0]) / d) * dt * (4 + q.heat);
          q.police[1] += ((p.z - q.police[1]) / d) * dt * (4 + q.heat);
        }
      }
      return;
    }
    if (undead(r)) {
      if (q.extract) {
        g.z.wait = 6;
        return;
      }
      if (q.stop === 1) {
        q.core -= g.clowns.filter((c) => !c.dead && near(c.pos, 0, 0, 4)).length * dt * 2;
        if (q.core <= 0) return this.finish('Chicken stolen', -1);
      }
      if (t > q.alarmAt) {
        q.alarmAt = t + 9;
        if (q.stop === 3) this.signal('lift', { v: 14 });
        if (q.stop === 4) for (const [, a] of list) this.warn('scooter', a.pos, 3.5, 1.1, 23);
      }
      if (g.z?.wait > 0 && g.z.left === 0 && g.z.round >= (r === 79 ? 10 : 3)) {
        q.extract = true;
        goal(q, 0, 12);
        this.signal('line', { i: 32, phase: 1 });
        this.say('Evacuation', 'L under the helicopter');
      }
      return;
    }
    if (r === 67) {
      const a = this.who(q.carrier);
      if (!a) q.carrier = -1;
      else if (a.pos.z * (q.carrier % 2 ? -1 : 1) > 12) {
        const u = m.s.players[q.carrier];
        u.points += 9;
        q.carrier = -1;
        q.next = t + 2;
        goal(q, 0, 0, 3);
      }
    }
    if (r === 69 && t > q.wait) {
      q.wait = t + 12;
      this.smash(q.n++ % 6, 110);
      if (q.n >= 6) {
        q.lost = [];
        q.wreck.fill(0);
        q.cracks.fill(0);
      }
    }
    if (r === 71) {
      if (!s.seats.includes(0)) s.seats = [0];
      if (near(g.player.pos, q.x, q.z, 4)) {
        q.n++;
        m.s.players[0].points += 4;
        goal(q, ...docks[q.n % 4]);
        if (q.n === 6) return this.finish('Touchdown', 0);
      }
      if (t > q.wait) {
        q.wait = t + 7;
        for (const [id] of list)
          if (id) {
            if (q.braced[id] > t) m.s.players[id].points += 4;
            else m.emit('impact', { to: id, kick: [10, 13, 7], d: 19 });
          }
      }
    }
    if (r === 72 && (!this.who(q.suspect) || q.suspect < 0))
      q.suspect = list[Math.floor(Math.random() * list.length)][0];
    if (r === 73 && t > q.wait) {
      q.wait = t + 5;
      m.s.players[0].points += 1;
    }
    if (r === 70 && q.pins === 1023) q.pins = 0;
    for (const [id, a] of list) {
      const u = m.s.players[id],
        p = a.pos;
      if (r === 69 && t > (u.tax || 0)) {
        u.tax = t + 2;
        if (p.y > 3.8) u.points++;
        else m.emit('impact', { to: id, d: 12 });
      }
      if (u.flight > t && r === 68) {
        const i = lots.findIndex(([x, z], j) => near(p, x, z, 5) && !q.lost.includes(j));
        if (i >= 0) {
          this.smash(i, 110);
          u.points += Math.min(8, 3 + Math.floor((u.flight - t) * 2));
          u.flight = 0;
          if (q.lost.length === 6) {
            q.lost = [];
            q.wreck.fill(0);
            q.cracks.fill(0);
          }
        }
      }
      if (u.flight > t && r === 70)
        this.bowls.forEach((pin, i) => {
          if (!((q.pins >> i) & 1) && near(p, pin.position.x, pin.position.z, 1.7)) {
            q.pins |= 1 << i;
            (m.s.players[u.bowler] || u).points += 2;
          }
        });
    }
  },
  wrongHud() {
    const { s, m, mode: r, t, g } = this,
      q = s.why,
      p = g.player.pos;
    if (street(r)) {
      const i = lots.findIndex(([x, z]) => near(p, x, z, 4.4));
      const k = q.fleet.findIndex((c) => near(p, c.x, c.z, 3.5));
      if (r >= 81) return this.metroHUD(i, k);
      const action = s.seats.includes(m.id)
        ? 'L exit'
        : i >= 0
          ? q.lost.includes(i)
            ? 'L rebuild'
            : q.owned.includes(i) || this.me.cash < 80
              ? 'L work +$35'
              : 'L buy $80'
          : k >= 0
            ? 'L steal ' + driveNames[k % 4]
            : q.owned.length >= 3
              ? 'L metro at either end'
              : 'Find a shop • ' + dist(p, [q.x, q.z]) + ' m';
      return action + ' • ' + q.owned.length + '/3 deeds • Heat ' + q.heat;
    }
    if (undead(r))
      return q.extract
        ? 'L board • ' + dist(p, [0, 12]) + ' m'
        : stops[q.stop] +
            ' • ' +
            q.help +
            ' saved • ' +
            (q.stop === 1 ? 'Chicken ' + Math.ceil(q.core) + '% • ' : '') +
            (q.choice ? 'Tier ' + q.cache : 'L rescue by beacon or loot red cache');
    if (r === 67) return q.carrier === m.id ? 'Deliver to ' + (m.id % 2 ? '−Z' : '+Z') : 'L grab or tackle';
    if (r === 71)
      return m.id === 0
        ? 'Fly through beacons • ' + q.n + '/6'
        : 'L brace • turbulence in ' + Math.max(0, Math.ceil(q.wait - t));
    if (r === 72)
      return q.suspect === m.id ? 'THIEF • L burgle • ' + q.n + '/4' : 'WATCH • L arrest nearest suspect';
    if (r === 80) return heads[Math.min(5, q.n)] + ' • ' + q.n + '/6';
    return modes[r][2];
  },
};
