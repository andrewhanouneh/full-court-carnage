import { Vector3 as V } from 'three';
import { GUNS } from './weapons.js';
import { Ball, RIM_Y } from './ball.js';
import { angDiff, clamp } from './util.js';
import { PassingLanes } from './passingLanes.js';
import { HandleRead } from './handleRead.js';
import { handleStep, pressure } from './ballHandling.js';
import { CourtRead } from './courtRead.js';
import { CourtRoutes } from './courtRoutes.js';
import { isBot, seeded } from './botKit.js';
import { playTour, playPlanet } from './botTour.js';

const gravity = (g) => 9.8 * g.gk * (g.mod === 'lowgrav' ? 0.45 : 1);
const rim = new V(0, RIM_Y, -13.2);
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const id = (p) => (p.mate ? p.id : 0);
const alive = (p) => p.hp > 0 && !p.dead;
const face = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
const byDistance = (a, b) => {
  const d = a.distanceToSquared(b);
  return Number.isFinite(d) ? d : Infinity;
};
// Signature plays have real recovery time. A net is a short opening for a
// board follow-up, including a teammate's net on a horde member.
const specials = [
  ['bus', 'netbow'],
  ['ankles', 'bazooka'],
  ['netbow', 'bazooka'],
  ['inflatable', 'netbow'],
  ['board', 'chicken'],
  ['bazooka', 'bus'],
  ['ankles', 'netbow'],
  ['clock', 'chicken'],
];
function signature(s, enemy, d, g) {
  if ((enemy.caughtUntil > g.t || enemy.wrapped > 0) && d < 3.6) return 'board';
  const options = specials[s.role];
  for (let i = 0; i < 2; i++) {
    const kind = options[(s.tricks + i) % 2];
    const [lo, hi] = {
      board: [0, 3.6],
      netbow: [0, 25],
      bus: [3.8, 18],
      bazooka: [4, 20],
      chicken: [1.3, 10],
      inflatable: [0, 8],
      clock: [3, 14],
      ankles: [0, 5.7],
    }[kind];
    if (d >= lo && d <= hi) return kind;
  }
}

