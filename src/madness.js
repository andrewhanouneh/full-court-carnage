import {Disaster} from './disasterGame.js'
import {Show,resetShow} from './infinity.js'
import {Orbit,resetOrbit} from './orbit.js'
import { BookGame } from './booked/game.js'
import { isBooked } from './booked/program.js'
import { League } from './league.js'
import {buildBreakaway} from './breakaway.js'
import { Overtime } from './overtime.js';
import { Reel } from './reel.js';
import * as T from 'three';
import { $, UI } from './ui.js';
import {
  games,
  venues,
  bosses,
  gear,
  powers,
  shape,
  group,
  bird,
  vehicle,
  red,
  white,
  black,
  mint,
  gold,
} from './tour.js';
import { Enemies } from './headliners.js';
import { Environment } from './disasters.js';
import { Arsenal } from './extras.js';
const V = T.Vector3,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Madness {
  constructor(g, cfg) {
    Object.assign(this, cfg);
    this.cfgWeapon = cfg.weapon;
    this.g = g;
    this.id = g.net.id;
    this.host = !g.isClient();
    this.z = g.mode === 'zombies';
    this.pvp = g.mode === 'versus';
    this.root = group(g.scene);
    this.stats = g.save.tour;
    this.log = [];
    this.powers = {};
    this.objects = [];
    this.cool = 0;
    this.shots = 0;
    this.hits = 0;
    this.smashed = 0;
    this.ankles = 0;
    this.index = 0;
    this.throwables = 0;
    const players = {};
    for (const id of [this.id, ...g.net.mates.keys()])
      players[id] = { time: 38, out: false, infected: id === 0, frags: 0, still: 0 };
    this.s = {
      t: 0,
      map: this.map,
      players,
      chaos: 0,
      level: 0,
      tag: 0,
      fuse: 14,
      giant: 0,
      progress: 0,
      hp: 100,
      stage: 0,
      objective: 0,
      walls: [0, 0],
      secret: false,
      loot: [],
      disaster: -1,
      until: 0,
      zone: 17,
    };
    this.next = this.rule === 12 ? 20 : 12;
    this.dropAt = 2;
    this.nextHit = 0;
    this.pulse = 0;
    this.winner = null;
    this.props = new Map();
    this.buffs = [];
    if(this.league)this.apoc=new League(this);
    if(this.apoc?.mode>=254)this.apoc.built=this.s.lg.place;else this.setupMap();
    if(isBooked(this.apoc?.mode))this.orbit=new BookGame(this);
    else if(this.apoc?.mode>=254){this.orbit=new Disaster(this)}else if(this.apoc?.mode>=213){resetShow(this);this.orbit=new Show(this)}else if(this.apoc?.mode>=205){resetOrbit(this);this.orbit=new Orbit(this)}
    if (this.rule === 18) {
      this.lamp = new T.SpotLight(0xfff1c9, 95, 35, 0.56, 0.42);
      g.cam.add(this.lamp);
      g.cam.add(this.lamp.target);
      this.lamp.target.position.z = -6;
    }
    if (this.rule === 8) {
      this.randomGun = 7 + Math.floor(Math.random() * 8);
      g.selectGun(this.randomGun, true);
    }
    if (this.rule === 10) g.clock = 120;
    if (this.rule === 12) g.clock = 120;
    if (this.rule === 17) this.chosen = false;
    if (this.rule === 5 || this.rule === 11) g.selectGun(7, true);
  }
  setupMap() {
    const g = this.g;
    this.wild?.dispose();
    this.stage?.removeFromParent();
    this.stage = group(this.root);
    if (g.arenaId !== 'mad' + this.s.map || g.district!==this.s.lg?.place) {
      g.setArena('mad' + this.s.map,this.s.lg?.place);
      if (this.z) g.zMood(true);
    }
    this.map = this.s.map;
    g.ball.terrain = g.arena.terrain;
    g.arena.terrain?.tick(this.t);
    const pos = g.player.pos;
    pos.y = Math.max(pos.y, g.arena.terrain?.height(pos.x, pos.z) || 0);
    g.arena.terrain.plan.confine(pos,g.player.vel)
    this.buildMap();
    this.wild=buildBreakaway(this)
    g.arena.terrain.wild=this.wild
    this.backroom();this.apoc?.build();
    if (this.rule === 18) this.dark();
  }
  dark() {
    const g = this.g;
    g.scene.fog = new T.FogExp2('#050514', 0.133);
    g.r.toneMappingExposure = 0.44;
  }
  destroy() { this.dropClip?.();this.orbit?.dispose();this.orbit=null;
    this.apoc?.dispose();
    for (const e of this.ends || []) e.hero.dispose();
    this.reelTarget?.dispose();
    this.wild?.dispose()
    if(this.g.ball.terrain)this.g.ball.terrain.wild=null
    this.g.ball.terrain = null;
    $('headliner').hidden = true;
    this.g.hoops[0].visible = true;
    this.dance?.removeFromParent();
    this.root.removeFromParent();
    this.lamp?.target.removeFromParent();
    this.lamp?.removeFromParent();
    this.g.r.toneMappingExposure = 0.98;
    $('madHud').style.boxShadow = '';
    for (const m of this.g.net.mates.values())
      if (m.rig) {
        m.rig.root.visible = true;
        m.rig.root.scale.setScalar(1);
        m.rig.p.head.scale.setScalar(1);
      }
    $('madHud').hidden = true;
    $('madTouch').hidden = true;
  }
  get me() {
    return this.s.players[this.id] || {};
  }
  get t() {
    return this.s.t;
  }
  get list() {
    return [[this.id, this.g.player], ...[...this.g.net.mates].map(([id, p]) => [id, p])];
  }
  active(i) {
    return this.powers[i] > this.t;
  }
  sync() {
    return this.s;
  }
  receive(state) {
    if (
      !state ||
      !Number.isInteger(state.map) ||
      !venues[state.map] ||
      (this.apoc&&!state.lg) ||
      !state.players ||
      !state.players[this.id] ||
      !Array.isArray(state.loot)
    )
      return;
    if(this.orbit?.wire){
      state=this.orbit.wire.decode(state);
      if(!state)return;
    }
    this.s = state;
    if (state.map !== this.map || this.apoc&&this.apoc.built!==state.lg?.place) this.setupMap();
  }
  emit(kind, data = {}) {
    if (!this.host) return;
    if (kind === 'power' && data.i === 11)
      for (const [id] of this.list) if (data.to == null || id === data.to) this.s.players[id].nuke = true;
    const m = { t: 'tour', kind, ...data };
    this.g.net.cast(m);
    this.event(m);
  }
  event(m) {
    const g = this.g,
      p = g.player;
    if (m.to != null && m.to !== this.id) return;
    if(m.kind==='league')return this.apoc?.event(m);
    switch (m.kind) {
      case 'power':
        if (powers[m.i]) this.gain(m.i);
        break;
      case 'shot':
        if (gear[m.i] && Array.isArray(m.a) && Array.isArray(m.b)) this.tracer(m.i, new V(...m.a), new V(...m.b));
        break;
      case 'impact':
        if (p.hp <= 0 || this.me.out) return;
        if (m.kick) p.vel.add(new V(...m.kick));
        if (m.blind) this.blind = this.t + 1.6;
        if (m.snare) p.snared = m.snare;
        if (m.lock) this.lock = this.t + m.lock;
        if (m.fling) {
          this.launched = m.by;
          this.airUntil = this.t + 2.4;
        }
        if (m.d) g.hurt(m.d, p.pos.clone(), 'MADNESS', null, m.by);
        break;
      case 'news':
        UI.banner(String(m.text).slice(0, 42), String(m.sub || '').slice(0, 86), 'teal', 2.3);
        break;
      case 'blast':
        g.fx.explosion(new V(...m.at), m.r);
        g.audio.sfx('explosion');
        break;
      case 'warp':
        p.pos.set(...m.at);
        p.vel.set(0, 0, 0);
        break;
      case 'boss':
        this.bossIntro(m.i);
        break;
      case 'end':
        if(!this.host&&this.apoc?.mode>=213&&m.finalShow?.crew?.[this.id]){this.s.planet=m.finalShow;this.orbit.ready=true}
        this.winner = m.text;
        this.won = Array.isArray(m.winners) && m.winners.includes(this.id);
        if(this.apoc&&this.won){this.apoc.stats.wins++;this.apoc.award(this.apoc.mode===8?'I Can Explain':null,150)}
        break;
      case 'secret':
        this.badge('Off the books');
        this.weapon = 13;
        break;
      case 'bank':
        UI.add('HUMAN BUCKET +' + m.pts, 'g');
        break;
      case 'steal':
        this.lock = this.t + 3;
        g.selectGun(0, true);
        break;
      case 'kill':
        this.stats.master[m.i] = (this.stats.master[m.i] || 0) + 1;
        if (this.stats.master[m.i] === 10) {
          g.prog.give('tracer_sirens');
          this.badge('Master of mayhem');
        }
        this.stats.xp += 4;
        g.persist();
        break;
      case 'out':
        this.me.out = true;
        break;
    }
  }
  request(m, x) {
    if (!this.host || !this.s.players[x.id] || this.s.players[x.id].out) return;
    if(this.orbit){if(m.op==='planet')this.orbit.receive(x.id,m);return}
    if(m.op==='echo'&&this.apoc?.mode===59)return this.apoc.echo(x.id);
    if(m.op==='steer')return this.apoc?.controls(x.id,m);
    if(m.op==='league')return this.apoc?.action(x.id,m);
    if(x.hp<=0)return;
    if (m.op === 'tag' && this.s.players[m.id] && m.id !== x.id) this.pass(x.id, m.id);
    if (m.op === 'fire' && Number.isInteger(m.i) && m.i >= 0 && m.i <= 13) this.shoot(x.id, m.i);
    if(m.op==='structure'||m.op==='groundbreak')return this.wild.request(m,x)
    if (m.op === 'door' && this.z && Math.hypot(x.pos.x + 8.6, x.pos.z + 13) < 3.5) this.s.open = true;
    if (m.op === 'fix') this.repair(x.id);
    if (m.op === 'upgrade' && this.z && dist(x.pos, this.shop.position) < 3.5) {
      const u = this.s.players[x.id];
      if (this.t < (u.upgradeAt || 0)) return;
      u.upgradeAt = this.t + 0.4;
      u.evo = Math.min(5, (u.evo || 0) + 1);
      if (m.legend) u.legend = true;
    }
  }
  tag(id) {
    if (this.rule !== 3) return;
    if (this.host) this.pass(0, id);
    else this.g.net.send({ t: 'bonus', op: 'tag', id });
  }
  pass(from, id) {
    if (this.rule === 3 && from === this.s.tag && this.t > (this.passAt || 0) && !this.s.players[id]?.out) {
      this.s.tag = id;
      this.passAt = this.t + 0.55;
      this.emit('news', { text: 'HOT BALL', sub: 'Pass it before the buzzer!' });
    }
  }
  bucket(id, pts) {
    if (!this.host) return;
    const u = this.s.players[id];
    this.apoc?.bucket(id,pts);
    if (u) u.time += pts * 4;
    this.s.chaos += pts * 7;
    if (id === this.id) this.record('Bucket +' + pts);
    if (this.g.boss?.variant === 100 && this.g.boss.hp <= this.g.boss.max * 0.12)
      this.g.killClown(this.g.boss, { by: id, label: 'DUNKED ON' });
  }
  death(id, by) {
    if (id === this.id) {
      this.record('Benched');
      this.replayDeath();
    }
    if (!this.host) return;
    const s = this.s,
      v = s.players[id],
      k = s.players[by];
    if (!v) return;
    this.apoc?.death(id,by);
    if (this.rule === 8) this.out(id);
    if (this.rule === 16) v.infected = true;
    if (k && id !== by) {
      k.frags++;
      if (this.rule === 1) {
        k.time += Math.min(8, v.time);
        v.time = Math.max(0, v.time - 8);
      }
      if (this.rule === 6 && s.giant === id) s.giant = by;
      if (this.rule === 5 && k.frags >= 9) this.end('Foam finger champion', by);
    }
  }
  out(id) {
    this.s.players[id].out = true;
    this.emit('out', { to: id });
  }
  end(text, id, recipients) {
    if (!this.host || this.g.state !== 'play' || this.winner) return;
    const name = id === 0 ? this.g.net.name() : this.g.net.mates.get(id)?.name;
    const winners = this.list
      .map(([key]) => key)
      .filter((key) => {
        if (this.rule === 16) return this.s.players[key].infected === (text === 'Infected win');
        return id == null || key === id;
      });
    this.emit('end', { winners:recipients||winners, finalShow:this.apoc?.mode>=213?this.s.planet:undefined, text: name ? name + ' • ' + text : text });
    this.g.gameOver(recipients?recipients.includes(this.id):id !== -1);
  }
  speed() {
    if (this.me.out) return 0;
    let k = (this.apoc?.speed()??1) + this.stats.boots * 0.04;
    if (this.rule === 6) k *= this.s.giant === this.id ? 0.8 : 1.65;
    if (this.rule === 16 && this.me.infected) k *= 1.65;
    if (this.active(2) || this.active(3)) k *= 1.5;
    if (this.rule === 2 && this.id === 0) k *= 0.75;
    return k;
  }
  tempo(c) {
    return this.active(18) && c.pos.distanceTo(this.g.player.pos) < 9 ? 0.34 : 1;
  }
  hurt(d, by) {
    if(this.apoc)d=this.apoc.hurt(d,by);
    if (this.me.out || this.active(7) || (this.rule === 10 && this.host && this.g.net.on)) return 0;
    if (this.rule === 16 && by != null && this.s.players[by]?.infected === this.me.infected) return 0;
    if (this.rule === 6 && this.id === this.s.giant) d *= 0.45;
    if (this.rule === 6 && by != null && by !== this.s.giant && this.id !== this.s.giant) return 0;
    if (this.active(15) && by != null && this.s.players[by] && by !== this.id) {
      this.g.net.relay({ t: 'pvp', from: this.id, to: by, d: Math.min(50, d), bounce: true });
      this.powers[15] = 0;
      return 0;
    }
    if (this.active(16)) this.g.player.vel.y = 11;
    return d;
  }
  saveLife() {
    if(this.apoc?.mode===59&&this.apoc.rewindLife())return true;
    if (!this.active(24)) return false;
    this.powers[24] = 0;
    this.g.player.hp = 1;
    this.g.audio.sfx('horn');
    UI.banner('PLOT ARMOR', 'One hit point. Zero consequences.');
    return true;
  }
  damage(c, d, o) {
    if (this.me.out && o.by == null && c.mate) return 0;
    if (!this.host) return d;
    if(this.apoc)d=this.apoc.damage(c,d,o);
    if (c.variant === 100 && !o.silent) d = Math.min(d, Math.max(0, c.hp - c.max * 0.1));
    if (c.variant === 102 && o.gid === 'bazooka') {
      c.hp = Math.min(c.max, c.hp + 10);
      return 0;
    }
    if (c.helmet) {
      c.helmet.visible = false;
      c.helmet = null;
      return d * 0.18;
    }
    if (c.variant === 6 && c.hp <= d && !c.crawled) {
      c.crawled = true;
      c.c.root.scale.y *= 0.42;
      c.speed *= 0.45;
      return Math.max(0, c.hp - 1);
    }
    return d;
  }
  round(n) {
    this.apoc?.round(n);
    const g = this.g;
    if (this.rule === 21 && this.host && n > 1 && n <= 10) {
      this.s.map = (this.map + 1) % 12;
      this.setupMap();
      this.roll();
    }
    if (this.rule === 17) {
      this.chosen = false;
      if (n > 1) g.player.hp = Math.min(g.player.max, g.player.hp + 40);
    }
  }
  override() {
    if(this.apoc?.override())return true;
    if (this.lock > this.t || this.me.out || (this.rule === 10 && this.host && this.g.net.on)) return true;
    if ((this.rule === 5 && this.me.frags >= 8) || (this.rule === 16 && this.me.infected)) {
      this.fire(11);
      return true;
    }
    if (this.active(22)) {
      if (this.g.gun !== 7) this.g.selectGun(7, true);
      this.g.pw.ammo = 1;
    }
    return false;
  }
  rules(dt) {
    const g = this.g,
      s = this.s,
      r = this.rule,
      p = g.player,
      pos = p.pos;
    if (r === 8 && g.gun !== this.randomGun) g.selectGun(this.randomGun, true);
    if (this.me.out) {
      p.hp = 0;
      g.deadT = 100;
      g.downed = false;
      const follow = [...g.net.mates.values()].find((x) => !s.players[x.id]?.out && x.hp > 0);
      if (follow) {
        pos.copy(follow.pos).add(new V(Math.sin(follow.yaw) * 3, 2, Math.cos(follow.yaw) * 3));
        p.yaw = follow.yaw;
        p.pitch = -0.35;
        g.vm.root.visible = false;
      }
    }

    if (r === 5 && this.me.frags < 8 && g.gun !== 7 + this.me.frags) g.selectGun(7 + this.me.frags, true);
    if ((r === 11 || s.disaster === 14) && g.gun !== 7) g.selectGun(7, true);
    if (r === 11 && !g.save.calm) {
      p.yaw += dt * 0.32 * Math.sin(this.t * 3);
      p.pitch += dt * 0.15 * Math.cos(this.t * 4);
    }

    if (this.pvp || r === 2 || this.active(0) || this.active(20) || s.disaster === 12) {
      for (const [id, m] of g.net.mates) {
        if (!m.rig || !s.players[id]) continue;
        const root = m.rig.root,
          u = s.players[id];
        root.scale.setScalar(s.disaster === 12 ? 0.45 : r === 6 ? (s.giant === id ? 1.75 : 0.6) : 1);
        if (m.rig.p.head) m.rig.p.head.scale.setScalar(this.active(0) ? 2.3 : 1);
        const hide = (r === 7 && u.still > 1 && id !== s.giant) || (r === 16 && u.infected);
        root.visible = !hide;
        let obj = this.props.get(id);
        if (!obj) {
          obj = group(this.root);
          this.props.set(id, obj);
          if (r === 16) {
            shape(obj, '#62bf4d', 0, 1.6, 0, 0.8, 0.7, 0.7, 1);
            shape(obj, black, 0, 0.75, 0, 0.7, 1.2, 0.5);
            for (const x of [-0.2, 0.2]) shape(obj, red, x, 1.64, 0.31, 0.12);
          } else if (id % 3 === 1) shape(obj, '#ff6a1c', 0, 0.47, 0, 0.94, 0.94, 0.94, 1);
          else shape(obj, id % 3 ? red : gold, 0, 0.72, 0, 1, 1.44, 0.9);
        }
        obj.visible = hide;
        obj.position.copy(m.pos);
        obj.rotation.y = m.yaw || 0;
      }
    } else if (this.lastDisaster === 12)
      for (const m of g.net.mates.values()) if (m.rig) m.rig.root.scale.setScalar(1);
    this.lastDisaster = s.disaster;
    if (this.rule === 6 || this.active(20)) {
      this.bigPlayer = (this.rule === 6 && this.id === s.giant) || this.active(20);
    } else this.bigPlayer = false;
    if (!this.host) return;
    const ids = this.list.map(([id]) => id),
      alive = ids.filter((id) => !s.players[id].out);
    if (!ids.includes(s.giant)) s.giant = 0;
    if (!ids.includes(s.tag)) s.tag = alive[0];
    if (r === 7) s.giant = ids[Math.floor(this.t / 20) % ids.length];
    for (const [id, m] of this.list) {
      const u = s.players[id];
      if (
        r === 9 &&
        u.thrownBy != null &&
        this.t - u.thrownAt < 2.4 &&
        dist(m.pos, this.ring.position) < 2 &&
        m.pos.y > 1 &&
        m.pos.y < 6
      ) {
        const shooter = u.thrownBy === 0 ? g : g.net.mates.get(u.thrownBy);
        if (shooter) {
          shooter.pts += 5;
          this.emit('bank', { to: u.thrownBy, pts: 5 });
        }
        u.thrownBy = null;
      }
      if (r === 7 || this.apoc?.mode===8) u.still = (m.sp ?? m.vel.length()) < 0.35 ? u.still + dt : 0;
      if (r === 3 && s.tag === id && !u.out && this.pulse <= 0) g.fx.ring(m.pos, 1.3, red);
      if (r === 1 && !u.out && (u.time -= dt) <= 0) this.out(id);
      if (r === 8 || r === 4) {
        s.zone = Math.max(2, 18 - this.t * 0.12);
        if (Math.hypot(m.pos.x, m.pos.z) > s.zone && (r === 8 || m.pos.y < 0.4) && this.pulse <= 0)
          this.emit('impact', { to: id, d: 17 });
      }
    }
    if (r === 3 && (s.fuse -= dt) <= 0) {
      this.out(s.tag);
      s.fuse = 14;
      s.tag = alive.find((id) => id !== s.tag);
      this.emit('blast', { at: (this.list.find(([id]) => s.players[id].out)?.[1].pos || pos).toArray(), r: 4 });
    }
    if ([1, 3, 8].includes(r) && alive.length <= 1 && this.t > 1)
      return this.end(alive.length ? 'Last standing' : 'Double elimination', alive[0] ?? -1);
    if (r === 16) {
      if (ids.every((id) => s.players[id].infected) && this.t > 1) return this.end('Infected win');
      if (g.clock < 0.2) return this.end('Survivors win');
    }
    if (r === 10 && g.score[0] >= 12) return this.end('The crew beats the ref');
    if ([2, 10, 12].includes(r) && g.clock < 0.2)
      return this.end(r === 12 ? 'Roulette complete' : 'Out of time', r === 12 ? null : -1);
    if (this.z && g.z.wait > 0 && g.z.round > 0 && g.z.left === 0) {
      if (r === 17 && g.z.round >= 8) this.end('Boss Rush cleared');
      if (r === 21 && g.z.round >= 10) this.end('Gauntlet cleared');
      if (r === 15 && g.z.round >= 5) this.end('Generator secured');
    }
  }
  badge(name) {
    if (!this.stats.badges.includes(name)) {
      this.stats.badges.push(name);
      UI.add('SECRET • ' + name, 'g');
      this.stats.xp += 30;
      this.g.persist();
    }
  }
  record(label) {
    this.mark = this.t + 0.5;
    this.log.push(Math.floor(this.t) + 's  ' + label);
    if (this.log.length > 6) this.log.shift();
  }
  finish(win) { this.apoc?.challengeBox?.remove();
    const g = this.g,
      s = this.stats;
    s.xp += g.stats.kills * 2 + g.stats.dunks * 10 + 10;
    if (win) s.wins++;
    if (this.winner) $('ovT').textContent = this.winner;
    const award =
      this.smashed >= 3
        ? 'Most Financial Damage'
        : this.ankles >= 3
          ? 'Most Ankles Broken'
          : this.shots > 5 && this.hits === 0
            ? 'Worst Aim'
            : !g.stats.kills && !g.stats.makes
              ? 'Least Helpful Teammate'
              : 'Crowd Favorite';
    $('ovS').textContent = this.apoc ? award+' • '+this.apoc.stats.xp+' League XP • '+this.apoc.s.rescued+' rescued' : award + ' • ' + s.xp + ' tour XP';
    const reel = document.createElement('div');
    reel.textContent = this.log.join('   /   ');
    $('ovXp').append(reel);if(this.orbit)return this.orbit.recap();this.apoc?.epilogue();if(this.apoc?.mode>=159)this.apoc.frontPage(win);
    this.highlights();
    this.destroy();
    if (win) this.victory();
    g.persist();
  }
  update(dt) {
    const g = this.g,
      s = this.s,
      p = g.player;
    if (this.host) s.t += dt;
    this.pulse -= dt;
    this.cool -= dt;
    if (this.t > 2.9 && !this.intro) {
      this.intro = true;
      if(!this.apoc)UI.banner(games[this.rule][0], games[this.rule][2], 'teal', 3);
    }
    this.rules(dt);
    if (g.state !== 'play') return;
    this.g.arena.terrain?.tick(this.t);
    this.world(dt);
    if (g.state !== 'play') return;
    if(!this.apoc)this.enemies(dt);
    this.extras(dt);
    this.wild.tick(dt);
    this.doorTick();
    this.fly();this.apoc?.tick(dt);
    if (this.pulse <= 0) this.pulse = 0.56;
    if (g.tick % 4 === 0) {
      const keys = g.input.touch ? ['Gear', 'Next'] : g.input.pad ? ['↓', '←'] : ['H', 'J'];

      const team =
        this.rule === 16
          ? this.me.infected
            ? 'INFECTED'
            : 'SURVIVE'
          : this.rule === 7
            ? s.giant === this.id
              ? 'HUNTER'
              : 'HIDE'
            : this.rule === 3
              ? (s.tag === this.id ? 'PASS IT! ' : 'DODGE ') + Math.ceil(s.fuse)
              : this.rule === 1
                ? Math.ceil(this.me.time) + 's'
                : this.rule === 6
                  ? s.giant === this.id
                    ? 'GIANT'
                    : 'GREMLIN'
                  : this.rule === 5
                    ? 'STAGE ' + (this.me.frags + 1)
                    : this.rule === 14
                      ? 'BEACONS ' + s.stage + '/3'
                      : [2, 15, 19].includes(this.rule)
                        ? 'GUARD ' + Math.ceil(s.hp) + '%'
                        : this.me.out
                          ? 'OUT'
                          : games[this.rule][0];
      if(this.apoc){$('madHud').textContent=this.apoc.hud();return}
      $('madHud').textContent =
        (this.me.out ? 'OUT • WATCHING' : team) +
        ' • CHAOS ' +
        s.level +
        '\n' +
        (this.prompt || keys[0] + ' ' + gear[this.weapon] + '   ' + keys[1] + ' Swap') +
        '\n' +
        Object.keys(this.powers)
          .filter((i) => this.active(i))
          .map((i) => powers[i])
          .join(' + ');
    }
  }
}
Object.assign(Madness.prototype, Enemies, Environment, Arsenal, Reel, Overtime);
