import { appeals, answer } from './appealPlus.js';
import { Vector3 as V } from 'three';
import { bases } from './leagueData.js';
import { worlds, events, hub, bosses, chain, guns, rides, pairs, combos, places } from './complaintData.js';
import { ComplaintArt } from './complaintArt.js';
import { ComplaintFight } from './complaintFight.js';
import { NightJobs } from './nightJobs.js';
import { NetworkTV } from './networkTV.js';
const gap = (p, x, z) => Math.hypot(p.x - x, p.z - z);
const businesses = [
  [0, -64],
  [62, 0],
  [0, 65],
  [-63, 0],
];
const corners = [
  [-18, 0],
  [18, 0],
  [0, -24],
  [0, 24],
];
const stops = [
  'Power plant',
  'Soup kitchen',
  'Auto turret',
  'Clinic',
  'Railway',
  'Bunker',
  'Lab',
  'Rescue truck',
  'Robot',
];
const cue = ['Take the register', 'Mop the spill', 'Fill the freezer', 'Smile at the mob', 'Clock out'];
const spots = [
  [0, -8],
  [6, 3],
  [-5, 8],
  [5, -6],
  [-6, -3],
  [0, 9],
];
const chaosTypes = [
  'Rain',
  'Lift',
  'Hail',
  'Slow',
  'Ice',
  'Cash',
  'Magnet',
  'Meteors',
  'Springs',
  'Vortex',
  'Wind',
  'Rewind',
];
export const Complaint = {
  ...NightJobs,
  ...ComplaintArt,
  ...ComplaintFight,
  ...NetworkTV,
  startComplaint() {
    const { m, s, mode: r } = this,
      q = s.why,
      d = events[r - 159];
    this.startMetro();
    if (hub(r)) {
      q.fleet.push(
        ...q.fleet.slice(0, 4).map((a, i) => ({ ...a, x: i % 2 ? 18 : -18, z: i < 2 ? -13 : 13 })),
      );
      this.newCargo();
      const saved = m.host ? this.stats['town' + r] : null;
      q.levels = businesses.map((_, i) => Math.min(4, Math.max(0, saved?.[i] | 0)));
    } else q.fleet.length = 4;
    Object.assign(q, {
      shattered: {},
      theme: d.theme,
      chief: d.boss,
      game: r < 174 ? r - 159 : hub(r) ? 20 : r >= 191 ? 21 : 15 + ((r - 174) % 5),
      heat: 0,
      chapter: 0,
      stageAt: 0,
      chain: -1,
      nextLink: 0,
      nextMob: 9,
      nextSwap: 12,
      nextRent: 12,
      bulletin: '',
      ticker: 0,
      news: [],
      mayor: -1,
      elite: 0,
      shots: 0,
      chaos: 0,
      rating: 100,
      rounds: 0,
      actor: 0,
      intern: 0,
      quizEnd: 0,
      escort: -10,
      beacon: 0,
      passengers: [],
      task: -1,
      carrier: -1,
      warpAt: 0,
      training: [0, 0, 0],
      grid: 100,
      shiftAt: 10,
      buildings: [],
      stock: r >= 174 && r <= 188 ? 20 : 100,
    });
    for (const [id, u] of Object.entries(m.s.players))
      Object.assign(u, {
        gun: (this.c.arm + Number(id) * 3) % 15,
        claims: 0,
        lap: 0,
        form: 0,
        genes: [],
        combo: -1,
        comboAt: 0,
        disguise: 0,
        intern: 0,
        air: 0,
        kos: 0,
        spawned: 0,
      });
    for (const u of Object.values(m.s.players)) {
      u.genes = (this.c.fusions || []).slice();
      u.combo = u.genes[0] ?? -1;
      u.comboAt = this.t + 22;
    }
    this.markGoal();
  },
  markGoal() {
    const q = this.s.why;
    [q.x, q.z] = spots[(q.beacon * 5 + q.theme) % spots.length];
    q.icon = (q.beacon + q.theme) % 20;
    if (q.game === 2) {
      q.x = 0;
      q.z = q.escort;
    }
    if (q.game === 4) {
      q.x = 0;
      q.z = q.owner < 0 ? 4 : q.owner % 2 ? 10 : -10;
    }
  },
  headline(text, channel = 'News') {
    const q = this.s.why;
    q.bulletin = 'WHY ' + channel + '   /   ' + text;
    q.ticker = this.t + 4;
    q.news.push(q.bulletin);
    if (q.news.length > 6) q.news.shift();
  },
  travel(id, side) {
    const { s, m, t } = this,
      q = s.why;
    if (q.warpAt > t || s.raid >= 0) return;
    q.warpAt = t + 5;
    q.theme = (q.theme + [1, 14, 5, 7][side]) % 15;
    q.stageAt = t;
    q.beacon++;
    this.markGoal();
    s.place = places[q.theme];
    m.s.map = bases[s.place];
    s.broken = [];
    s.objects = [];
    s.alerts = [];
    s.stress = {};
    s.falls = {};
    s.pillars = {};
    s.seats = [];
    q.fleet.forEach((c) => (c.driver = -1));
    q.passengers = [];
    this.engines = [];
    m.setupMap();
    for (const [key] of m.list) m.emit('warp', { to: key, at: [key - 3, 2, 5] });
    this.headline('P' + (id + 1) + ' took everyone to ' + worlds[q.theme]);
  },
  grant(id, index) {
    const u = this.m.s.players[id],
      q = this.s.why;
    u.genes.push(index);
    if (u.genes.length > 3) u.genes.shift();
    u.combo = index;
    u.comboAt = this.t + 22;
    const p = this.who(id).pos;
    if (index === 0) this.signal('lift', { to: id, v: 23 });
    if (index === 1) this.warn('freeze', p, 6, 1, 100, id);
    if (index === 3 || index === 6)
      for (let i = -1; i <= 1; i++) this.object('clone', p.clone().add(new V(i, 0, 0)), id, 12);
    if (index === 5) {
      u.gift = 2;
      u.expire = this.t + 6;
    }
    if (index === 7) this.object('hoop', p, id, 16);
    if (index === 9) this.object('turret', p, id, 20);
    this.headline(pairs[index] + ' = ' + combos[index], 'Shopping');
  },
  claim(id) {
    const { s, m, t, g } = this,
      q = s.why,
      k = q.game,
      u = m.s.players[id],
      p = this.who(id).pos;
    q.team++;
    this.shiftClaim(id);
    q.beacon++;
    u.lap++;
    u.cash += 35;
    u.points += 3;
    this.grant(id, (q.beacon + q.theme) % 10);
    if (k === 1) {
      q.lastPunch = t;
      q.actor = (q.actor + 1) % Math.max(1, m.list.length);
      this.warn('pop', p, 5, 0.6, 150, id);
    }
    if (k === 4) q.owner = -1;
    if (k === 5) u.cash += 24;
    if (k === 7) q.actor = id;
    if (k === 8) {
      q.mayor = id;
      this.headline('Hostile takeover by P' + (id + 1), 'Investigates');
    }
    if (k === 10 || k === 16) {
      for (const c of q.fleet) c.hp = Math.min(420, c.hp + 90);
      this.signal('heal', { n: 18 });
    }
    if (k === 11) u.disguise = 0;
    if (k === 14) for (let i = 0; i < Math.min(6, q.team); i++) this.reinforce('runner', p);
    if (k === 15) {
      const j = (q.team - 1) % 9;
      this.object(
        ['pad', 'hoop', 'turret', 'wall', 'pad', 'fence', 'turret', 'clone', 'turret'][j],
        p.clone(),
        id,
        150,
      );
      if (j === 1 || j === 3) this.signal('heal', { n: 55 });
      this.headline(stops[j] + ' online', 'News');
    }
    if (k === 17 || k === 19) q.rating = Math.min(100, q.rating + 16);
    if (k === 21) {
      if (q.chief === 3 && g.boss && !g.boss.dead) {
        q.naps = (q.naps || 0) + 1;
        if (q.naps >= 3) return this.finish('Nap time • The toddler finally fell asleep');
        this.headline('Lullaby ' + q.naps + '/3 • reach the next ring');
      }
      s.armor = 0;
      if (g.boss && !g.boss.dead) {
        g.boss.stun = 2;
        g.damage(g.boss, Math.ceil(g.boss.max * 0.1), { by: id, label: 'Appeal granted' });
      }
    }
    if (k === 20) this.object(['turret', 'hoop', 'pad', 'clone'][q.team % 4], p.clone(), id, 65);
    this.markGoal();
  },
  complaintUse(id) {
    const { m, t, s, g } = this,
      q = s.why,
      k = q.game,
      u = m.s.players[id],
      p = this.who(id).pos;
    if (k === 21 && answer(this, id)) return;
    if (q.passengers.includes(id) && u.cash >= 10 && q.fleet[0].hp < 400) {
      q.fleet[0].hp += 20;
      u.cash -= 10;
      return this.headline('Passenger repaired the bus', 'Sports');
    }
    if (q.passengers.includes(id)) {
      q.passengers = q.passengers.filter((x) => x !== id);
      return;
    }
    if (k === 13 && id === q.intern) {
      if (t < (u.cast || 0)) return;
      u.cast = t + 5;
      this.pressWhy(id);
      q.front = u.intern;
      u.gun %= 15;
      this.headline(chaosTypes[q.front], 'Weather');
      return;
    }
    if (k === 20) {
      const lot = businesses.findIndex(([x, z]) => gap(p, x, z) < 6);
      if (lot >= 0) {
        if (q.levels[lot] < 4 && u.cash >= 35) {
          q.levels[lot]++;
          u.cash -= 35;
          this.stats['town' + this.mode] = q.levels.slice();
          g.persist();
        }
        if (q.levels[lot] > 0) {
          this.grant(id, [9, 6, 3, 0][lot]);
          this.signal('heal', { n: 15 * q.levels[lot] });
        }
        return this.headline(
          ['Firehouse', 'Vinyl Club', 'Haunted Diner', 'Launch Pad'][lot] +
            ' • ' +
            q.levels[lot] +
            '/4 • $35 per upgrade',
        );
      }
      const side = corners.findIndex(([x, z]) => gap(p, x, z) < 4);
      if (side >= 0) return this.travel(id, side);
    }
    if (gap(p, 0, 0) < 2.6 && !s.seats.includes(id)) {
      if (q.chain < 0) {
        q.chain = 0;
        q.nextLink = t + 4;
        q.thief = id;
        this.headline(chain[0], 'Investigates');
      }
      if (t >= q.ready) {
        q.ready = t + 5;
        q.press++;
        u.presses++;
        this.pressWhy(id);
        q.front = this.c.recipe ?? 0;
        u.gun %= 15;
      }
      return;
    }
    const near = gap(p, q.x, q.z) < 3.6,
      driving = s.seats.includes(id);
    if (k === 4 && near && q.owner < 0) {
      q.owner = id;
      this.markGoal();
      return;
    }
    if (k === 4 && q.owner >= 0 && q.owner !== id && this.who(q.owner)?.pos.distanceTo(p) < 3.6) {
      q.owner = id;
      this.markGoal();
      return;
    }
    if ((k === 3 || k === 12) && near && !driving) {
      this.signal('lift', { to: id, v: 20 });
      return;
    }
    if (near && ![2, 3, 6, 12, 13].includes(k)) {
      if ((k === 10 || k === 16) && !driving)
        return this.say('Where is your ride?', 'L beside a parked vehicle');
      if (k === 7 && id !== q.actor && this.who(q.actor)?.hp > 0)
        return this.headline('Intercept P' + (q.actor + 1) + ' to take the lead', 'Sports');
      if (k === 1 && m.list.sort(([a], [b]) => a - b)[q.actor % m.list.length]?.[0] !== id) return;
      if (k === 4 && q.owner !== id) return;
      if (k === 21 && q.quizEnd > t) {
        q.quizEnd = 0;
        this.headline('Correct! The answer was basketball.');
      }
      return this.claim(id);
    }
    if (driving) return this.boardFleet(id);
    const bus = q.fleet[0];
    if ((k === 10 || k === 16) && bus.driver >= 0 && gap(p, bus.x, bus.z) < 4) {
      q.passengers.push(id);
      return;
    }
    if (this.boardFleet(id)) return;
    if (k === 11) u.disguise = u.disguise ? 0 : 1 + (u.gun % 6);
    if (k === 18 && u.recruited) this.sendHorde(id);
  },
  reinforce(type, p) {
    if (this.g.clowns.length < 24) this.g.spawn(type, p.clone().add(new V(Math.random() * 4 - 2, 1, 2)));
  },
  sendHorde(id) {
    const u = this.m.s.players[id];
    if (this.t < (u.haunt || 0)) return;
    u.haunt = this.t + 4;
    u.spawned++;
    u.recruited = true;
    const target = this.m.list.find(([i, p]) => i !== id && p.hp > 0);
    if (target) {
      this.reinforce(u.spawned > 3 ? 'brute' : 'runner', target[1].pos);
      if (u.spawned > 6) this.warn('implosion', target[1].pos, 4, 1, 15);
    }
    this.headline('P' + (id + 1) + ' joined the horde • rank ' + u.spawned);
  },
  complaintKill(c, id, boss) {
    const { s, m } = this,
      q = s.why,
      u = m.s.players[id];
    if (u) {
      u.kos++;
      if (u.comboAt > this.t && u.combo === 9) this.object('wall', c.pos.clone(), id, 7);
    }
    if (boss != null) {
      q.bossDown = true;
      this.headline(bosses[q.chief] + ' has left the building', 'Sports');
    }
    if (c.occupation === 10)
      for (const other of this.g.clowns)
        if (!other.dead && other !== c) {
          other.kick.add(this.who(id)?.pos.clone().sub(other.pos).normalize().multiplyScalar(12) || new V());
          other.hp += 22;
          break;
        }
    if (q.game === 17) q.rating = Math.min(100, q.rating + 1);
  },
  chainTick() {
    const { s, t, m, g } = this,
      q = s.why;
    if (q.chain < 0 || q.chain >= 13 || t < q.nextLink) return;
    q.nextLink = t + 4;
    const n = ++q.chain;
    this.headline(chain[n], 'Investigates');
    for (const [id, p] of m.list) {
      if (n === 1 || n === 5 || n === 12) this.reinforce(n === 5 ? 'walker' : 'runner', p.pos);
      if ([2, 6, 7, 8].includes(n)) this.warn(['piano', 'fridge', 'pop'][n % 3], p.pos, 4, 1.35, 24);
      if (n === 3) m.s.players[id].mute = t + 2;
      if (n === 4) this.object('fence', p.pos.clone(), id, 6);
      if (n === 9) this.signal('lift', { to: id, v: 19 });
      if (n === 11) this.warn('implosion', p.pos, 5, 1, 22);
    }
    if (n === 10) {
      q.until = t + 15;
      q.front = 9;
      q.nextPulse = t;
    }
    if (n === 13) {
      q.chaos++;
      if (s.raid < 0 && (!g.boss || g.boss.dead)) {
        q.bossDown = false;
        g.spawnBoss();
      }
    }
  },
  complaintTick(dt) {
    const { m, t, s, g } = this,
      q = s.why,
      k = q.game,
      people = m.list,
      me = this.me,
      p = g.player;
    appeals(this);
    this.drawComplaint(dt);
    this.shiftTick(dt);
    if (q.loads) {
      this.cargoTick(dt);
      if (m.host && t >= q.nextRent) {
        q.nextRent = t + 15;
        for (const u of Object.values(m.s.players))
          u.cash += q.levels.slice(0, 4).reduce((a, b) => a + 5 * b, 0);
      }
    }
    this.newsTick();
    if (q.passengers.includes(m.id)) {
      const bus = q.fleet[0];
      p.pos.set(bus.x + 1, bus.y + 1, bus.z);
      p.vel.set(0, 0, 0);
    }
    if (k === 0) {
      people.sort(([a], [b]) => a - b);
      const i = people.findIndex(([id]) => id === m.id);
      for (const pos of [i - 1, i + 1]) {
        const other = people[pos]?.[1];
        if (!other) continue;
        const v = other.pos.clone().sub(p.pos),
          l = v.length();
        if (l > 5) p.vel.addScaledVector(v.normalize(), Math.min(70, (l - 5) * 12) * dt);
      }
    }
    if (!m.host) return;
    if (!m.z && g.clock < 30) g.clock = 1200;
    this.chainTick();
    if (q.quizEnd && t >= q.quizEnd) {
      q.quizEnd = 0;
      for (const [id, a] of people) this.warn('fridge', a.pos, 4, 1, 22);
    }
    if (q.passengers.length && q.fleet[0].driver < 0) q.passengers = [];
    if (k === 4 && q.owner >= 0 && !(this.who(q.owner)?.hp > 0)) {
      q.owner = -1;
      this.markGoal();
    }
    if (k === 1 && q.team < 5 && t > q.nextMob) {
      q.nextMob = t + 5;
      this.reinforce('runner', new V(q.x, 1, q.z));
    }
    if (k === 2) {
      if (people.some(([, a]) => gap(a.pos, 0, q.escort) < 5)) q.escort += dt * 1.4;
      if (g.clowns.some((c) => !c.dead && gap(c.pos, 0, q.escort) < 2.5)) q.stock -= dt * 7;
      q.z = q.escort;
      if (q.stock <= 0) return this.finish('Nugget eaten', -1);
      if (q.escort >= 11) return this.finish('Nugget delivered');
    }
    if (k === 13) {
      if (!this.who(q.intern)) q.intern = people[0][0];
      if (
        people.some(([id]) => id !== q.intern) &&
        people.filter(([id]) => id !== q.intern).every(([, a]) => a.hp <= 0)
      )
        return this.finish('The intern wins', q.intern);
    }
    if (k === 6 || k === 13) {
      if (t >= (k === 6 ? 60 : 75))
        return this.finish(
          k === 6 ? 'Outside wins' : 'Intern fired',
          k === 13
            ? people.filter(([id]) => id !== q.intern).sort((a, b) => b[1].hp - a[1].hp)[0]?.[0]
            : undefined,
        );
      if (k === 6 && t >= q.nextMob) {
        q.nextMob = t + 3;
        this.reinforce('brute', new V(1, 1, -8));
      }
    }
    if (k === 9 && t >= q.nextSwap) {
      q.nextSwap = t + 10;
      const snap = people.map(([id, a]) => [m.s.players[id].gun, a.pos.toArray()]);
      people.forEach(([id], i) => {
        const [gun, at] = snap[(i + 1) % snap.length];
        m.s.players[id].gun = gun;
        m.emit('warp', { to: id, at });
      });
      q.chapter++;
      this.headline('New seat. New problem.', 'Sports');
    }
    if (k === 7 && !(this.who(q.actor)?.hp > 0)) q.actor = people.find(([, a]) => a.hp > 0)?.[0] ?? 0;
    if (k === 8 && t >= q.nextRent) {
      q.nextRent = t + 5;
      const u = m.s.players[q.mayor < 0 ? 0 : q.mayor];
      if (u) {
        u.cash += 45;
        u.claims += 1;
      }
    }
    if ([17, 19].includes(k)) {
      q.rating -= dt * (0.25 + Math.min(0.9, g.clowns.length * 0.09));
      if (q.rating <= 0) return this.finish('One star. Manager eaten.', -1);
    }
    if (k === 21 && !m.z && t >= 4 && !q.bossDown && s.raid < 0 && (!g.boss || g.boss.dead)) g.spawnBoss();
    for (const [id, a] of people) {
      const u = m.s.players[id];
      if (!u) continue;
      if (k === 18 && a.hp <= 0 && !u.recruited) this.sendHorde(id);
      if (k === 18 && a.hp > 0 && u.recruited) u.recruited = false;
      if (a.hp <= 0) continue;
      const driving = s.seats.includes(id);
      if (k === 3 || k === 12) {
        if (a.pos.y > 1) {
          u.air = Math.max(u.air, a.pos.y);
          u.claims += dt * 14;
        } else if (u.air > 2) {
          u.claims += u.air * 2;
          if (u.air > 6) u.form |= 1;
          if (u.air > 9) u.form |= 4;
          u.air = 0;
        }
        if (driving && q.fleet.some((c) => c.driver === id && c.speed > 5)) u.form |= 2;
        if (k === 3 && u.claims >= 240) return this.finish('Claim approved', id);
        if (k === 12 && u.form === 7) return this.finish('Gold medal');
      }
      if (k === 16 && q.fleet[0].hp <= 0) q.fleet[0].hp = 65;
      if (k === 5) {
        const d = Math.hypot(a.pos.x - (u.px ?? a.pos.x), a.pos.z - (u.pz ?? a.pos.z));
        u.px = a.pos.x;
        u.pz = a.pos.z;
        u.cash = Math.max(0, u.cash - Math.min(1, d) * 1.2);
        if (!people.some(([i]) => m.s.players[i].cash > 0)) return this.finish('Bankrupt', -1);
      }
      if ((k === 10 || k === 16) && driving && gap(a.pos, q.x, q.z) < 3 && t > (u.laneAt || 0)) {
        u.laneAt = t + 1;
        this.claim(id);
      }
      if (k === 8 && u.claims >= 8) return this.finish('Golden parachute', id);
      if (m.pvp && u.lap >= (k === 4 || k === 8 ? 3 : 4)) return this.finish('Contract fulfilled', id);
    }
    if (m.z && g.z.round > q.rounds) {
      q.rounds = g.z.round;
      if (q.rounds % 5 === 0) {
        const threat = q.training.indexOf(Math.max(...q.training));
        q.elite = 1 + threat;
        q.mayor = (q.rounds * 3) % 15;
        this.headline(['Roof access granted', 'Blast armor issued', 'Roadblocks approved'][threat], 'News');
        if (k === 15) this.object('fence', new V(0, 0, -4), 0, 21);
      }
    }
    if (m.z && g.z.wait > 0 && g.z.round > 0 && g.z.left === 0) {
      if (k === 21 && q.bossDown) return this.finish(this.chiefName() + ' retired');
      if (k >= 15 && k <= 19 && q.team >= this.required() && g.z.round >= 5)
        return this.finish('Shift survived');
    }
    if (k === 20 && q.bossDown && q.chain === 13) return this.finish('Dennis made it home');
    if (k === 21 && !m.z && q.bossDown) return this.finish(this.chiefName() + ' retired');
    if (!m.z && !m.pvp && [0, 1, 5, 10, 14].includes(k) && q.team >= this.required())
      return this.finish('Complaint dismissed');
  },
  required() {
    return [4, 5, 1, 1, 3, 5, 1, 4, 3, 4, 4, 4, 3, 1, 5, 9, 4, 6, 3, 5][this.s.why.game] || 1;
  },
  complaintHUD() {
    const { m, t, s, me: u } = this,
      q = s.why,
      k = q.game,
      p = this.g.player.pos,
      d = Math.round(gap(p, q.x, q.z));
    const car = q.fleet.find((c) => c.driver === m.id),
      close = q.fleet.some((c) => gap(p, c.x, c.z) < 3.6);
    const key =
      k === 20
        ? 'L center • steal hot dog / portals ±18x ±24z'
        : k === 21
          ? 'L strip armor'
          : k === 1
            ? 'P' + (1 + q.actor) + ' L punch'
            : k === 2
              ? 'Escort ' + Math.ceil(q.stock) + '%'
              : k === 3
                ? '$' + Math.floor(u.claims) + '/240 • L launch'
                : k === 4
                  ? q.owner < 0
                    ? 'L take cart'
                    : 'P' + (q.owner + 1) + ' owns cart'
                  : k === 6
                    ? 'Safe radius ' + Math.floor(4 + t * 0.2) + 'm'
                    : k === 7
                      ? m.id === q.actor
                        ? 'L collect rings'
                        : 'Hunt P' + (q.actor + 1)
                      : k === 8
                        ? 'CEO P' + (1 + Math.max(q.mayor, 0))
                        : k === 12
                          ? 'Jump • drive • fall ' + [1, 2, 4].filter((b) => u.form & b).length + '/3'
                          : k === 13
                            ? 'P1 casts ' + chaosTypes[u.intern]
                            : k === 15
                              ? stops[q.team % 9]
                              : k === 19
                                ? cue[q.team % 5]
                                : k === 18 && u.recruited
                                  ? 'L spawn undead'
                                  : k === 16 || k === 10
                                    ? 'Drive to ring'
                                    : 'L at ring';
    const label = car
      ? rides[this.carIndex(q.fleet.indexOf(car))] + ' • L exit' + (q.loads ? ' • J tow' : '')
      : close
        ? 'L drive'
        : key;
    return [
      worlds[q.theme],
      q.quizEnd > t
        ? 'Pop quiz! L in ring'
        : k === 21 && q.chief === 3
          ? 'L lullaby ' + (q.naps || 0) + '/3'
          : k === 11 && u.disguise
            ? 'J disguise ' + u.disguise + '/6'
            : label,
      k === 20
        ? q.chain < 0
          ? 'Hot dog ready'
          : chain[q.chain]
        : k === 21
          ? this.chiefName()
          : k === 6 || k === 13
            ? Math.ceil((k === 6 ? 60 : 75) - t) + 's'
            : (m.pvp ? u.lap : q.team) + '/' + this.required(),
      d + 'm',
      k === 15
        ? 'Grid ' + q.grid + '%'
        : k === 16
          ? 'Fuel ' + Math.round(q.fuel) + '%'
          : k === 17 || k === 19
            ? '★ ' + Math.ceil(q.rating) + '%'
            : '',
      u.comboAt > t ? combos[u.combo] : '',
      'H ' + guns[u.gun] + ' • J next',
    ]
      .filter(Boolean)
      .join(' • ');
  },
  carIndex(i) {
    const q = this.s.why;
    return q.game === 20
      ? (i + this.c.ride) % 12
      : (q.game === 16 || q.game === 10) && i === 0
        ? 5
        : (i + this.c.ride) % 12;
  },
};
