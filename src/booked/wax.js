import { clamp, distance, closest, side, toward } from './floor.js';
import { Trial, ready, fraction, markTime, choose, beat } from './trials.js';

export class Wax extends Trial {
  constructor(s) {
    super(s, 12, 'Rolled up in velvet', 'Envueltos en terciopelo');
    this.a = s.q.wax = {
      x: -5.52,
      z: 4.12,
      face: 0,
      speed: 0,
      spin: 0,
      stage: 'park',
      since: -6,
      by: -1,
      trail: [],
      caught: [],
      pull: { x: 4.93, z: 0 },
      start: 0,
      roller: 0,
      down: 0,
      stunt: 0,
      stack: 0,
    };
  }
  polish(p) {
    const { s, a } = this,
      q = s.q;
    Object.assign(a, { stage: 'polish', since: q.t, speed: 11, by: p.id, trail: [], caught: [], stack: 0 });
    a.x = p.team ? -3.5 : 3.5;
    a.z = p.team ? -8.1 : 8.1;
    a.sign = side(p.team);
    this.last = null;
    s.flash(a.x, 0.26, a.z, '#9df8fb', 'jump');
    s.pose(p, 'pass', 0.36);
    s.note('Watch your step!', '¡Cuidado con el piso!', 1.1);
    if (q.zed) {
      for (let i = q.foes.length; i < 7; i++) {
        const f = s.foe(((i % 4) - 1.5) * 2, ((i % 3) - 1) * 1.75);
        f.stun = q.t + 0.48;
      }
    }
  }
  drop(p) {
    const { s, a } = this,
      q = s.q;
    Object.assign(a, { stage: 'drop', start: q.t, puller: p.id });
    const counter = p.slide > q.t || distance(p, a.pull) < 1.35;
    if (counter && !p.left && !p.ghost) {
      p.vy = 14;
      p.block = q.t + 1.26;
      p.guard = q.t + 0.8;
      p.vx = -p.x * 1.48;
      p.vz = side(p.team) * 9;
      p.slide = q.t + 0.68;
      a.stunt = q.t;
      s.pose(p, 'block', 1);
      s.note('Counterweight express!', '¡Al cielo con el contrapeso!', 0.94);
    }
    s.flash(0, 4.5, 0, '#ff6a4b', 'jump');
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (!ready(q, p, c)) return;
    if (a.stage === 'park') this.polish(p);
    else if (a.stage === 'polish' && q.t - a.since > 0.72) this.drop(p);
    else return;
    markTime(q, p);
    return true;
  }
  slide(v, pad) {
    const { s, a } = this,
      q = s.q;
    if (!pad || v.y > 0.33 || v.stun > q.t || v.ghost) return;
    if (distance(v, pad) < 1.85) {
      if (v.slide <= q.t) {
        const n = toward(v, { x: 0, z: 0 });
        v.vx = n.x * 5;
        v.vz = n.z * 7;
        s.flash(v.x, 0.2, v.z, '#aff9ff', 'slide');
      }
      v.slide = q.t + 1.07;
      v.waxed = q.t + 0.94;
    }
    if (v.waxed > q.t && Math.abs(v.z) < 5.2 && a.stage === 'polish') {
      v.vz += clamp(-v.z * 1.5 - v.vz, -0.26, 0.26);
      v.vx += clamp(-v.x * 0.9 - v.vx, -0.13, 0.13);
    }
  }
  capture(v, monster) {
    const { s, a } = this,
      q = s.q,
      p = q.crew[a.puller];
    if (v.waxed < q.t || !v.waxed || Math.abs(v.x) > 4.58 || Math.abs(v.z - a.roller * 2.6) > 2.16 || v.y > 0.7)
      return;
    if (monster) {
      if (v.hp <= 0) return;
      v.hp = 0;
      p.kos++;
      a.stack++;
      s.score(0, 1, p);
      this.advance();
    } else {
      if (v.team === p.team || v.ghost || v.stun > q.t) return;
      if (v === s.owner()) s.loose(v.x, 1.6, v.z, 0, 6, -3);
      v.stun = q.t + 1.15;
      v.vx = 0;
      v.vz = 6;
      v.vy = 3.45;
      p.steals++;
    }
    a.caught.push({ x: v.x, n: v.id, monster });
    s.flash(v.x, 1, v.z, '#ffd077', 'confetti');
    if (a.stack >= 6) s.note('Six in a burrito!', '¡Seis en un burrito!', 1.72);
  }
  step(dt) {
    const { s, a } = this,
      q = s.q;
    if (a.stage === 'park') return;
    const t = q.t - a.since;
    if (a.stage === 'polish') {
      const path = t * 1.58;
      const x = -a.sign * Math.cos(2.5 * path) * 3.5,
        z = -a.sign * Math.cos(path) * 8.1;
      a.face = Math.atan2(x - a.x, z - a.z);
      a.x = x;
      a.z = z;
      a.spin += dt * 18;
      if (!this.last || distance(a, this.last) > 0.91) {
        this.last = { x, z };
        a.trail.push(this.last);
        if (a.trail.length > 42) a.trail.shift();
      }
      if (q.zed) for (const f of q.foes) f.target = { x: 0, z: 0, until: q.t + 0.74 };
      for (const v of [...s.players(), ...q.foes]) this.slide(v, closest(v, a.trail));
      if (t >= 7.7) this.drop(q.crew[a.by]);
    } else {
      const time = q.t - a.start;
      a.speed = 0;
      a.down = fraction(time, 0, 0.49);
      a.roller = fraction(time, 0.51, 0.76);
      if (time > 0.43 && time < 1.28) {
        for (const f of q.foes) this.capture(f, true);
        for (const p of s.players()) this.capture(p, false);
      }
      if (time > 2.35) {
        a.stage = 'park';
        a.down = a.roller = 0;
        a.trail = [];
        a.caught = [];
      }
    }
  }
  bot(p, c) {
    const { a, s } = this,
      q = s.q;
    c.trick = false;
    if (p.ghost) return;
    if (a.stage === 'park') c.trick = beat(q, p, 4.4);
    else if (a.stage === 'polish' && q.t - a.since > 1.55) {
      const pack = q.foes.filter((v) => v.waxed > q.t && Math.abs(v.z) < 2.9).length;
      c.trick =
        (q.zed ? pack >= 3 || q.t - a.since > 5.73 : p.slide > q.t || (a.by === p.id && q.t - a.since > 3)) &&
        beat(q, p, 0.62);
    }
    if (q.zed && a.stage === 'polish' && p !== s.owner() && !c.hold) {
      s.steer(c, { x: (p.id % 2 ? 1 : -1) * 5, z: 4.2 }, p);
      c.shoot = c.act = false;
    }
  }
}
export function waxHint(q, p, es) {
  const a = q.wax;
  if (a.stage === 'park') return choose(es, 'Trick releases the floor polisher.', 'Truco suelta la pulidora.');
  if (a.stage === 'drop') return choose(es, 'Jump to clear the curtain!', '¡Salta para esquivar el telón!');
  if (p.slide > q.t && !q.zed)
    return choose(es, 'Trick now. Ride the counterweight!', '¡Truco! Sube con el contrapeso.');
  return choose(es, 'Trick drops velvet on the sliding pack.', 'Truco baja el telón sobre la horda.');
}
