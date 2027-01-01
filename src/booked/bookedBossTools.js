// Host-only helpers. The shared boss record contains only plain JSON.
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));
export const mix = (a, b, f) => a + (b - a) * f;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const near = (a, b, radius) => dist(a, b) <= radius;
export const point = (x, z, y = 0) => ({ x, y, z });
export const hand = (p, h = 1.48) => point(p.x, p.z, p.y + h);
export const alive = (p) => p && !p.left && p.hp > 0 && !p.ghost;
export const active = (p) => p && !p.left;
export const pick = (list, target) => {
  let best = null,
    range = Infinity;
  for (const v of list) {
    const d = dist(v, target);
    if (d < range || (d === range && v.id < best.id)) {
      best = v;
      range = d;
    }
  }
  return best;
};
export function place(v, a) {
  v.x = a.x;
  v.y = a.y;
  v.z = a.z;
  return v;
}
export function fly(v, a, b, f, arch = 0) {
  const u = clamp(f);
  v.x = mix(a.x, b.x, u);
  v.y = mix(a.y, b.y, u) + 4 * u * (1 - u) * arch;
  v.z = mix(a.z, b.z, u);
  return v;
}
export function turn(a, b) {
  a.face = Math.atan2(b.x - a.x, b.z - a.z);
}
export function walk(a, target, step) {
  const d = dist(a, target);
  if (d < 0.015) return;
  turn(a, target);
  const k = Math.min(step / d, 1);
  a.x += (target.x - a.x) * k;
  a.z += (target.z - a.z) * k;
}
export function custom(q, at) {
  q.ball = {
    kind: 'custom',
    owner: -1,
    from: -1,
    to: -1,
    vx: 0,
    vy: 0,
    vz: 0,
    team: q.ball.team ?? 0,
    bank: false,
    points: 2,
    start: q.t,
  };
  if (at) place(q.ball, at);
  return q.ball;
}
export function phase(b, q, name, duration = 0) {
  b.phase = name;
  b.start = q.t;
  b.duration = duration;
  b.fraction = 0;
}
export function advance(b, q) {
  b.fraction = b.duration > 0 ? clamp((q.t - b.start) / b.duration) : 0;
  return b.fraction;
}
export function rest(c) {
  c.x = c.z = 0;
  c.shoot = c.trick = c.pass = c.act = c.hold = c.jump = false;
}
export function attack(team) {
  return team === 0 ? -1 : 1;
}
export function dead(id, x, z) {
  return { id, x, y: 0, z, face: 0, benched: false };
}
export class BossPlay {
  constructor(sim) {
    this.s = sim;
    this.q = sim.q;
    this.b = sim.q.boss;
  }
  live(team) {
    return this.s.players().filter((p) => alive(p) && (team == null || p.team === team));
  }
  set(name, duration) {
    phase(this.b, this.q, name, duration);
  }
  winner() {
    const [a, b] = this.q.score;
    return a === b ? -1 : a > b ? 0 : 1;
  }
  next(team) {
    return this.q.zed || !this.live(1 - team).length ? team : 1 - team;
  }
  award(team, points, player) {
    this.s.score(team, points, player?.team === team ? player : undefined);
  }
  spark(pos, color = '#ffcb49', y = 0.8) {
    this.s.flash(pos.x, pos.y + y, pos.z, color);
  }
}