// Court and tour bots obey the host's actual geometry, combat and ball simulation.
// Perception runs in staggered bursts; motors and airborne physics run every tick.
export class CourtCoach {
  constructor(bench) {
    this.bench = bench;
    const g = (this.g = bench.net.g);
    this.net = bench.net;
    this.stats = g.stats;
    this.arena = g.arena;
    this.quarter = g.quarter;
    this.clock = 0;
    this.versus = g.mode === 'versus';
    this.undead = g.mode === 'zombies';
    this.level = bench.config.level;
    this.states = new Map();
    this.turn = ++bench.round;
    this.lanes = new PassingLanes(bench.seed + this.turn);
    this.chain = 0;
    this.pass = null;
    for (const m of bench.active) this.replace(m, true);
    this.plan = this.arena?.terrain?.plan;
    if (this.plan && !g.mad?.orbit) {
      const p = this.plan;
      const sample = new V();
      this.routes = new CourtRoutes(
        -p.width,
        p.width,
        p.start,
        p.end,
        (x, z) => {
          sample.set(x, 0, z);
          if (p.confine(sample, null, 0.43)) return false;
          for (const b of g.mad?.wild.blocks ?? []) {
            if (!g.mad.wild.alive(b) || b.kind === 'span' || b.y - b.h / 2 > 1.7) continue;
            if (Math.abs(x - b.x) < b.w / 2 + 0.42 && Math.abs(z - b.z) < b.l / 2 + 0.42) return false;
          }
          return true;
        },
        0.93,
      );
    }
  }
  replace(m, spawn = false) {
    const seed = this.bench.seed + m.id * 97531 + this.turn * 3541 + m.bot * 389;
    const random = seeded(seed);
    if (spawn) {
      m.max = m.hp = 100;
      m.pos.set((m.id - this.net.mates.size * 0.5) * 1.8, 0, 6);
      m.tp.copy(m.pos);
      m.ty = m.yaw = m.pitch = 0;
      m.hold = false;
      if (!this.quarter) m.pts = m.kills = 0;
    }
    m.vel.set(0, 0, 0);
    m.gun = [1, 0, 0, 1, 2, 0, 1, 0][m.bot];
    const s = {
      m,
      seed,
      random,
      role: m.bot,
      level: this.level,
      main: m.gun,
      mag: GUNS[m.gun].mag,
      held: 0,
      side: random() < 0.5 ? -1 : 1,
      cut: 0,
      drift: 0,
      think: this.clock + 0.03 + random() * 0.25,
      shoot: this.clock + 0.35,
      tricks: 0,
      special: this.clock + random() * 3 + 3,
      patch: 0,
      snare: 0,
      stun: 0,
      blind: 0,
      locked: 0,
      noticed: 0,
      rest: 0,
      revive: 0,
      action: 0,
      burst: 0,
      hop: 0,
      hitAt: this.clock,
      goal: m.tp.clone(),
      aim: new V(),
      read: new CourtRead(seed, this.level),
      handles: new HandleRead(seed, this.level, m.bot),
      targetId: 0,
      moves: 0,
      attempts: 0,
      hits: 0,
      passes: 0,
      saves: 0,
    };
    this.states.set(m.id, s);
    if (m.hp <= 0) this.down(s);
  }
  down(s) {
    const t = this.clock;
    s.m.hp = 0;
    s.m.hold = false;
    s.m.grip = null;
    s.m.handleCode = 0;
    s.held = 0;
    s.m.vel.set(0, 0, 0);
    if (this.undead) {
      const p = s.m.tp;
      p.y = this.g.floorAt(p.x, p.z, p.y);
      this.assignAt = t;
    }
    s.rest = t + (this.versus ? 3 : 4.5);
    s.round = this.g.z?.round;
    s.rescue = t + 35;
    s.patch = 0;
  }
  event(m, msg) {
    const s = this.states.get(m.id);
    if (!s || m !== s.m) return;
    const t = this.clock,
      g = this.g,
      tour = g.mad;
    if (msg.t === 'saved') {
      s.saves++;
      return;
    }
    if (msg.t === 'made') {
      s.makes = (s.makes || 0) + 1;
      return;
    }
    if (!alive(m)) return;
    if (msg.t === 'ball') {
      m.caughtAt = t;
      s.held = 0;
      s.soldPass = false;
      s.gather = 0;
      m.hold = true;
      return;
    }
    let by = msg.from;
    if (msg.t === 'tour' && msg.kind === 'impact') {
      if (msg.kick) m.vel.add(new V().fromArray(msg.kick));
      if (msg.lock) s.locked = t + msg.lock;
      if (msg.blind) s.blind = t + 1.6;
      if (msg.snare) s.snare = t + msg.snare;
      by = msg.by;
    } else if (msg.t === 'pvp' && this.versus) {
      if (msg.court === 'netbow' || msg.court === 'ankles')
        s.snare = t + (msg.court === 'netbow' ? 2.4 : 1.2);
      if (['board', 'chicken', 'bus', 'inflatable'].includes(msg.court) && Array.isArray(msg.dir)) {
        m.vel.addScaledVector(new V().fromArray(msg.dir).setY(0).normalize(), 19);
        m.vel.y = msg.court === 'chicken' ? 12 : 6;
        s.stun = t + 0.36;
      }
    } else if (msg.t !== 'hurt') return;
    if (!(msg.d > 0)) return;
    let damage = msg.d;
    if (tour) {
      const u = tour.s.players[m.id];
      if (u?.out) return;
      if (tour.rule === 16 && by != null && tour.s.players[by]?.infected === u?.infected) return;
      if (tour.rule === 6) {
        if (m.id === tour.s.giant) damage *= 0.45;
        else if (by != null && by !== tour.s.giant) return;
      }
    }
    m.hp = Math.max(0, m.hp - damage * (g.diff?.dmg ?? 1) * (by == null ? g.ramp('dmg') : 1));
    s.hitAt = t;
    s.attacker = by;
    if (m.hp <= 0) {
      this.down(s);
      this.net.fromClient({ t: 'died', by }, m);
    } else if (m.hold && s.random() < 0.14) this.release(s, new V(0, 2, 0), 'free');
  }
  recover(s, dt) {
    const { m } = s,
      g = this.g,
      t = this.clock;
    if (g.mad?.s.players[m.id]?.out) return;
    let helper;
    if (this.undead) {
      if (s.round === g.z.round) {
        if (t > s.rescue) return;
        helper = this.players.find((x) => alive(x) && dist(x.pos, m.pos) < 2.2);
        s.patch = Math.max(0, s.patch + (helper ? dt : -dt));
        if (s.patch < 2.6) return;
        this.net.relay({ t: 'saved', from: m.id, to: id(helper), n: m.name });
      }
    } else if (s.rest > t) return;
    if (!helper) {
      m.tp.set(this.versus ? s.random() * 14 - 7 : 0, 0, this.versus ? 3 + s.random() * 11 : 6);
      m.pos.copy(m.tp);
    }
    m.hp = m.max * (helper ? 0.6 : 1);
    s.mag = GUNS[s.main].mag;
    m.gun = s.main;
    s.patch = 0;
    s.rescueWho = null;
    s.shoot = t + 0.6;
    s.think = t + 0.12;
    s.enemy = null;
    s.goal.copy(m.pos);
    g.fx.ring(m.pos, 3, '#2ee6d6');
  }
  step(dt) {
    const t = (this.clock += dt),
      g = this.g;
    this.players = [g.player, ...this.net.mates.values()];
    for (const [i, s] of this.states) if (this.net.mates.get(i) !== s.m) this.states.delete(i);
    if (g.mad?.orbit) {
      for (const s of this.states.values())
        if (t >= s.think) {
          s.think = t + 0.085 + s.random() * 0.05;
          playPlanet(this, s);
        }
      return;
    }
    if (this.routes && !(this.refresh > t)) {
      this.refresh = t + 0.4;
      const bits = g.mad.wild.blocks.map((x) => +g.mad.wild.alive(x)).join('');
      if (bits !== this.bits) {
        this.bits = bits;
        this.routes.invalidate();
      }
    }
    if (!(this.assignAt > t)) {
      this.assignAt = t + 0.24;
      this.assign();
    }
    for (const s of this.states.values()) {
      if (g.state !== 'play') break;
      const m = s.m;
      if (!alive(m)) {
        this.recover(s, dt);
        continue;
      }
      if (g.mad?.s.players[m.id]?.out) continue;
      if (t >= s.think) this.think(s);
      s.move = handleStep(this, s, dt, rim);
      this.move(s, dt);
      if (m.hold && g.ball.holder === m) this.drive(s, dt);
      else if (s.enemy && alive(s.enemy) && s.blind < t && s.locked < t) this.fire(s);
    }
  }
  assign() {
    const g = this.g,
      available = [...this.states.values()].filter((s) => alive(s.m));
    for (const s of this.states.values()) {
      s.rescueWho = null;
      s.fetch = false;
    }
    const nearest = (p, f = () => true) =>
      available.filter(f).sort((a, b) => byDistance(a.m.pos, p) - byDistance(b.m.pos, p))[0];
    if (this.undead) {
      for (const victim of this.players
        .filter((p) => !alive(p))
        .sort((a, b) => Number(isBot(a)) - Number(isBot(b)))) {
        if ((victim === g.player && g.downT <= 0) || this.states.get(victim.id)?.rescue <= this.clock)
          continue;
        // A ball carrier is still the last available medic in a short lineup.
        const closest = nearest(victim.pos, (s) => !s.m.hold) || nearest(victim.pos);
        const specialist = available.find((s) => s.role === 3 && !s.m.hold);
        const medic =
          specialist && dist(specialist.m.pos, victim.pos) <= dist(closest.m.pos, victim.pos) + 3.5
            ? specialist
            : closest;
        if (!medic) break;
        medic.rescueWho = victim;
        if (medic.m.hold && g.ball.holder === medic.m) {
          const outlet = this.players.find((p) => p !== medic.m && alive(p));
          const v = outlet
            ? Ball.solve(
                medic.m.pos.clone().add(new V(0, 1.65, 0)),
                outlet.pos.clone().add(new V(0, 1, 0)),
                gravity(g),
                1.1,
              )
            : new V(0, 4, -6);
          this.release(medic, v, 'free');
          medic.yieldUntil = this.clock + 3.2;
        }
        available.splice(available.indexOf(medic), 1);
      }
    }
    this.setPlay = null;
    const holder = g.holding ? g.player : g.ball.holder;
    if (this.pass && (this.clock > this.pass.until || holder || g.ball.state !== 'free')) {
      this.chain = holder && id(holder) === this.pass.to && isBot(holder) ? this.chain + 1 : 0;
      this.pass = null;
    }
    if (!this.versus && holder && alive(holder) && !g.mad) {
      const sample = (u) => ({
        id: id(u),
        x: u.pos.x,
        z: u.pos.z,
        vx: u.vel?.x || 0,
        vz: u.vel?.z || 0,
        bot: isBot(u),
        role: u.bot,
      });
      const roster = this.players.filter(alive).map(sample);
      const defense = g.clowns.filter((q) => alive(q) && dist(holder.pos, q.pos) < 18).map(sample);
      const player = sample(holder);
      player.held = this.states.get(player.id)?.held || 0;
      this.setPlay = { by: player.id, ...this.lanes.plan(this.clock, player, roster, defense) };
      if (!isBot(holder)) this.chain = 0;
    }
    if (g.ball.state === 'free' && !g.ball.holder) {
      if (this.pass && this.pass.until > this.clock) return;
      this.chain = 0;
      const runner = nearest(g.ball.pos, (s) => this.versus || !(s.yieldUntil > this.clock));
      // Hold the lane if a human teammate is already going for the rebound.
      if (!this.versus && this.players.some((p) => alive(p) && !isBot(p) && dist(p.pos, g.ball.pos) < 3.2))
        return;
      if (
        runner &&
        (!this.undead || !g.clowns.length || available.length > 1 || dist(runner.m.pos, g.ball.pos) < 6)
      )
        runner.fetch = true;
    }
  }

