import { profiles, seeded, isBot } from './botKit.js';
import { machinePlans } from './rigLinks.js';
import { Huddle } from './huddle.js';
import { bounded, dist, nearest, team } from './disasterSpace.js';
import { PilotMotor } from './pilotMotor.js';

// Only the room host owns a pilot. Nothing here awards a hit, moves a body,
// changes a timer, spends the city treasury or submits a player's ballot.
export class DisasterPilots {
  constructor(bench, sim) {
    this.bench = bench;
    this.pilots = new Map();
    this.config = bench?.config || {};
    this.order = this.config.tactics;
    this.huddles = new Map();
    this.calls = new Map();
    this.formation = new Map();
    for (const m of bench?.active || []) this.replace(sim, m);
  }
  replace(o, m) {
    const b = o.q.crew[m.id];
    if (!b || b.left || !isBot(m)) return;
    const seed = (this.bench.seed + 871 * m.bot + 1345 * m.id) >>> 0;
    const rand = seeded(seed);
    const [, , , , tool, mutation, role, model] = profiles[m.bot];
    b.bot = m.bot;
    delete o.inputs[b.id];
    delete b.pick;
    b.vote = -1;
    b.candidate = -1;
    const join = {
      kit: machinePlans[model][1],
      tool,
      mutation,
      role,
      secret: Math.floor(rand() * 12),
      pattern: m.bot % 4,
    };
    if (!b.signed) o.input(m.id, { join, round: o.q.round });
    this.pilots.set(m.id, {
      m,
      rand,
      seed,
      join,
      think: 0,
      round: -1,
      moves: 0,
      actions: 0,
      shots: 0,
      commands: 0,
    });
  }
  direct(order) {
    this.order = order;
    this.calls.clear();
    this.regroup = 0;
  }
  rally(o, b) {
    if (!b || b.left || isBot(b) || (o.q.race && !o.q.teamGame)) return false;
    const side = o.q.teamGame ? b.side : 0;
    const stamp = this.calls.get(side);
    if (stamp && stamp.round === o.q.round && stamp.until - 2.6 > o.t) return false;
    this.calls.set(side, { id: b.id, round: o.q.round, until: o.t + 5.6 });
    this.regroup = 0;
    return true;
  }
  assign(o) {
    const { q, t } = o;
    if (this.round !== q.round) {
      this.round = q.round;
      this.huddles.clear();
      this.calls.clear();
      this.regroup = 0;
    }
    if (this.regroup > t) return;
    this.regroup = t + 0.2;
    this.formation.clear();
    if (q.race && !q.teamGame) return;
    const crew = team(q);
    for (const side of q.teamGame ? [0, 1] : [0]) {
      const allies = q.teamGame ? crew.filter((b) => b.side === side) : crew;
      const bots = allies.filter(isBot);
      if (!bots.length) continue;
      const stamp = this.calls.get(side);
      const caller = stamp?.until > t && allies.find((b) => b.id === stamp.id && !b.ghost);
      const people = allies.filter((b) => !isBot(b));
      const human = people.some((b) => !b.ghost);
      const order = caller
        ? 'rally'
        : !human
          ? 'attack'
          : people.some((b) => b.id === 0)
            ? this.order
            : 'mix';
      if (!this.huddles.has(side)) this.huddles.set(side, new Huddle(this.bench.seed + side * 67 + q.round));
      const runner = bots.find((b) => !b.ghost && b.held >= 0) || bots.find((b) => !b.ghost) || bots[0];
      const mission = { ...o.target(runner), progress: o.progress(runner) };
      const danger = [...q.mobs, ...(q.boss.hp > 0 ? [q.boss] : [])];
      const body = (b) => ({
        id: b.id,
        hp: b.hp,
        x: b.x,
        z: b.z,
        vx: b.vx,
        vz: b.vz,
        ride: b.ride,
        ghost: b.ghost,
        role: b.bot,
      });
      const plan = this.huddles
        .get(side)
        .plan(t, caller ? [body(caller)] : people.map(body), bots.map(body), mission, order, danger);
      for (const [id, job] of plan)
        this.formation.set(id, { ...job, ...bounded(q, job.x, job.z, 1.35), order });
    }
  }
  update(o) {
    const { q, t } = o;
    if (q.finished) return;
    if (!q.intermission) this.assign(o);
    for (const [id, s] of this.pilots) {
      const b = q.crew[id];
      if (!b || b.left) {
        this.pilots.delete(id);
        continue;
      }
      if (s.round !== q.round) {
        s.round = q.round;
        b.bot = s.m.bot;
        if (!b.signed) o.input(id, { join: s.join, round: q.round });
        s.motor = new PilotMotor(s.seed + q.round, this.config.level);
        s.think = t + 0.13 + s.rand() * 0.33;
        s.first = t;
        s.turn = t + 1.4;
        s.action = s.board = s.jump = s.fire = s.swap = s.help = s.power = s.pause = t;
        s.stuck = 0;
        s.side = s.rand() < 0.5 ? 1 : -1;
        s.style = s.rand();
      }
      if (q.intermission || s.think > t) continue;
      const gap = [0.134, 0.096, 0.07][this.config.level];
      s.think = t + gap * (0.87 + s.rand() * 0.33);
      const input = this.plan(o, b, s);
      input.round = q.round;
      o.input(id, input);
      if (input.x || input.y) s.moves++;
      if (input.buttons) s.actions++;
      if (input.fire) s.shots++;
      if (input.cmd) s.commands++;
    }
  }
  plan(o, b, s) {
    const { q, t } = o,
      { level } = this.config;
    const j = q.type === 'party' ? q.index : -1,
      i = q.progress,
      test = q.task === 'test';
    const using = (key, cool = 0.4) => {
      s.action = t + cool + s.rand() * 0.14;
      return key;
    };
    const threats = o.targets(b);
    const hostile = nearest(b, threats, 22);
    const peers = team(q).filter((a) => a !== b && !o.rival(b, a) && !a.ghost);
    const leader =
      nearest(
        b,
        peers.filter((a) => !isBot(a)),
      ) || peers[0];
    const ghost = b.ghost;
    if (b.edit) return { x: 1, buttons: s.action <= t ? using(q.builds ? 1 : 16) : 0 };
    if (b.seat != null) {
      if (!q.crew[b.seat]?.ride || (q.race && j === 10)) return { buttons: 32 };
      return { fire: !!hostile, buttons: hostile && s.action <= t ? using(16, 2.4) : 0 };
    }
    if (j === 7 && b.disguise > t && !ghost) return { x: 0, y: 0 };
    const point = o.target(b);
    const a = j === 8 ? q.game.hub : b;
    const goal = q.task === 'city' ? { x: -16 + i * 5, z: 5 } : point;
    let reach = j === 10 ? 1.3 : q.task === 'city' ? 1 : Math.max(0.82, (point.reach || 3) - 0.7);
    const range = dist(a, goal);
    let target = goal,
      action = true,
      job = 'route';
    const play = this.formation.get(b.id);
    const order = play?.order;
    // Routes which require individual control (e.g. the eight-legged robot,
    // prop hunt and parking) can't use an escort's steering input.
    const solo = [7, 8, 10].includes(j) || test;
    const cargo = b.held >= 0 || (j === 5 && b.fare >= 0) || (j === 13 && b.pass >= 0);
    const together = q.task === 'convoy' || q.task === 'defend' || q.task === 'past' || q.boss.hp > 0;
    const follow = play && !play.act && !solo && !cargo && (!together || order !== 'mix');
    if (follow) {
      target = play;
      reach = play.job === 'wait' ? 0.9 : 1.38;
      action = false;
      job = play.job;
    } else if (play?.act) job = play.job;
    const mail = q.post;
    if (
      mail?.gate &&
      !mail.step &&
      !mail.result &&
      !solo &&
      !cargo &&
      !ghost &&
      (order === 'mix' || order === 'attack') &&
      b.id === this.pilots.keys().next().value
    ) {
      action = false;
      target = mail.gate;
      reach = 1.7;
      job = 'courier';
    }
    if (q.task === 'choose') {
      action = false;
      target = leader || goal;
      reach = 3.8;
      job = 'guard';
    }
    if (ghost) {
      target = b.role === 1 || b.role === 4 ? leader || goal : hostile || leader || goal;
      reach = 1.9;
      action = false;
      job = 'haunt';
    }
    let buttons = 0,
      cmd = 0;
    const close = range <= reach;
    const mustJump = q.task === 'farm' || (q.task === 'launchpad' && i === 3) || (test && i === 3) || j === 5;
    const parked = j === 10 && range < 2.45 && b.ride;
    if (s.turn < t) {
      s.turn = t + 0.85 + s.rand() * 1.7;
      if (s.rand() < 0.31) s.side *= -1;
      if (s.rand() < (2 - level) * 0.058) s.pause = t + 0.13 + s.rand() * 0.36;
    }
    if (!ghost) {
      if (
        s.action <= t &&
        action &&
        (close || parked || j === 2 || (test && i === 0) || ['defend', 'convoy'].includes(q.task))
      ) {
        buttons |= using(1, 0.28 + (2 - level) * 0.04);
      }
      if (order !== 'hold' && !b.ride && q.spawnMounted && t >= s.board) {
        buttons |= 32;
        s.board = t + 1.28;
      }
      if (t >= s.jump && ((action && mustJump && range < 6) || s.stuck > t || (b.deck && t >= s.jump + 1))) {
        buttons |= 8;
        s.jump = t + 0.59 + s.rand() * 0.27;
      }
      if (
        t >= s.swap &&
        ((b.bill?.rounds && b.bill.gun === b.tool && b.coins < 3) ||
          (hostile && b.tool === 5 && hostile.variant === 4))
      ) {
        buttons |= 2;
        s.swap = t + 2;
      }
      if (t >= s.help && b.ride && b.rig?.health?.some((x) => !x) && b.coins >= 6) {
        cmd = 9;
        s.help = t + 6;
      }
      if (t >= s.power && hostile && b.hero) {
        cmd = 5;
        s.power = t + 12;
      }
    }
    let fire = false;
    if (
      s.fire <= t &&
      j !== 7 &&
      (ghost ||
        hostile ||
        q.boss.hp > 0 ||
        ['past', 'defend', 'convoy'].includes(q.task) ||
        (test && i === 1))
    ) {
      fire = s.rand() < [0.72, 0.9, 0.98][level];
      s.fire = t + (ghost ? 0.64 : [0.245, 0.155, 0.11][level]);
    }
    const steer = { x: target.x, z: target.z, reach: Math.max(0.7, reach * 0.67), brake: true };
    // Approach from distinct lanes. Keep the actual ring clear for the delivery.
    if (range > reach + 4 && j !== 8 && target === goal) {
      const offset = s.side * (s.style + 0.35) * Math.min(1.6, range * 0.12);
      steer.x += (offset * (a.z - goal.z)) / range;
      steer.z -= (offset * (a.x - goal.x)) / range;
    }
    const danger = q.hazards.filter((h) => h.damage > 0 && h.at - t < 1.8 && h.at > t && h.owner !== b.id);
    if (mail?.strike && !mail.strike.hit) danger.push({ ...mail.strike, r: 5.25 });
    const move = s.motor.move(
      t,
      { id: b.id, x: a.x, z: a.z, vx: a.vx || 0, vz: a.vz || 0 },
      steer,
      ghost || parked ? [] : danger,
    );
    if (move.stuck) s.stuck = t + 0.52;
    s.job = job;
    if (parked || (s.pause > t && !close)) return { buttons, fire, cmd, x: 0, y: 0 };
    return { x: move.x, y: move.y, buttons, fire, cmd };
  }
}
