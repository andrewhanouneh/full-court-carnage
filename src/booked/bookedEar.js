import { stealTime } from './heartmath.js';
import {
  BossPlay,
  advance,
  alive,
  clamp,
  custom,
  dead,
  dist,
  fly,
  hand,
  near,
  pick,
  place,
  point,
  rest,
  turn,
  walk,
} from './bookedBossTools.js';

const perch = [point(-7.2, 2.75), point(7.2, 1.25), point(-6.4, -4), point(6.4, -5)];

// The ear is an honest tell. Its direction follows the crown sample shared
// with everyone. The four hecklers throw past a fifth who saws at the stilt.
export class Ear extends BossPlay {
  constructor(sim) {
    super(sim);
    const { b, q } = this;
    q.time = 96;
    b.starters = [...perch.map((p, i) => dead(i, p.x, p.z)), dead(4, -7, -1.3)];
    b.mascot = {
      x: 0,
      y: 0,
      z: q.zed ? -2.15 : 0,
      face: 0,
      phase: 'lost',
      fraction: 0,
      stilt: 3,
      look: 0,
      crown: false,
    };
    this.reach = {};
    this.turns = 0;
    this.offset = ((q.round || 1) - 1) % 4;
    this.resetCrown();
  }
  resume() {
    if (this.b.mascot.crown) this.lift();
    else this.resetCrown();
  }
  resetCrown() {
    const { b, q } = this;
    this.set('lost', 1.35);
    this.steals = 0;
    const guard = (this.turns + this.offset) % 4;
    b.crown = { ...hand(b.starters[guard]), mode: 'held', owner: -1, guard };
    b.mascot.phase = 'lost';
    b.arm = null;
    b.mark = point(0, 1);
    b.rush = false;
    b.raidAt = q.t + 2.25;
    custom(q, hand(b.mascot, 1.07));
  }
  toss() {
    const { b, q } = this;
    this.turns++;
    const a = hand(b.starters[b.crown.guard], 1.56);
    const exit = (this.turns + this.offset) % 4;
    const to = hand(b.starters[exit], 1.62);
    b.crown.mode = 'air';
    this.flight = { a, to, exit, started: q.t };
    b.mark = fly(point(0, 0), a, to, 0.5);
    this.set('lost', clamp(dist(a, to) / 6.5, 1.7, 2.6));
  }
  hold(p) {
    const { b, s } = this;
    b.crown.owner = p.id;
    b.crown.mode = 'carry';
    b.arm = null;
    b.mark = hand(b.mascot, 0);
    this.set('carry', 7.5);
    this.spark(p, '#f4b82a', 2);
    s.note('Crown caught. Pass it to the mascot!', '¡Atrapaste la corona! Pásala a la mascota.');
  }
  throne(p) {
    const { b } = this;
    b.team = p.team;
    b.crown.owner = -1;
    b.crown.mode = 'return';
    b.rush = false;
    this.from = hand(p, 1.97);
    this.set('return', 0.83);
    this.s.note('Watch his ear.', 'Fíjate en la oreja.', 1.5);
  }
  lift() {
    const { b, q } = this;
    b.mascot.phase = 'lift';
    b.mark = hand(b.mascot, 0);
    this.set('lift', 7);
    this.rider = null;
    custom(q, hand(b.mascot, 1.18));
    this.s.note('Climb the paw. Try that dunk again!', '¡Súbete a la pata! Otra oportunidad.');
  }
  lob(rider) {
    const { b, q, s } = this;
    b.lobs = (b.lobs || 0) + 1;
    this.set('lob', rider ? 1.86 : 2.45);
    b.mascot.phase = 'lob';
    const rim = s.hoop(b.team);
    b.mark = point(rim.x, rim.z);
    this.throwFrom = hand(b.mascot, 2.1);
    custom(q, this.throwFrom);
    this.rider = null;
    if (rider) {
      this.rider = { id: rider.id, from: hand(rider, 0), to: point(rim.x, rim.z + (b.team ? -1.05 : 1.05)) };
      rider.vx = rider.vz = rider.vy = 0;
    }
    s.note('Jump at the rim for his first assist!', '¡Salta en el aro! Su primera asistencia.', 1.85);
  }
  slap(p) {
    const { b, q } = this;
    this.award(p.team, 2, p);
    this.set('slam', 0.55);
    this.slamFrom = hand(p, 2);
    this.rider = null;
    this.spark(this.s.hoop(p.team), '#ffbd32', 0);
    q.foes.length = 0;
    b.rush = false;
  }
  action(p, c) {
    const { b, q } = this;
    if (c.act || c.hold || c.jump) this.reach[p.id] = q.t + 0.46;
    if (b.phase === 'five' && (c.act || c.jump) && near(p, b.mascot, 2.55)) {
      b.mascot.phase = 'cheer';
      this.set('cheer', 1.85);
      this.spark(b.mascot, '#faec54', 2.7);
      this.s.note('He waited for that.', 'Lo estaba esperando.', 1.65);
      return true;
    }
    if (b.phase === 'carry') {
      const holder = q.crew[b.crown.owner];
      if (p.id === b.crown.owner && (c.pass || c.act)) {
        if (near(p, b.mascot, 5.8)) this.throne(p);
        else this.s.note('Get closer before passing.', 'Acércate para pasarla.', 1);
        return true;
      }
      if (
        alive(p) &&
        alive(holder) &&
        p.team !== holder.team &&
        c.act &&
        near(p, holder, 1.78) &&
        q.t - b.start > 0.92 + 0.29 * this.steals
      ) {
        this.steals++;
        this.hold(p);
        return true;
      }
    }
    if (b.rush && (c.shoot || c.act || c.hold) && near(p, b.starters[4], 2.27)) {
      b.rush = false;
      b.raidAt = q.t + 5.6;
      this.spark(b.starters[4], '#6dffd2');
      if (p.ghost) {
        b.arm = { ...hand(p), id: p.id };
        this.armUntil = q.t + 0.56;
      }
      this.s.note('Stilt saved!', '¡Salvaste el zanco!', 1.1);
      return true;
    }
    if (b.phase === 'lift' && alive(p) && (c.jump || c.act) && near(p, b.mascot, 2.56)) {
      if (q.zed || p.team === b.team || b.fraction >= 0.56) {
        b.team = p.team;
        this.lob(p);
        return true;
      }
    }
    if (b.phase === 'lob') {
      if (this.rider?.id === p.id) return true;
      c.act = false;
    }
    return ['return', 'slam', 'five', 'cheer'].includes(b.phase);
  }
  rush(dt) {
    const { b, q } = this;
    const scout = b.starters[4];
    if (q.t >= b.raidAt) b.rush = true;
    if (!b.rush) {
      walk(scout, point(this.turns % 2 ? -7 : 7, -1.15), dt * 5.25);
      return;
    }
    walk(scout, b.mascot, dt * 2.65);
    if (near(scout, b.mascot, 0.7)) {
      b.mascot.stilt--;
      b.raidAt = q.t + 5.95;
      b.rush = false;
      this.spark(b.mascot, '#f44446', 0.47);
      this.s.note('Another notch in his stilt!', '¡Otro corte en el zanco!', 1.5);
      if (b.mascot.stilt <= 0) this.expire();
    }
  }
  flightStep(f, dt) {
    const { b, s, q } = this;
    const h = b.crown;
    if (h.mode === 'held') {
      place(h, hand(b.starters[h.guard], 1.7));
      if (f >= 1) this.toss();
      return;
    }
    if (h.mode === 'tip') {
      const p = q.crew[this.tipper];
      if (!alive(p)) return this.resetCrown();
      fly(h, this.from, hand(p, 2), f, 0.62);
      if (f >= 1) this.hold(p);
      return;
    }
    const dest = fly(point(0, 0), this.flight.a, this.flight.to, f, 0.94);
    let best,
      earliest = Infinity;
    for (const p of s.players()) {
      if (this.reach[p.id] <= q.t || !this.reach[p.id] || p.stun > q.t) continue;
      const end = hand(p, 1.82);
      const begin = point(end.x - p.vx * dt, end.z - p.vz * dt, end.y - p.vy * dt);
      const hit = stealTime(h, dest, begin, end, p.ghost ? 1.95 : 1.66);
      if (hit !== null && hit < earliest) {
        best = p;
        earliest = hit;
      }
    }
    place(h, dest);
    if (best?.ghost) {
      const target = pick(this.live(best.team), best);
      if (target) {
        this.tipper = target.id;
        h.mode = 'tip';
        this.from = dest;
        b.arm = { ...hand(best, 1.73), id: best.id };
        this.armUntil = q.t + 0.62;
        this.set('lost', 0.62);
        return;
      }
    } else if (best) return this.hold(best);
    if (f >= 1) {
      h.mode = 'held';
      h.guard = this.flight.exit;
      this.set('lost', 1.02);
    }
  }
  lobStep(f) {
    const { b, s, q } = this;
    const rim = s.hoop(b.team);
    fly(q.ball, this.throwFrom, rim, f, 2.5);
    if (this.rider) {
      const p = q.crew[this.rider.id];
      if (alive(p) && f <= 0.85) {
        fly(p, this.rider.from, this.rider.to, f / 0.85, 1.87);
        p.vx = p.vz = p.vy = 0;
      } else this.rider = null;
    }
    if (f > 0.58) {
      const players = this.live().filter((p) => near(p, rim, 2.74) && this.reach[p.id] > q.t && p.stun <= q.t);
      const cutter = pick(
        players.filter((p) => p.team === b.team),
        rim,
      );
      const block = pick(
        players.filter((p) => p.team !== b.team && p.y > 0.38),
        rim,
      );
      if (block && (!cutter || dist(block, rim) + 0.46 < dist(cutter, rim))) {
        b.team = block.team;
        return this.lift();
      }
      if (cutter) return this.slap(cutter);
    }
    if (f >= 1) this.lift();
  }
  step(dt) {
    const { b, q, s } = this;
    const f = advance(b, q),
      m = b.mascot;
    if (b.arm && q.t > this.armUntil) b.arm = null;
    m.fraction = f;
    m.look = clamp((b.crown.x - m.x) / 6, -1, 1);
    for (let i = 0; i < 4; i++) turn(b.starters[i], b.crown);
    if (b.phase === 'lost' || b.phase === 'carry') this.rush(dt);
    if (q.finished) return;
    switch (b.phase) {
      case 'lost':
        this.flightStep(f, dt);
        break;
      case 'carry': {
        const owner = q.crew[b.crown.owner];
        if (!alive(owner) || f >= 1) return this.resetCrown();
        place(b.crown, hand(owner, 2.2));
        turn(m, owner);
        break;
      }
      case 'return':
        fly(b.crown, this.from, hand(m, 3.15), f, 1.45);
        if (f >= 1) {
          b.crown.mode = 'worn';
          m.crown = true;
          m.phase = 'catch';
          b.mark = { ...s.hoop(b.team) };
          this.set('catch', 1.8);
          this.spark(m, '#fcdf50', 3);
          s.note('He points to the rim. Go!', '¡Señala el aro! ¡Corre!');
        }
        break;
      case 'catch':
        if (f > 0.55) turn(m, s.hoop(b.team));
        if (f >= 1) this.lob();
        break;
      case 'lob':
        this.lobStep(f);
        break;
      case 'lift':
        turn(m, pick(this.live(), m) || b.mark);
        if (f >= 1) this.lob();
        break;
      case 'slam':
        fly(q.ball, this.slamFrom, s.hoop(b.team), f, 0.6);
        if (f >= 1) {
          b.mark = hand(m, 0);
          m.phase = 'five';
          this.set('five', 0);
          q.time = 0;
          s.note('He’s still waiting for that high five.', 'Sigue esperando que le choques la mano.', 3);
        }
        break;
      case 'five':
        turn(m, pick(s.players(), m) || b.mark);
        break;
      case 'cheer':
        if (f >= 1) s.finish(b.team, 'His first assist.', 'Su primera asistencia.');
        break;
    }
  }
  expire() {
    if (!['slam', 'five', 'cheer'].includes(this.b.phase)) {
      if (this.b.mascot.crown) this.s.finish(this.q.zed ? 1 : -1, 'One assist short.', 'Faltó la asistencia.');
      else
        this.s.finish(this.q.zed ? 1 : -1, 'The hecklers take his crown.', 'Los gritones se quedan con la corona.');
    }
    return true;
  }
  bot(p, c) {
    const { s, q, b } = this;
    rest(c);
    if (b.phase === 'lost' || b.phase === 'carry') {
      if (b.crown.owner === p.id) {
        s.steer(c, b.mascot, p, 3.5);
        c.pass = near(p, b.mascot, 5.2) && b.fraction > (this.steals ? 0.125 : 0.178);
      } else if (b.rush && near(p, b.starters[4], 5)) {
        s.steer(c, b.starters[4], p, 1.15);
        c.shoot = true;
      } else if (b.phase === 'lost') {
        s.steer(c, b.mark, p, 0.72);
        const human = this.live(p.team).some((v) => !v.bot);
        const delay = 0.28 + ((q.round + p.profile + p.id) % 7) * 0.047;
        c.hold = b.crown.mode === 'air' && b.fraction > delay && (this.turns > 1 || !human || !q.zed);
      } else {
        const carrier = q.crew[b.crown.owner];
        if (carrier && p.team !== carrier.team) {
          s.steer(c, carrier, p, 1.5);
          c.act = b.fraction > 0.14;
        } else s.steer(c, b.mascot, p, 1.65);
      }
    } else if (b.phase === 'catch' || b.phase === 'lob') {
      s.steer(c, s.hoop(b.team), p, 1.17);
      const timing = ((p.profile * 7 + this.turns + p.id + q.round + (b.lobs || 0) * 3) % 11) * 0.019;
      const invite = b.team === p.team && b.lobs === 1 && this.live(b.team).some((v) => !v.bot);
      c.jump = b.phase === 'lob' && !invite && b.fraction >= (b.team === p.team ? 0.69 : 0.65) + timing;
    } else if (b.phase === 'lift') {
      s.steer(c, b.mascot, p);
      c.act = b.fraction > 0.36;
    } else if (b.phase === 'five') {
      s.steer(c, b.mascot, p, 1.8);
      // Never take a human's high five.
      c.act = !s.players().some((u) => !u.bot) && q.t > b.start + 1.5;
    }
    if (!c.shoot && !c.act) c.shoot = q.foes.some((v) => near(p, v, 3.4));
  }
}

