import { Vector3 as V } from 'three';
import { Complaint } from './complaint.js';
import { Encore } from './encore.js';
import { routeFor, titans, weapons, perks } from './unnecessaryData.js';
import { ChaosCombat } from './chaosCombat.js';
import { ChaosScene } from './chaosScene.js';
const near = (p, x, z, r = 3) => Math.hypot(p.x - x, p.z - z) < r;
const city = (r) => [137, 138, 155, 156].includes(r);
const gifts = ['hoop', 'turret', 'wall', 'pad', 'fence'];
const events = [
  'Chair cyclone',
  'Alien audit',
  'No gravity',
  'Basketball eclipse',
  'Dance break',
  'Runaway traffic',
  'Giant tantrum',
  'Mirror town',
  'Walking ban',
  'Overtime horde',
  'Horsepower',
  'Folded court',
  'Jazz hands',
  'The claw',
  'Clone army',
  'Referee ball',
  '400 knees',
  'Cooking show',
  'Machinery',
  'Angry sun',
  'Button twins',
];
const assets = [
  [-6, -8],
  [6, -8],
  [-6, 7],
  [6, 7],
  [0, 11],
];
const jobs = [
  'Insurer • survive 45s',
  'Courier • claim two',
  'Button tester • press twice',
  'Medic • meet an ally',
];
const foods = ['Eggs', 'Mustard', 'Gum', 'Oats', 'Onions', 'Emergency pie'];
const instructions = [
  'Vault',
  'Furniture',
  'Escort',
  'Lasagna',
  'Wreaths',
  'Files',
  'Cash',
  'Chairs',
  'Giant',
  'RV',
  'Basket',
  'Battery',
];
export const Chaos = {
  ...Encore,
  ...Complaint,
  ...ChaosCombat,
  ...ChaosScene,
  openChaos() {
    const { mode: r, s, m } = this,
      q = s.why;
    if (city(r)) this.startWrong();
    const rule = routeFor(r);
    Object.assign(q, {
      lost: q.lost || [],
      chief: rule.boss,
      press: 0,
      ready: 0,
      act: -1,
      until: 0,
      show: 3,
      voice: 0,
      nextHazard: 6,
      spawn: 4,
      owner: -1,
      team: 0,
      stock: 100,
      flags: Array(5).fill(-1),
      escort: -10,
      beat: 8,
      mission: 0,
      round: 1,
      bossDown: false,
      deadline: 24,
      lastTouch: -1,
      hand: 0,
      tip: '',
      alert: 0,
      station: 0,
      endAt: 0,
      limit:
        [3, 25, 20, 5, 4, 6, 500, 6, 20, 20, 6, 5][r - 85] ||
        (r === 136 ? 10 : r >= 97 && r <= 107 ? 3 : rule.kind === 'zombies' ? 4 : 6),
    });
    for (const [id, u] of Object.entries(m.s.players)) {
      Object.assign(u, {
        stamps: 0,
        gun: (this.c.arm + Number(id) * 3) % 17,
        gift: -1,
        expire: 0,
        cover: 0,
        hold: 0,
        insurance: 1,
        charge: 0,
        side: 0,
      });
      if (r === 91) u.cash = 0;
    }
    q.crown = 0;
    q.recruits = 0;
    q.law = city(r) ? (this.stats.ordinance ?? -1) : -1;
    for (const [id, u] of Object.entries(m.s.players)) {
      u.assignment = (Number(id) + Math.floor(Math.random() * 4)) % 4;
      u.presses = 0;
      u.crowns = 0;
    }
    this.nextRing();
    if (r >= 159) this.startComplaint();
    else if (r >= 155) this.beginEncore();
  },
  nextRing() {
    const q = this.s.why,
      r = this.mode;
    const n = (q.mission * 5 + r) % 8,
      a = (n * Math.PI) / 4;
    q.x = Math.round(Math.cos(a) * 6);
    q.z = Math.round(Math.sin(a) * 9);
    q.icon = (q.mission + r) % 20;
    if (r === 85) {
      q.x = q.owner < 0 ? 6 : -6;
      q.z = q.owner < 0 ? -8 : 8;
    }
    if (r === 95) {
      [q.x, q.z] = assets[(q.mission * 3 + 1) % 5];
    }
    if (r === 86) {
      [q.x, q.z] = assets[q.mission % 5];
    }
    if ([87, 93, 94].includes(r)) {
      q.x = 0;
      q.z = q.escort;
    }
    if ((r >= 122 && r <= 135) || city(r) || r === 153) {
      q.icon = -1;
      q.x = q.z = 0;
    }
    if (this.m.z && q.team >= q.limit && !city(r)) {
      q.x = q.z = 0;
      q.icon = 16;
    }
  },
  chaosHUD() {
    const { s, mode: r, me: u, t, g } = this,
      q = s.why;
    if (!q) return '';
    const close = near(g.player.pos, 0, 0, 2.6);
    if (r === 153)
      return (
        (q.crown === this.m.id ? 'Kevin • L moon slam' : 'Hunt P' + (q.crown + 1)) +
        ' • ' +
        u.crowns +
        '/5 KOs'
      );
    if (r >= 159) return this.complaintHUD();
    if (r >= 155) return this.encoreHUD();
    if (r === 154 && u.recruited)
      return 'Undead • L send runner • ' + Math.max(0, Math.ceil((u.haunt || 0) - t)) + 's';
    const name = city(r)
      ? q.owned.length +
        '/3 deeds • ' +
        (q.bossDown ? 'L at train' : q.press ? 'Mayor' : 'Pass law at center')
      : r === 134
        ? 'WHY ' + Math.min(q.press, 5) + '/5'
        : r >= 122 && r <= 135
          ? this.chiefName()
          : r === 85 && q.owner === this.m.id
            ? 'Bank bag'
            : r === 95
              ? foods[q.mission % 6] + ' ' + u.stamps + '/6'
              : r === 86
                ? 'Majority ' + Math.floor(u.hold || 0) + '/25s'
                : r === 91
                  ? '$' + u.cash + '/500'
                  : [87, 93, 94].includes(r)
                    ? instructions[r - 85] +
                      ' ' +
                      Math.round(q.escort + 10) +
                      '/20 • ' +
                      Math.ceil(q.stock) +
                      ' HP'
                    : this.m.z && q.team >= q.limit
                      ? q.bossDown && q.clear
                        ? 'L center to evacuate'
                        : 'Hold through wave 3'
                      : (instructions[r - 85] || 'Rings') +
                        ' ' +
                        (this.m.pvp ? u.stamps : q.team) +
                        '/' +
                        q.limit;
    return [
      name,
      t < 12 && !u.bonusPaid && this.m.list.length > 1 ? jobs[u.assignment] : '',
      q.icon >= 0 ? 'L ' + Math.round(Math.hypot(g.player.pos.x - q.x, g.player.pos.z - q.z)) + 'm' : '',
      close
        ? q.ready > t
          ? 'Cooling ' + Math.ceil(q.ready - t)
          : 'L • WHY'
        : q.until > t
          ? events[q.act]
          : 'WHY at center',
      u.expire > t ? perks[u.gift] : '',
    ]
      .filter(Boolean)
      .join(' • ');
  },
  chaosRound(n) {
    this.s.why.round = n;
  },
  chaosKill(c, id, boss) {
    const { s, mode: r, t } = this,
      q = s.why;
    if (r >= 159) return this.complaintKill(c, id, boss);
    if (r >= 155) return this.encoreKill(c, id, boss);
    if (boss != null) {
      q.bossDown = true;
      if (r === 135 && q.stage < 2) {
        q.chief = [3, 11][q.stage++];
        q.bossDown = false;
        q.spawn = t + 4;
        this.say(['Eviction reversed', 'Moon repossessed'][q.stage - 1], this.chiefName() + ' is appealing');
      } else if (!this.m.z && !city(r)) q.endAt = t + 1;
    } else if (this.m.z && r === 104) q.stock = Math.min(100, q.stock + 3);
  },
  chaosUse(id, arm) {
    const { mode: r, s, m, t, g } = this,
      q = s.why,
      u = m.s.players[id],
      p = this.who(id).pos;
    const center = near(p, 0, 0, 2.6);
    if (r >= 159) return this.complaintUse(id);
    if (r >= 155 && !center) return this.encoreUse(id, arm);
    if (r === 153 && id === q.crown) {
      u.useAt = t + 3;
      this.signal('flash', { pos: p.toArray(), r: 9, color: '#ffa128' });
      for (const [to, other] of m.list)
        if (to !== id && other.pos.distanceTo(p) < 9)
          m.emit('impact', { to, by: id, kick: [0, 17, 0], d: 40 });
      return;
    }
    if (m.z && !city(r) && q.team >= q.limit && center && q.clear && q.bossDown)
      return this.finish('Everyone aboard • ' + routeFor(r).title);
    if (center || (q.act === 20 && q.until > t && near(p, -5, 5))) {
      if (t < q.ready) return;
      q.ready = t + 4;
      q.press++;
      u.presses++;
      q.lastTouch = id;
      this.pressWhy(id);
      return;
    }
    if (city(r)) {
      if (near(p, 0, 18, 4) || near(p, 0, -18, 4)) {
        if (q.owned.length >= 3 && q.press && q.bossDown && (!m.z || q.clear))
          return this.finish('Keys to Whyopolis');
        this.say('Train suspended', 'Three deeds, a law and a defeated mayor required');
        return;
      }
      return this.wrongAction(id, arm);
    }
    if (r === 86) {
      const slot = assets.findIndex(([x, z]) => near(p, x, z));
      if (slot < 0) return;
      q.flags[slot] = id;
      q.mission++;
      this.nextRing();
      return;
    }
    if (r >= 122 && r <= 135) {
      this.say('Wrong button', 'Try the big red one at center court');
      return;
    }
    if (!near(p, q.x, q.z, 3.5)) {
      if (r === 95) m.emit('impact', { to: id, snare: 1.3, d: 0 });
      this.say('Look for the ring', Math.round(Math.hypot(p.x - q.x, p.z - q.z)) + ' meters away');
      return;
    }
    if (m.z && q.team >= q.limit) return;
    if (r === 85) {
      if (q.owner < 0) {
        q.owner = id;
        this.nextRing();
        this.say('Bag stolen', 'Intercept the runner');
        return;
      }
      if (q.owner !== id) return;
      q.owner = -1;
    }
    if ([87, 93, 94].includes(r)) {
      if (r === 93) {
        if (m.list.length > 1 && id === q.lastLimb)
          return this.say('Other foot!', 'Another player has to move the next limb');
        q.lastLimb = id;
        q.escort += 2;
      } else if (r === 94) {
        q.fuel = Math.min(100, q.fuel + 35);
        q.stock = Math.min(100, q.stock + 12);
      } else q.stock = Math.min(100, q.stock + 4);
      this.nextRing();
      return;
    }
    if (r === 96) {
      if (q.stock < 30) return this.say('Flat battery', 'Gather together to recharge');
      q.stock -= 30;
    }
    if (r === 136) {
      q.anchor = [p.x, p.z];
      q.rope = t + 7;
    }
    if (r === 136 || r === 101) this.object(gifts[q.mission % 5], p.clone(), id, 90);
    if (r === 97) this.object(['wall', 'turret', 'pad'][q.mission], p.clone(), id, 45);
    if (r === 98 || r === 102 || r === 104) q.stock = 100;
    if (r === 100 || r === 105) this.signal('heal', { n: 30 });
    if (r === 99) this.signal('lift', { to: id, v: 16 });
    if (r === 103) for (const c of g.clowns) c.stun = 3;
    if (r === 106) this.m.wild.trigger(q.mission % 2);
    if (r === 107) for (const other of Object.values(m.s.players)) ((other.gift = 8), (other.expire = t + 8));
    if (r === 91) u.cash += 75;
    u.stamps++;
    u.points += 2;
    q.team++;
    q.mission++;
    this.signal('flash', { pos: p.toArray(), r: 3, color: '#38ffe4' });
    if (r === 90)
      for (const [k, a] of m.list)
        if (k !== id && near(a.pos, p.x, p.z, 5))
          m.s.players[k].stamps = Math.max(0, m.s.players[k].stamps - 1);
    this.nextRing();
    if (!m.z && (r === 91 ? u.cash >= 500 : (m.pvp ? u.stamps : q.team) >= q.limit))
      this.finish(routeFor(r).title + ' • Complete', m.pvp ? id : undefined);
  },
  pressWhy(id) {
    const { t, s, g, m } = this,
      q = s.why,
      u = m.s.players[id];
    const n = q.press,
      act = (q.act = (q.act + 1 + Math.floor(Math.random() * 20)) % 21);
    q.until = t + 9;
    q.deadline = t + 22;
    u.gun = (u.gun + 1 + Math.floor(Math.random() * 16)) % 17;
    u.gift = (u.gift + 1 + Math.floor(Math.random() * 10)) % 11;
    u.expire = t + 14;
    u.cover = 1;
    this.triggerWeather(events[act]);
    this.say(events[act] + ' + ' + this.weatherName(), weapons[u.gun] + ' + ' + perks[u.gift]);
    this.signal('flash', { pos: [0, 1, 0], r: 7, color: '#ff2460' });
    this.signal('radio', { i: n % 2 ? 2 : 10 });
    if (act === 1) for (const a of Object.values(m.s.players)) a.cash = Math.floor(a.cash * 0.7);
    if ([2, 6, 13, 16].includes(act)) this.signal('lift', { v: act === 13 ? 25 : 16 });
    if (act === 7 || act === 11)
      for (const [k, p] of m.list) m.emit('warp', { to: k, at: [-p.pos.x, 3, -p.pos.z] });
    if (act === 3 || act === 4) this.signal('turn');
    if (act === 5 || act === 18) m.wild.trigger(act % 2);
    if (act === 8) for (const [to] of m.list) m.emit('impact', { to, d: 0, snare: 2 });
    if (act === 9 || act === 14)
      for (let i = 0; i < 5 && g.clowns.length < 25; i++) g.spawn('runner', new V(i * 2 - 4, 1, -9));
    if (act === 12 || act === 17) this.signal('heal', { n: 50 });
    if (act === 15) this.object('hoop', new V(1, 0, 2), id, 12);
    if (act === 19 || act === 0)
      for (const [, p] of m.list) this.warn(act ? 'pop' : 'piano', p.pos.clone(), 5, 1.7, 30);
    if (city(this.mode)) {
      q.law = act;
      q.heat = act % 6;
      this.stats.ordinance = act;
      this.g.persist();
    }
  },

  chaosTick(dt) {
    const { s, m, t, g, mode: r } = this,
      q = s.why,
      rule = routeFor(r),
      p = g.player;
    if (city(r)) this.wrongTick(dt);
    if (r >= 159) {
      this.weatherTick(dt);
      return this.complaintTick(dt);
    }
    this.renderChaos();
    this.weatherTick(dt);
    if (r >= 155) return this.encoreTick(dt);
    const h = rule.prop;
    if (r === 98 && q.team < 3 && p.pos.y < 0.3 && q.stock < 50) p.vel.z += dt * 9;
    if (r === 102 && q.team < 3 && q.stock < 60) p.vel.multiplyScalar(Math.pow(0.12, dt));
    if (r === 104) p.vel.y += dt * 4;
    if (r === 88 || r === 98) {
      this.water.position.y =
        r === 88 ? 0.22 + 0.34 * Math.sin(t * 0.8) : Math.max(-0.2, 1.4 - q.stock * 0.023);
    }
    if (r === 108 || r === 139) {
      const level = Math.floor(t / 7);
      if (this.oldFloor !== level) {
        this.oldFloor = level;
        this.say(
          'Floor ' + (level + 1),
          ['Payroll', 'Returns', 'Lost and found', 'Unclaimed ankles'][level % 4],
        );
      }
    }
    if (city(r) && q.law >= 0) {
      if (q.law % 3 === 0) p.vel.y += dt * 3;
      if (q.law % 3 === 1) p.vel.x += dt * 6 * Math.sin(t * 0.6);
      if (q.law % 3 === 2 && p.pos.y < 0.1 && p.vel.y <= 0) p.vel.y = 5;
    }
    if (r === 136 && q.rope > t) {
      const delta = new V(q.anchor[0], 6, q.anchor[1]).sub(p.pos),
        length = delta.length();
      if (length > 7) {
        delta.divideScalar(length);
        const pull = Math.max(0, Math.min(45, (length - 7) * 6 - 2 * p.vel.dot(delta)));
        p.vel.addScaledVector(delta, dt * pull);
      }
    }
    if (q.until > t) {
      if (q.act === 10 || q.act === 16) p.vel.y += dt * 6;
      if (q.act === 4) p.vel.x += dt * 12 * Math.sin(t * 5);
    }
    if (h === 1) p.vel.addScaledVector(new V(-p.pos.x, 0, -p.pos.z).normalize(), dt * 6);
    if (h === 9 || h === 4) p.vel.y += dt * 5;
    if (h === 11) p.vel.x += dt * 11 * Math.sin(t);
    if (h === 12) p.vel.z += dt * 14 * Math.cos(t);
    if (h === 5 && p.pos.y < 0.3 && p.vel.y <= 0 && Math.abs(p.pos.x) > 3) p.vel.y = 12;
    if (!m.host) return;
    const live = m.list.filter(([, a]) => a.hp > 0);
    if (r === 153 && !this.who(q.crown)) q.crown = live[0]?.[0] ?? 0;
    for (const [id, a] of live) {
      const u = m.s.players[id];
      if (r === 154) u.recruited = false;
      if (
        !u.bonusPaid &&
        m.list.length > 1 &&
        [
          t > 45 && !u.knocked,
          u.stamps >= 2,
          u.presses >= 2,
          t > 8 && live.some(([k, b]) => k !== id && b.pos.distanceTo(a.pos) < 2),
        ][u.assignment]
      ) {
        u.bonusPaid = true;
        u.cash += 75;
        this.signal('honor', { to: id, title: jobs[u.assignment] });
      }
    }
    if (r === 154) for (const [id, a] of m.list) if (a.hp <= 0) m.s.players[id].recruited = true;
    if (q.endAt && t > q.endAt)
      return this.finish(r === 135 ? 'Credits survived' : this.chiefName() + ' defeated');
    if ([98, 102, 104].includes(r) && q.team < q.limit && q.stock < 25 && t > (q.sos || 0)) {
      q.sos = t + 10;
      this.say(
        ['Hull breach', 'Freezing pipes', 'Pressure dropping'][[98, 102, 104].indexOf(r)],
        'Get to the ring • ' + Math.ceil(q.stock / 1.4) + ' seconds',
      );
    }
    if (q.show < t) {
      const i = q.voice++;
      this.signal('radio', {
        i: i % 4 === 0 ? (i / 4) % 8 : i % 4 === 1 ? 8 + (Math.floor(i / 4) % 8) : 16 + ((r + i) % 20),
      });
      q.show = t + (i % 4 === 0 ? 4.8 : 14);
    }
    if (m.z && g.z.round >= 3 && g.z.wait > 0 && g.z.left === 0) {
      q.clear = true;
      g.z.wait = 6;
    }
    if (
      !m.z &&
      ((r >= 122 && r <= 135 && (r !== 134 || q.press >= 5)) ||
        (city(r) && q.press && q.owned.length >= 3)) &&
      !q.bossDown &&
      s.raid < 0 &&
      t > q.spawn &&
      (!g.boss || g.boss.dead)
    ) {
      s.boss = 24 + (q.chief % 6);
      g.spawnBoss();
      q.spawn = t + 8;
    }
    if (r === 85 && q.owner >= 0 && (!this.who(q.owner) || this.who(q.owner).hp <= 0)) {
      q.owner = -1;
      this.nextRing();
    }
    if (r === 86)
      for (const [id] of live) {
        const u = m.s.players[id];
        if (q.flags.filter((v) => v === id).length >= 3) {
          u.hold += dt;
          if (u.hold >= 25) return this.finish('Custody of the fridge', id);
        }
      }
    if ([87, 93, 94].includes(r)) {
      const close = live.filter(([, a]) => near(a.pos, 0, q.escort, 5));
      if (close.length && r !== 93 && (r !== 94 || q.fuel > 0)) {
        q.escort += dt * (r === 94 ? 1.15 : 0.8);
        q.fuel -= dt * 12;
      }
      q.stock -= dt * g.clowns.filter((c) => !c.dead && near(c.pos, 0, q.escort, 4)).length * 6;
      q.z = q.escort;
      if (q.stock <= 0) return this.finish('Insurance denied', -1);
      if (q.escort >= 10) return this.finish('Cargo delivered');
    }
    if (r === 96 && live.length && live.every(([, a]) => a.pos.distanceTo(live[0][1].pos) < 6))
      q.stock = Math.min(100, q.stock + dt * 6);
    if ([98, 102, 104].includes(r) && q.team < q.limit) {
      q.stock -= dt * (r === 98 ? 1 : r === 104 ? 1.4 : 1.2);
      if (q.stock <= 0) return this.finish('Systems offline', -1);
    }
    if (r === 92) {
      q.x = 7 * Math.cos(t * 0.76);
      q.z = 9 * Math.sin(t * 0.57);
      for (const [id, a] of live)
        if (near(a.pos, q.x, q.z, 1.3) && t > (m.s.players[id].ram || 0)) {
          m.s.players[id].ram = t + 2;
          m.emit('impact', { to: id, kick: [6, 8, -5], d: 12 });
        }
    }
    if (r === 91) {
      q.ax = 7 * Math.sin(t * 0.7);
      q.az = 10 * Math.cos(t * 0.5);
      for (const [id, a] of live)
        if (near(a.pos, q.ax, q.az, 2))
          m.s.players[id].cash = Math.max(0, m.s.players[id].cash - Math.ceil(dt * 65));
    }
    if (t > q.deadline && live.length && r !== 134) {
      q.deadline = t + 33;
      this.pressWhy(live[q.press % live.length][0]);
    }
    if (t > q.nextHazard) {
      q.nextHazard = t + 6;
      q.beat++;
      if ([87, 93, 94].includes(r) && g.clowns.length < 14) g.spawn('runner', new V(4, 0, q.escort + 3));
      for (const [id, a] of live) {
        const point = a.pos.clone();
        if (h === 0 || h === 2 || h === 4) this.signal('lift', { to: id, v: [14, 0, 10, 0, 19][h] });
        if (h === 6)
          m.emit('impact', {
            to: id,
            d: 0,
            kick: point.clone().normalize().multiplyScalar(13).setY(6).toArray(),
          });
        if (h === 8) m.emit('warp', { to: id, at: [-point.x, 2, -point.z] });
        if (h === 7) {
          const u = m.s.players[id];
          u.cash = Math.max(0, u.cash - 6);
          this.warn('shrapnel', point, 3, 1.7, 16);
        }
        if ([1, 3, 5, 9, 10, 11, 12, 13].includes(h))
          this.warn(h === 13 ? 'fridge' : 'piano', point, h === 10 ? 5 : 3.3, 1.4, 20);
        if ((h === 10 || r === 88) && point.y < 0.6) m.emit('impact', { to: id, d: 8, kick: [0, 9, 0] });
      }
    }
  },
};
