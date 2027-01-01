import { clamp, distance, toward } from './floor.js';

export const choose = (es, en, spanish) => (es ? spanish : en);
export const active = (q, p) => !p.left && !p.ghost && p.stun <= q.t;
export const ready = (q, p, c) => c.trick && p.ready <= q.t && active(q, p);
export const target = (q, team) => ({ x: q.rims[team].x, z: q.rims[team].z ?? (q.l - 1.65) * (team ? 1 : -1) });
export const progress = (q) => (q.zed ? '  ' + q.done + '/' + q.goal : '');
export function beat(q, p, seconds, offset = 0) {
  const step = q.t + offset + p.id * 0.187;
  return Math.floor(step / seconds) > Math.floor((step - 1 / 60) / seconds);
}
export function launchAway(f, point, q, force = 12, height = 5) {
  const n = toward(point, f);
  f.vx = n.x * force;
  f.vz = (n.z || 0.3) * force;
  f.vy = height;
  f.stun = q.t + 0.75;
  f.slide = q.t + 0.52;
}
export function scatter(s, point, radius, force = 10, lethal = false) {
  const q = s.q;
  for (const f of q.foes)
    if (f.hp > 0 && !(f.hiding > q.t) && distance(point, f) < radius) {
      launchAway(f, point, q, force);
      if (lethal) f.hp = 0;
      s.flash(f.x, 1, f.z, '#75ffc0', 'hit');
    }
}
export function markTime(q, p, seconds = 0.4) {
  p.ready = q.t + seconds;
}
export function carrier(q, p) {
  return q.ball.kind === 'hold' && q.ball.owner === p.id;
}
export function fraction(t, start, span) {
  return clamp((t - start) / span, 0, 1);
}
// Co-op jobs count a physical objective separate from the points on the glass.
export class Trial {
  constructor(sim, quota, goalEN, goalES) {
    this.s = sim;
    const q = sim.q;
    if (q.zed) Object.assign(q, { goal: quota, done: 0, job: goalEN, jobES: goalES });
  }
  advance(n = 1) {
    const { s } = this,
      q = s.q;
    if (!q.zed || q.finished || q.warm) return;
    q.done = Math.min(q.goal, q.done + n);
    if (q.done === q.goal) s.finish(0, q.job + '! ' + q.done + '/' + q.goal, q.jobES + ' · ' + q.done + '/' + q.goal);
  }
  expire() {
    const q = this.s.q;
    if (q.ball.kind === 'shot' && q.t - q.ball.start < 3.8) return true;
    if (q.zed) {
      this.s.finish(
        1,
        'Out of time  ' + q.done + '/' + q.goal + '  ' + q.job,
        'Se acabó el tiempo  ' + q.done + '/' + q.goal + '  ' + q.jobES,
      );
      return true;
    }
    return false;
  }
}