export function earHint(q, p, es) {
  const b = q.boss;
  const t = (en, sp) => (es ? sp : en);
  if (b.rush && b.crown.owner !== p.id) return t('Shoot the stilt thief', 'Tira al ladrón del zanco');
  if (b.phase === 'lost') return t('Jump or Play under the crown', 'Salta o usa Jugada bajo la corona');
  if (b.phase === 'carry' && q.crew[b.crown.owner]?.team !== p.team)
    return t('Play beside the carrier to steal', 'Jugada junto al rival para robar');
  if (b.phase === 'carry')
    return b.crown.owner === p.id
      ? t('Pass near the mascot', 'Pasa cerca de la mascota')
      : t('Guard his last stilt', 'Protege su último zanco');
  if (b.phase === 'return' || b.phase === 'catch') return t('Run to the marked rim', 'Corre hacia el aro');
  if (b.phase === 'lob')
    return b.team === p.team
      ? t('Jump at the hoop for the lob!', '¡Salta en el aro por el pase!')
      : t('Jump ahead of their dunk to block', 'Salta primero para bloquear');
  if (b.phase === 'lift') return t('Play by the paw for a boost', 'Jugada junto a la pata para subir');
  if (b.phase === 'slam') return t('First assist!', '¡Primera asistencia!');
  return t('Play beside him for a high five', 'Jugada a su lado para chocar la mano');
}
