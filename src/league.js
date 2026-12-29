import { comicGear } from './comicGear.js';
import { oddGear } from './oddGear.js';
import { weapons } from './unnecessaryData.js';
import { specials } from './garage.js';
import { WorldTour } from './why.js';
import { attacks, isTown } from './whyData.js';
import { Garage } from './garage.js';
import { Fracture } from './fracture.js';
import { Broadcast } from './leagueTV.js';
import { disasters as spectacle } from './chaosFx.js';
import { World } from './leagueWorld.js';
import { makeArm } from './leagueGear.js';
import * as T from 'three';
import { $, UI } from './ui.js';
import { group, shape, gold, white, red, mint, black, bird } from './tour.js';
import {
  missions,
  arms,
  places,
  rides,
  raids,
  mutations,
  modes,
  dead,
  chapters,
  route,
  bases,
  jobs,
  campaign,
  disasters,
} from './leagueData.js';
import { district } from './district.js';
import { rideRig, deadRig } from './rides.js';
import { raidRig } from './raidRig.js';
import { Combat } from './leagueCombat.js';
import { City } from './leagueCity.js';
const V = T.Vector3;
export class League {
  constructor(m) {
    document.body.classList.add('inLeague');
    this.m = m;
    this.g = m.g;
    this.c = m.league;
    this.mode = this.c.mode;
    this.stats = m.g.save.league;
    const c = this.c;
    this.arm = c.arm;
    this.arms = group(this.g.cam);
    this.job = [3, 7, 10, 13, 14].includes(c.mode) ? 8 : 0;
    this.next = 0;
    this.nextChaos = [1e7, 30, 19, 10][c.rate];
    this.serial = 0;
    m.s.lg = {
      place: c.place,
      boss: c.boss,
      chapter: 0,
      raid: -1,
      rescued: 0,
      found: false,
      objects: [],
      alerts: [],
      mount: c.ride,
      ride: [0, 0, 4],
      yaw: Math.PI,
      seats: [],
      hp: 500,
      owner: 0,
      goal: 0,
      event: -1,
      until: 0,
      level: 0,
      attack: 0,
      phase: 0,
      tracker: 0,
      pillars: {},
      falls: {},
      stress: {},
      votes: {},
      broken: [],
      saves: 0,
    };
    for (const u of Object.values(m.s.players))
      Object.assign(u, { cash: 120, boost: [c.mutation], points: 0, stack: 0 });
    $('jobKey').hidden = $('actKey').hidden = false;
    const p = this.g.player;
    p.max += 5 * this.stats.skills[2] + (c.avatar === 2 ? 40 : 0);
    p.hp = p.max;
    if (!m.z) this.g.clock = this.mode >= 17 && !m.pvp ? 1200 : 240;
    if(this.mode>=205)return; if (this.mode >= 17) this.openWorld();
  }
  get s() {
    return this.m.s.lg;
  }
  get t() {
    return this.m.t;
  }
  get me() {
    return this.m.me;
  }
  who(id) {
    return id === this.m.id ? this.g.player : this.g.net.mates.get(id);
  }
  has(i, u = this.me) {
    return u?.boost?.includes(i);
  }
  say(text, sub) {
    this.m.emit('news', { text, sub });
  }
  signal(op, data = {}) {
    this.m.emit('league', { op, ...data });
  }
  award(title, xp = 20) {
    const a = this.stats;
    if (title && !a.titles.includes(title)) {
      a.titles.push(title);
      UI.add('★ ' + title, 'g');
      a.xp += 60;
    }
    a.xp += xp;
    this.g.persist();
  }
  event(e) {
    const a = this.stats,
      g = this.g;
    if (e.op === 'bullet') {
      const a = new V(...e.a),
        b = new V(...e.b),
        model = group(this.m.root);
      if (e.chicken) bird(model, white);
      else if ([2, 4, 9, 10, 15, 18].includes(e.i)) makeArm(model, e.i, this.c.skin).scale.setScalar(0.52);
      else {
        shape(model, [gold, red, mint, '#de6aff'][e.i % 4], 0, 0, 0, 0.34, 0.34, 0.34, 1);
        shape(model, white, 0, 0, 0.17, 0.12, 0.12, 0.45);
      }
      model.position.copy(a);
      if (e.chicken) model.scale.setScalar(0.42);
      this.m.objects.push({ m: model, a, b, i: -1, age: 0 });
    }
    if (e.op === 'train') {
      this.express = this.t;
      g.audio.sfx('whistle');
    }
    if (e.op === 'deed') {
      a.properties ??= [];
      if (!a.properties.includes(e.i)) {
        a.properties.push(e.i);
        this.award(
          'Landlord • ' + ['Showroom', 'Supermart', 'Boatyard', 'Laboratory', 'Apartment', 'Transit'][e.i],
          50,
        );
      }
    }
    if (e.op === 'ad') this.adUntil = this.t + 1.6;
    if (e.op === 'crater') {
      this.fallAt = this.t;
      g.shake(0.6);
      g.audio.sfx('explosion');
    }
    if (e.op === 'radio') this.radioLine(e.i);
    if (e.op === 'line' && this.mode < 85) this.line(e.i, e.phase);
    if (e.op === 'loot') {
      const d = Math.floor(Date.now() / 86400000),
        w = Math.floor(d / 7);
      if (a.day !== d) {
        a.day = d;
        a.daily = 0;
      }
      if (a.week !== w) {
        a.week = w;
        a.weekly = 0;
      }
      a.kills++;
      a.daily++;
      if (e.arm != null) a.master[e.arm] = (a.master[e.arm] || 0) + 1;
      if (e.boss != null) {
        if (!a.cups.includes(e.boss)) a.cups.push(e.boss);
        a.weekly++;
        g.audio.sfx('crowd');
      }
      this.award(
        a.daily === 5
          ? 'Daily • Five down'
          : a.weekly === 3 && e.boss != null
            ? 'Weekly • Hat trick'
            : e.boss === 0 && e.arm === 4
              ? 'Grandma’s Favorite'
              : null,
        e.boss != null ? 170 : 14,
      );
    }
    if (e.op === 'voice') {
      g.audio.sfx(this.c.voice ? 'horn' : 'whistle', { rate: 0.7 + 0.06 * e.i });
      this.award(null, 3);
    }

    if (e.op === 'honor') {
      this.award(e.title);
      const week = Math.floor(Date.now() / 604800000);
      if (this.mode === [79, 80, 65, 74, 66, 78][week % 6] && a.spotlight !== week) {
        a.spotlight = week;
        this.award('Weekly headliner', 200);
      }
    }
    if (e.op === 'heal') g.player.hp = Math.min(g.player.max, g.player.hp + e.n);
    if (e.op === 'turn') g.player.yaw += Math.PI;
    if (e.op === 'lift') g.player.vel.y = e.v;
    if (e.op === 'scene') this.playScene(e.index);
    if (e.op === 'raid') {
      if (this.mode >= 157) return;
      if (this.mode >= 85) this.radioLine(16 + (this.s.why.chief % 20));
      else this.line(e.i, 0);
      if (e.i >= 24) this.intro = this.t;
      g.audio.sfx('laugh', { rate: 0.5 + e.i * 0.09 });
      this.m.record(this.mode >= 85 ? this.chiefName() : raids[e.i]);
      g.shake(0.28);
    }
    if (e.op === 'flash') {
      g.fx.ring(new V(...e.pos), e.r, e.color);
      g.audio.sfx('dunk', { rate: 1 + e.r * 0.05 });
    }
  }
  raidRound(n) {
    if (this.mode >= 159) return this.mode >= 191 ? n === 1 : this.mode === 190 ? false : n % 5 === 0;
    if (this.mode === 158) return true;
    if (this.mode === 156) return n % 3 === 0;
    if (this.mode >= 85) return n === 3;
    if (this.mode >= 74 && this.mode <= 79) return this.mode === 79 ? n % 2 === 0 : n === 3;
    return this.mode === 62 || campaign(this.c) || n === 1 || n % 3 === 0;
  }
  round(n) {
    if (!this.m.host) return;
    if (this.mode >= 17) this.whyRound(n);
    if (n === 20 && !this.s.spent) this.signal('honor', { title: 'Unpaid Internship' });
    if (!campaign(this.c) || n === 1) return;
    const s = this.s,
      k = n - 1;
    if (k >= 12) return;
    s.chapter = k;
    s.bonus = false;
    s.scored = false;
    s.place = this.mode === 16 && s.rescued % 2 ? (route[k] + 3) % 15 : route[k];
    s.boss = [1, 3, 8, 0, 9, 5, 2, 6, 4, 7, 10, 11][k];
    s.mount = [8, 2, 8, 0, 11, 1, 9, 7, 3, 4, 10, 11][k];
    s.seats = [];
    s.ride = [0, 0, 4];
    s.hp = 500;
    s.objects = [];
    s.alerts = [];
    s.broken = [];
    s.pillars = {};
    s.falls = {};
    s.stress = {};
    s.engine = null;
    this.axes = null;
    s.found = false;
    s.raid = -1;
    s.superAt = 0;
    s.toss = false;
    this.past = null;
    this.m.s.map = bases[s.place];
    this.m.setupMap();
    this.say(chapters[k], places[s.place] + ' • Find the gold survivor');
  }
  build() { if(this.mode>=205){this.built=this.s.place;return}
    const s = this.s;
    this.rain?.geometry.dispose();
    this.rain?.material.dispose();
    this.rain = null;
    this.world = group(this.m.stage);
    this.built = s.place;
    this.models = new Map();
    this.city = district(s.place);
    const plan = this.g.arena.terrain.plan;
    // Leave the district's outer routes open behind both baskets.
    this.city.root.scale.set(Math.max(1, plan.width / 13), 1, Math.max(-plan.start, plan.end) / 21);
    this.world.add(this.city.root);
    this.carType = s.mount;
    this.car = rideRig(s.mount);
    this.world.add(this.car.root);
    this.rescue = group(this.world);
    shape(this.rescue, gold, 0, 1.6, 0, 0.72, 0.72, 0.72, 1);
    shape(this.rescue, mint, 0, 0.75, 0, 0.72, 1.1, 0.46);
    shape(this.rescue, gold, 0, 2.5, 0, 1.2, 0.2, 0.24);
    shape(this.rescue, gold, 0, 2.5, 0, 0.23, 1.2, 0.24);
    this.buildCity();
    this.details();
    this.blocks();
    this.disaster?.dispose();
    if (this.mode >= 17) this.drawTown();
    this.disaster = spectacle(this.world);
    this.roll = this.t;
  }
  dispose() {
    this.challengeBox?.remove();this.stationBanner?.remove();
    this.disaster?.dispose();
    this.offAir();
    this.downtown?.dispose();
    this.ruins?.geometry.dispose();
    this.ruins?.material.dispose();
    document.body.classList.remove('inLeague');
    this.arms.removeFromParent();
    $('jobKey').hidden = $('actKey').hidden = true;
    this.g.vm.root.visible = true;
  }
  spawn(c) {
    const b = c.type === 'boss',
      s = this.s;
    if (b) {
      const index =
        this.mode >= 65 || s.boss >= 24 || campaign(this.c)
          ? s.boss
          : this.mode === 62
            ? this.c.work[5 + (((this.g.z?.round || 1) - 1) % 3)]
            : isTown(this.mode)
              ? s.boss
              : Math.floor(s.boss / 12) * 12 + ((s.boss + Math.floor((this.g.z?.round || 1) / 3)) % 12);
      this.dress(c, 200 + index);
      s.raid = index;
      s.attack = this.t + 4;
      s.phase = 0;
      s.armor = 3;
      c.hp = c.max = Math.round((620 + 85 * s.chapter) * (0.66 + 0.34 * this.g.np()));
      this.signal('raid', { i: index });
      this.say(
        this.mode >= 85 ? this.chiefName() : raids[index],
        [
          'Cookie storm',
          'Standing ovation',
          'Back taxes',
          'Unzip',
          'Event horizon',
          'Gravy wave',
          'Flash freeze',
          'Instant replay',
          'Stampede',
          'Power flush',
          'Delete floor',
          'Wheel overload',
        ][index] || attacks[index - 12],
      );
    } else this.dress(c, 30 + (this.serial++ % (this.mode >= 85 ? 15 : 12)));
  }
  dress(c, v) {
    if (c.lgModel) return;
    const boss = v >= 200,
      i = v - (boss ? 200 : 30);
    if (!(boss ? raids : dead)[i] && !(this.mode >= 85 && !boss && i >= 12 && i < 15)) return;
    c.variant = v;
    c.d = { ...c.d, name: this.mode >= 85 ? this.chaosName(boss, i) : (boss ? raids : dead)[i] };
    const model = (c.lgModel =
      this.mode >= 85 ? this.chaosRig(boss, i, deadRig) : boss ? raidRig(i) : deadRig(i));
    if (boss) {
      const original = c.c.root.children.slice();
      for (const part of original) part.visible = false;
      const head = group(model.root, 0, 3, 0),
        ray = new T.Raycaster();
      c.hero = {
        head,
        hit(o, d) {
          model.root.updateWorldMatrix(true, true);
          ray.set(o, d);
          const h = ray.intersectObject(model.root, true).find((h) => h.object.visible);
          return h ? { clown: c, t: h.distance, part: h.point.y - c.pos.y > 2.55 ? 'head' : 'body' } : null;
        },
        pose() {
          for (const part of original) part.visible = false;
        },
        dispose() {
          model.root.removeFromParent();
        },
      };
      c.c.scale = 2.15;
      model.root.scale.setScalar(this.mode >= 159 && this.s.why.chief === 3 ? 0.68 : 0.52);
    } else if (i === 9) c.wall = 120;
    c.c.root.add(model.root);
    c.next = this.t + 2 + i * 0.15;
  }
  damage(c, d, o) {
    if (c.mate) return d;
    if (c.variant === 227 && this.m.host) {
      const k = o.leagueArm ?? o.gid ?? 'basic';
      const a = this.s;
      a.repeat = a.pattern === k ? Math.min(6, a.repeat + 1) : 0;
      a.pattern = k;
      d /= 1 + a.repeat * 0.45;
    }
    if (this.mode === 55) d /= 1 + Math.min(3, (this.s.why.resist[o.leagueArm ?? o.gid ?? -1] || 0) * 0.25);
    if (this.mode === 62 && c.variant >= 200 && this.c.work[8] === 2) d *= 0.65;
    if (c.variant >= 200 && this.s.armor > 0) {
      if (o.head || d >= 60) this.s.armor--;
      else d *= 0.6;
    }
    if (c.variant === 30 && c.hp <= d && !c.faked) {
      c.faked = true;
      c.stun = 2;
      c.next = this.t + 1.8;
      return Math.max(0, c.hp - 1);
    }
    if (c.variant === 39 && !c.cracked) d *= 0.28;
    return d;
  }
  kill(c, o) {
    if (!this.m.host) return;
    const id = o.by ?? this.m.id,
      u = this.m.s.players[id],
      s = this.s,
      boss = c.variant >= 200 ? c.variant - 200 : null;
    if (this.mode >= 17) this.whyKill(c, o, id, boss);
    if (u) {
      u.cash += boss != null ? 120 : 15;
      u.stack++;
      this.signal('loot', { to: boss == null ? id : undefined, arm: o.leagueArm, boss });
    }
    if (boss != null) {
      this.m.record((this.mode >= 85 ? this.chiefName() : raids[boss]) + ' defeated');
      this.signal('flash', { pos: c.pos.toArray(), r: 6, color: '#ffbb38' });
      this.signal('line', { i: boss, phase: 3 });
      s.raid = -1;
      s.saves++;
      this.m.s.chaos += 45;
      if ([2, 11].includes(this.mode)) this.finish('Raid cleared');
    } else if (c.variant === 41 && this.g.clowns.length < 20) this.g.spawn('walker', c.pos.clone());
    if (u && this.has(16, u) && u.stack % 3 === 0) this.object('clone', c.pos, id, 15);
  }
  finish(label, id) {
    if (this.m.winner) return;
    if (id !== -1) this.signal('honor', { title: label, to: id });
    this.m.end(label, id);
  }
  hud() {
    if (this.mode >= 159) return this.complaintHUD();
    const s = this.s,
      u = this.me,
      m = this.m,
      car = s.seats.includes(m.id),
      boss = s.raid >= 0;
    return [
      this.mode >= 17 ? this.whyHud() : '',
      campaign(this.c) ? s.chapter + 1 + '/12 ' + chapters[s.chapter] : modes[this.mode][0],
      campaign(this.c) && !s.bonus ? '★ ' + missions[s.chapter] : '',
      boss
        ? (this.mode >= 85 ? this.chiefName() : raids[s.raid]) +
          ' • P' +
          (1 + s.phase) +
          ' • ' +
          s.armor +
          ' armor'
        : places[s.place] + ' • ' + (m.pvp ? u.points + ' pts' : s.rescued + ' saved'),
      this.mode >= 85
        ? 'H ' + weapons[u.gun] + ' • J next'
        : 'H ' + arms[this.arm] + (u.fused != null ? ' + ' + arms[u.fused] : '') + ' • J next',
      '$' +
        u.cash +
        ' • K / L ' +
        jobs[this.job] +
        (this.job === 12
          ? specials[s.mount] + ' ' + Math.ceil(Math.max(0, (s.superAt || 0) - this.t)) + 's'
          : this.job === 11 || (this.mode === 13 && this.job === 8)
            ? ' • Vote ' + disasters[this.arm % 14]
            : '') +
        (this.job === 5 ? ' • ' + mutations[this.arm % 18] : ''),
      car
        ? s.why?.fleet
          ? this.carLabel(m.id)
          : rides[s.mount] +
            ' ' +
            s.hp +
            ' HP • ' +
            ['Driver', 'Gunner', 'Gunner', 'Mechanic'][s.seats.indexOf(m.id)]
        : u.boost.map((i) => mutations[i]).join(' + '),
      s.until > this.t ? disasters[s.event] : this.t < 9 && !this.g.input.touch ? modes[this.mode][2] : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  tick(dt) {
    const { m, g, s, t } = this,
      I = g.input;
    if (this.built !== s.place) {
      this.world.removeFromParent();
      this.build();
    }
    if (!this.started && t > 2.9) {
      this.started = true;
      UI.banner(campaign(this.c) ? chapters[0] : places[s.place], modes[this.mode][2], 'teal', 3.5);
    }
    const renderArm = this.mode >= 85 ? this.me.gun : this.arm;
    if (renderArm !== this.shown) {
      this.shown = renderArm;
      this.arms.clear();
      if (this.mode >= 159) comicGear(this.arms, renderArm);
      else if (this.mode >= 85) oddGear(this.arms, renderArm);
      else makeArm(this.arms, this.arm, this.c.skin);
    }
    this.arms.visible = g.player.hp > 0 && I.down('bonus') && !g.dunk;
    if (this.arms.visible) {
      g.vm.root.visible = false;
      const kick = Math.max(0, this.next - t) * 0.12;
      this.arms.position.set(0.24, -0.21, -0.5 + kick);
      this.arms.rotation.set(kick, 0.17, 0.02 * Math.sin(t * 4));
    }
    if (I.hit('job')) this.job = (this.job + 1) % jobs.length;
    if (I.hit('change')) {
      if (this.mode >= 85) this.send(15);
      else this.arm = (this.arm + 1) % 20;
    }
    if (I.hit('act')) this.send(this.job >= 11 ? this.job + 2 : this.job);
    if (I.down('bonus') && !g.dunk && t > this.next) {
      this.next = t + (this.mode >= 85 ? 0.28 : this.arm === 6 ? 0.11 : 0.34);
      this.send(11);
      g.audio.sfx(this.arm === 16 ? 'honk' : 'dunk', { rate: 1.1 + this.arm * 0.03 });
    }
    if (this.mode >= 17) this.whyTick(dt);
    if (g.state !== 'play') return;
    if (this.carType !== s.mount) {
      this.car.root.removeFromParent();
      this.carType = s.mount;
      this.car = rideRig(s.mount);
      this.world.add(this.car.root);
    }
    this.sceneTick(dt);
    this.scoreTick();
    this.environment(dt);
    this.mobTick(dt);
    this.effects(dt);
    if (!m.host) return;
    this.direct(dt);
    if (campaign(this.c) && !s.bonus) {
      const players = Object.values(m.s.players);
      if (
        [
          m.s.structure.filter((hp) => !hp).length >= 3,
          s.found,
          s.seats.length > 0,
          s.broken.length > 0,
          m.list.some(([, p]) => p.pos.y > 4),
          s.objects.some((o) => o.kind === 'turret'),
          players.some((u) => u.cash >= 200),
          players.some((u) => u.boost.length >= 2),
          m.list.some(([, p]) => p.pos.y >= 8),
          players.some((u) => u.fused != null),
          m.s.fuses.every((t) => t >= 0),
          s.scored,
        ][s.chapter]
      ) {
        s.bonus = true;
        s.rescued++;
        for (const u of players) u.cash += 75;
        this.signal('heal', { n: 40 });
        this.say('Bonus objective cleared', 'Survivor escorted • +$75 each');
      }
    }
    if (g.state !== 'play') return;
    if (m.z && g.z?.wait > 0 && g.z.left === 0) {
      if (campaign(this.c) && g.z.round >= 12)
        this.finish(
          s.rescued >= 10
            ? 'Secret ending • Everybody home'
            : s.rescued >= 5
              ? 'League rebuilt'
              : 'Last dunk • Universe reset',
        );
      else if (this.mode === 15 && g.z.round >= 5) this.finish('Convoy escaped');
    }
    if (!m.z && g.clock < 0.45) {
      const top = m.list.sort(([a], [b]) => m.s.players[b].points - m.s.players[a].points)[0];
      if (this.mode >= 17 && !m.pvp) return this.finish('Time expired', -1);
      this.finish(m.pvp ? 'League champion' : 'Raid expired', m.pvp ? top[0] : -1);
    }
  }
}
Object.assign(League.prototype, Combat, City, World, Garage, Fracture, Broadcast, WorldTour);