  think(s) {
    const t = this.clock,
      { m, random, level } = s,
      g = this.g,
      p = m.pos,
      ball = g.ball;
    const delay = [0.29, 0.18, 0.105][level];
    s.think = t + delay * (0.8 + random() * 0.55);
    if (t >= s.cut) {
      s.cut = t + 0.7 + random() * 1.85;
      if (random() < 0.68) s.side *= -1;
      s.drift = (random() - 0.5) * 1.25;
      s.hesitate = random() < (2 - level) * 0.09 ? t + random() * 0.36 : t;
    }
    let best = Infinity,
      enemy = null;
    if (t >= s.blind) {
      const candidates = this.versus ? [...this.players, ...g.clowns] : g.clowns;
      const origin = p.clone().setY(p.y + 1.4),
        ray = new V();
      for (const q of candidates) {
        if (q === m || !alive(q)) continue;
        const rival = q.mate || q === g.player;
        if (rival && g.mad?.s.players[id(q)]?.out) continue;
        if (
          g.mad?.rule === 16 &&
          rival &&
          g.mad.s.players[id(q)]?.infected === g.mad.s.players[m.id]?.infected
        )
          continue;
        const d = dist(p, q.pos);
        if (d > 21 + level * 4) continue;
        const turn = Math.abs(angDiff(m.ty, face(p, q.pos)));
        const retaliation = rival && s.attacker === id(q) && t - s.hitAt < 2;
        if (turn > 1.53 + level * 0.17 && d > 4.2 && !retaliation) continue;
        const w =
          d *
          (rival ? 0.9 : 1.15) *
          (q === s.enemy ? 0.79 : 1) *
          (retaliation ? 0.55 : 1) *
          (q === ball.carrier || q.hold ? 0.52 : 1);
        if (w >= best) continue;
        ray
          .copy(q.pos)
          .setY(q.pos.y + 1.08)
          .sub(origin);
        const range = ray.length();
        if (g.mad?.wild.trace(origin, ray.normalize(), range)?.b) continue;
        enemy = q;
        best = w;
      }
    }
    if (enemy !== s.enemy) {
      if (enemy) s.targetId++;
      s.enemy = enemy;
      s.noticed = t + delay * (0.7 + random() * 1.15);
      s.burst = 0;
    }
    // Sample positions only after field-of-view, range and occlusion checks.
    // No remote controller or actual velocity is supplied to the observer.
    const seen = s.read.see(t, enemy ? s.targetId : null, enemy?.pos, p);
    s.watch = !!(seen && !seen.visible && t >= s.blind && seen.confidence > 0.08);
    if (s.watch) s.aim.set(seen.x, p.y + 1.13, seen.z);
    if (enemy) {
      s.aim.copy(enemy.pos);
      if (seen?.visible) {
        s.aim.x = seen.x;
        s.aim.z = seen.z;
      }
      const e =
        (0.12 + dist(p, enemy.pos) * [0.077, 0.041, 0.018][level]) * (1.15 - 0.28 * (seen?.confidence || 0));
      s.aim.x += (random() - 0.5) * 2 * e;
      s.aim.z += (random() - 0.5) * 2 * e;
      s.aim.y += (enemy.d?.h || 1.85) * (0.51 + random() * 0.26) + (0.5 - random()) * e;
    }
    pressure(s, t);
    const order = this.bench.config.tactics;
    const call = this.bench.ping;
    const caller = call?.until > g.t && this.players.find((q) => id(q) === call.id && !isBot(q));
    const captain = caller || this.players.find((q) => alive(q) && !isBot(q)) || g.player;
    const rally = caller || order === 'rally';
    if (order !== 'hold' || caller) s.anchor = null;
    const cover = !this.versus && (order === 'cover' || (order === 'mix' && (s.role === 3 || s.role === 1)));
    const arc = m.id * 2.4 + t * 0.29;
    const goal = s.goal;
    const lane = this.setPlay?.jobs.get(m.id);
    s.job = 'patrol';
    if (s.rescueWho && !alive(s.rescueWho)) {
      goal.copy(s.rescueWho.pos);
      s.job = 'medic';
    } else if (m.hold) {
      goal.set(s.side * (s.role === 2 ? 5 : 1.4), 0, -10.3);
      s.job = 'drive';
    } else if (!this.versus && order === 'hold' && !caller) {
      goal.copy((s.anchor ??= p.clone()));
      s.job = 'hold';
    } else if (!this.versus && rally) {
      goal.copy(captain.pos);
      const angle = m.id * 2.4;
      goal.x += Math.sin(angle) * (alive(captain) ? 3.25 : 1.26);
      goal.z += Math.cos(angle) * (alive(captain) ? 3.25 : 1.26);
      s.job = 'rally';
    } else if (this.pass?.to === m.id && this.pass.until > t && ball.state === 'free') {
      goal.copy(this.pass.end);
      s.job = 'receive';
    } else if (s.fetch && ball.state === 'free') {
      goal.copy(ball.pos).addScaledVector(ball.vel, 0.155);
      s.job = 'rebound';
    } else if (lane && order !== 'cover' && (!this.undead || !enemy || dist(p, enemy.pos) > 5)) {
      goal.set(lane.x, 0, lane.z);
      s.job = lane.job;
    } else if (cover && dist(p, captain.pos) > 5.2) {
      goal.copy(captain.pos);
      goal.x += Math.sin(arc) * 2.6;
      goal.z += Math.cos(arc) * 2.6;
      s.job = 'cover';
    } else if (enemy) {
      const q = enemy.pos;
      const d = dist(p, q) || 0.1,
        dx = (p.x - q.x) / d,
        dz = (p.z - q.z) / d;
      const reload = s.shoot > t + 0.6;
      const combo = (enemy.wrapped > 0 || enemy.caughtUntil > g.t) && d < 8 && s.special < t + 1.25;
      const gap =
        (combo
          ? 1.1
          : reload || m.hp < 32
            ? 8
            : s.main === 2 || order === 'attack'
              ? 3.1
              : s.role === 2
                ? 8.4
                : 5.5) + s.drift;
      const flank = combo ? 0.35 : s.side * (d < 14 ? 2.9 : 1.7) + (seen?.lean || 0) * level * 0.3;
      goal.set(q.x + dx * gap - dz * flank, 0, q.z + dz * gap + dx * flank);
      s.job = reload ? 'withdraw' : 'flank';
      if (!reload && t > s.hop && d < 4.5 && random() < 0.15 && p.y < 0.15) {
        m.vel.y = 5.8;
        s.hop = t + 2.3 + random();
      }
    } else {
      const anchor = this.versus ? ball.pos : captain.pos;
      const gap = this.versus ? 5 : cover ? 2.4 : 5.5;
      goal.set(anchor.x + Math.sin(arc) * gap, 0, anchor.z + Math.cos(arc) * gap - 1.5);
    }
    if (g.mad) playTour(this, s);
    if (this.plan) {
      this.plan.confine(goal, null, 0.55);
      const step = this.routes.steer(m.tp, goal);
      goal.x = step.x;
      goal.z = step.z;
    } else {
      goal.x = clamp(goal.x, -10.35, 10.35);
      goal.z = clamp(goal.z, -17.1, 17.1);
    }
  }
  move(s, dt) {
    const { m, goal, level } = s,
      g = this.g,
      t = this.clock,
      p = m.tp,
      v = m.vel;
    if (s.seat) {
      p.set(s.seat.x, s.seat.h || 0, s.seat.z);
      v.set(0, 0, 0);
      if (s.enemy) m.ty = face(p, s.aim);
      else m.ty = s.seat.yaw || 0;
      return;
    }
    const d = dist(p, goal),
      wait = s.stun > t || s.locked > t || s.hesitate > t;
    const tempo =
      (['drive', 'medic', 'rebound', 'cut', 'receive'].includes(s.job) ? 7.8 : 6.2) * (0.845 + level * 0.075);
    let speed =
      (wait ? 0 : s.snare > t ? 0.18 : 1) *
      Math.min(tempo, Math.max(0, d - (s.job === 'medic' ? 1 : 0.21)) * 4);
    const k = 1 - Math.exp(-(s.stun > t ? 1.65 : 11) * dt);
    let x = ((goal.x - p.x) * speed) / Math.max(d, 0.01),
      z = ((goal.z - p.z) * speed) / Math.max(d, 0.01);
    const move = s.move;
    if (move && !wait) {
      const a = Math.cos(m.ty),
        b = -Math.sin(m.ty);
      // Plant before changing direction. Otherwise a full-speed forward
      // drive overwhelms the backward impulse and the step-back slides.
      const drive = move.move === 3 ? 0.04 : move.move === 2 ? 0.48 : 0.28;
      x = drive * x + a * move.strafe + b * move.forward;
      z = drive * z + b * move.strafe - a * move.forward;
      const scale = Math.max(1, Math.hypot(x, z) / tempo);
      x /= scale;
      z /= scale;
      if (move.jump && Math.abs(v.y) < 1 && p.y <= g.floorAt(p.x, p.z, p.y) + 0.15) {
        v.y = 4.3;
        s.gather = t + 0.13;
      }
    }
    for (const other of this.players) {
      if (other === m || !alive(other)) continue;
      const r = dist(p, other.pos);
      if (r >= 1.2 || r <= 0.001) continue;
      x += ((p.x - other.pos.x) * (1.2 - r) * 4) / r;
      z += ((p.z - other.pos.z) * (1.2 - r) * 4) / r;
    }
    v.x += (x - v.x) * k;
    v.z += (z - v.z) * k;
    v.y -= (g.gk < 0.8 ? 10 : 19) * (g.mod === 'lowgrav' ? 0.45 : 1) * dt;
    const y = p.y;
    p.addScaledVector(v, dt);
    if (this.plan) {
      g.mad.wild.wall(p, 0.34);
      this.plan.confine(p, v, 0.34);
    } else {
      p.x = clamp(p.x, -10.6, 10.6);
      p.z = clamp(p.z, -17.45, 17.45);
    }
    const h = g.floorAt(p.x, p.z, y);
    if (p.y < h) {
      p.y = h;
      v.y = Math.max(0, v.y);
    }
    const view = m.hold ? rim : s.enemy || s.watch ? s.aim : goal;
    const yaw = face(p, view),
      maxTurn = dt * (3.24 + level * 1.55);
    const pitch =
      s.enemy && !m.hold ? Math.atan2(view.y - p.y - 1.44, Math.max(0.1, dist(view, p))) : m.hold ? 0.32 : 0;
    m.ty += clamp(angDiff(m.ty, yaw), -maxTurn, maxTurn);
    m.pitch += clamp(pitch - m.pitch, -maxTurn * 0.62, maxTurn * 0.62);
    s.moves += Math.hypot(v.x, v.z) * dt;
  }
  release(s, velocity, state, shot) {
    const m = s.m;
    if (this.g.ball.holder !== m) return;
    const pos = m.pos.clone().add(new V(-Math.sin(m.ty) * 0.5, 1.65, -Math.cos(m.ty) * 0.5));
    m.hold = false;
    m.grip = null;
    m.handleCode = 0;
    s.held = 0;
    this.net.fromClient({ t: 'rel', p: pos.toArray(), v: velocity.toArray(), st: state, sh: shot }, m);
  }
  drive(s, dt) {
    const { m, random, level } = s,
      g = this.g,
      t = this.clock,
      p = m.pos;
    s.held += dt;
    if (!(this.bench.ping?.until > g.t) && (s.move?.delay || s.move?.move === 3 || s.gather > t)) return;
    if (s.held < 0.46 || s.locked > t || s.stun > t || s.blind > t) return;
    const d = dist(p, rim);
    const start = p.clone().add(new V(-Math.sin(m.ty) * 0.5, 1.65, -Math.cos(m.ty) * 0.5));
    const G = gravity(g);
    // A real pass can bounce or be stolen. Look for a person cutting ahead.
    const ping = this.bench.ping;
    const call = ping?.until > g.t && this.players.find((q) => id(q) === ping.id && alive(q));
    if (!this.versus && (call || ((s.soldPass || d > 4.8) && s.passAt !== m.caughtAt))) {
      s.passAt = m.caughtAt;
      const plan = this.setPlay?.by === m.id ? this.setPlay : null;
      const available = this.players.filter((q) => alive(q) && q !== m);
      const target =
        call && dist(p, call.pos) < 16
          ? call
          : plan
            ? available.find((q) => id(q) === plan.outlet)
            : available.find(
                (q) =>
                  !isBot(q) &&
                  dist(p, q.pos) > 2.1 &&
                  dist(p, q.pos) < 13 &&
                  (dist(q.pos, rim) < d + 2 || s.attempts > s.passes),
              );
      const relay = isBot(target);
      const open =
        !relay ||
        (this.chain < 1 &&
          plan?.lane > 0.47 &&
          (plan.pressure > 0.44 || dist(target.pos, rim) < d - 2.8) &&
          !this.states.get(target.id)?.rescueWho);
      const chance = relay
        ? plan.pressure > 0.6
          ? 0.9
          : 0.54
        : s.role === 1 || s.attempts > s.passes
          ? 0.97
          : 0.69;
      if (target && open && (call || s.soldPass || random() < chance)) {
        const end = target.pos.clone().addScaledVector(target.vel, relay ? 0.34 : 0.21);
        end.x = clamp(end.x, -10.25, 10.25);
        end.z = clamp(end.z, -16.8, 16.8);
        end.y = target.pos.y + 1.02;
        const flight = Math.max(0.87, dist(p, end) / 12);
        const v = Ball.solve(start, end, G, flight);
        this.release(s, v, 'free');
        this.pass = { to: id(target), end, until: t + flight + 0.49 };
        this.assignAt = t;
        for (const peer of this.states.values()) peer.yieldUntil = t + 1.87;
        s.passes++;
        return;
      }
    }
    if (d > (s.role === 2 ? 9.6 : 5.6 + s.drift) && s.held < 5.8) return;
    if (Math.abs(angDiff(m.ty, face(p, rim))) > 0.19 && s.held < 6.2) return;
    const target = rim.clone(),
      error = [0.63, 0.37, 0.245][level] * (0.55 + d * 0.085);
    target.x += (random() - random()) * error * 1.8;
    target.z += (random() - random()) * error * 1.5;
    const flight = clamp(0.74 + d * 0.052, 0.82, 1.9) / Math.sqrt(g.gk);
    this.release(s, Ball.solve(start, target, G, flight), 'shot', {
      pts: d > 6.75 || Math.abs(p.x) > 7.2 ? 3 : 2,
      d,
      perfect: false,
    });
    if (!this.versus) s.yieldUntil = t + 3.2;
    s.attempts++;
    s.shoot = t + 0.42;
  }

  fire(s) {
    const { m, level, random } = s,
      t = this.clock,
      g = this.g;
    if (t < s.shoot || t < s.stun || t < s.noticed || t < s.hesitate || m.hold || m.hp <= 0) return;
    const p = m.pos,
      d = dist(p, s.aim);
    if (Math.abs(angDiff(m.ty, face(p, s.aim))) > 0.12) return;
    const origin = p.clone().setY(p.y + 1.44);
    const aim = new V(
      -Math.sin(m.ty) * Math.cos(m.pitch),
      Math.sin(m.pitch),
      -Math.cos(m.ty) * Math.cos(m.pitch),
    );
    const trick = t > s.special && s.enemy && signature(s, s.enemy, d, g);
    if (trick) {
      m.gun = GUNS.findIndex((gun) => gun.id === trick);
      const gun = GUNS[m.gun];
      if (trick === 'bazooka') {
        aim.y += Math.min(0.14, (d * 7 * g.gk) / (2 * 24 * 24));
        aim.normalize();
      }
      this.net.fromClient(
        { t: 'court', i: m.gun, o: origin.toArray(), d: aim.toArray(), power: 1, left: s.side === 1 },
        m,
      );
      s.tricks++;
      s.special = trick === 'netbow' ? t + 1.35 : t + Math.max(gun.reload, 5.7) + random() * 3;
      s.shoot = t + Math.max(1 / gun.rate, 0.84) + 0.18 * random();
      return;
    }
    m.gun = s.main;
    const gun = GUNS[m.gun];
    if (s.mag <= 0) s.mag = gun.mag;
    if (s.burst <= 0) s.burst = gun.auto ? 3 + Math.floor(random() * 6) : 1 + Math.floor(random() * 3);
    const hits = new Map();
    const targets = this.versus ? [...this.players, ...g.clowns] : g.clowns;
    for (let k = 0; k < (gun.pellets || 1); k++) {
      const a = aim.clone();
      a.x += (random() - random()) * gun.spread * 2;
      a.y += (random() - random()) * gun.spread * 2;
      a.z += (random() - random()) * gun.spread * 2;
      a.normalize();
      let first = null,
        range = a.y < 0 ? Math.min(50, -origin.y / a.y) : 50;
      for (const who of targets) {
        if (who === m || !alive(who)) continue;
        // The host has no Mate. Use exactly the same capsule set as other people.
        const hit = who === g.player ? m.hitTest.call(who, origin, a) : who.hitTest(origin, a);
        if (hit && hit.t < range) {
          first = hit;
          range = hit.t;
        }
      }
      const stop = g.mad?.wild.strike(origin, a, range, gun.dmg);
      if (stop < range) {
        range = stop;
        first = null;
      }
      const end = origin.clone().addScaledVector(a, range);
      if (k === 0) this.net.fromClient({ t: 'f', e: end.toArray(), g: m.gun }, m);
      if (!first) continue;
      const { clown: who, part } = first;
      const strength = gun.dmg * (gun.pellets ? clamp(1.25 - range * 0.055, 0.25, 1) : 1);
      if (part === 'wall') {
        this.net.fromClient({ t: 'wall', i: who.id, q: strength }, m);
        continue;
      }
      const hit = hits.get(who) || { d: 0, h: false, at: end.toArray() };
      hit.d += strength * (part === 'head' ? 2.1 : 1);
      hit.h ||= part === 'head';
      hits.set(who, hit);
    }
    for (const [who, hit] of hits) {
      s.hits++;
      if (who.mate || who === g.player) {
        if (g.mad?.rule === 3) g.mad.pass(m.id, id(who));
        this.net.relay({ t: 'pvp', to: id(who), from: m.id, d: hit.d * 0.42 });
      } else {
        this.net.fromClient({ t: 'dmg', i: who.id, g: gun.id, ...hit }, m);
      }
    }
    s.mag--;
    s.burst--;
    s.shoot =
      t + Math.max(1 / gun.rate, (gun.auto ? 0.075 : 0.195) + (0.035 - level * 0.013) + random() * 0.04);
    if (!s.mag) s.shoot = t + gun.reload + 0.1;
    else if (!s.burst) s.shoot += [0.64, 0.4, 0.23][level] + random() * 0.35;
  }
}
