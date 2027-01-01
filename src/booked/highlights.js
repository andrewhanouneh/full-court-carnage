import { clamp, distance } from './floor.js';

// Keep a rolling local shot list. Only two short sequences can survive at
// a time. Frames contain court state only, never a profile or a network id.
const seconds = (q) => q.t + (q.after || 0);
const mix = (a, b, u) => a + (b - a) * u;
function between(a, b, u) {
  if (
    !a ||
    !b ||
    a.id !== b.id ||
    a.down !== b.down ||
    a.kind !== b.kind ||
    ![a.x, a.z, b.x, b.z].every(Number.isFinite) ||
    distance(a, b) > 4.5
  )
    return a;
  const v = { ...a, x: mix(a.x, b.x, u), z: mix(a.z, b.z, u) };
  for (const key of ['y', 'fraction', 'vx', 'vy', 'vz']) {
    if (Number.isFinite(a[key]) && Number.isFinite(b[key])) v[key] = mix(a[key], b[key], u);
  }
  for (const key of ['face', 'stride']) {
    if (!Number.isFinite(a[key]) || !Number.isFinite(b[key])) continue;
    const turn = b[key] - a[key];
    v[key] = a[key] + Math.atan2(Math.sin(turn), Math.cos(turn)) * u;
  }
  return v;
}
function blend(a, b, u) {
  const out = {
    ...a,
    t: mix(a.t, b.t, u),
    after: mix(a.after || 0, b.after || 0, u),
    crew: {},
    ball: between(a.ball, b.ball, u),
  };
  for (const v of Object.values(a.crew)) out.crew[v.id] = between(v, b.crew[v.id], u);
  out.foes = a.foes.map((v, i) => between(v, b.foes[i], u));
  out.rims = a.rims.map((v, i) => between(v, b.rims[i], u));
  if (a.gym && b.gym) out.gym = { ...a.gym, route: a.gym.route.map((v, i) => between(v, b.gym.route[i], u)) };
  if (a.boss && b.boss && a.boss.phase === b.boss.phase) {
    out.boss = { ...a.boss };
    for (const k of ['ref', 'mascot', 'heart', 'crown', 'arm', 'mark']) {
      if (a.boss[k]) out.boss[k] = between(a.boss[k], b.boss[k], u);
    }
    if (a.boss.starters) out.boss.starters = a.boss.starters.map((v, i) => between(v, b.boss.starters?.[i], u));
  }
  return out;
}
function event(q, prev) {
  const g = q.gym,
    old = prev.gym;
  if (g) {
    if (g.last?.pick && g.last.at !== old.last?.at) return { weight: 7, down: true, n: g.last.n };
    if (g.seats !== old.seats) return { weight: g.seats & 4 ? 6 : 3, down: true };
    if (g.bellUntil > old.bellUntil) return { weight: 4, down: false };
  }
  if (q.boss?.phase === 'five' && prev.boss?.phase !== 'five') return { weight: 5 };
  if (q.done > prev.done) return { weight: 4 };
  if (q.score[0] !== prev.score[0] || q.score[1] !== prev.score[1]) return { weight: 2 };
  if (q.kind === 'hand' && q.remember && !prev.remember) return { weight: 3 };
}
export class Highlights {
  constructor() {
    this.buffer = [];
    this.best = null;
  }
  sample(q) {
    if (!q?.ticked || q.warm || q.after > 1.26) return;
    const prev = this.buffer.at(-1),
      at = seconds(q);
    if (prev && at - seconds(prev) + 1e-7 < 1 / 15 && (!q.finished || prev.finished)) return;
    const shot = JSON.parse(JSON.stringify(q));
    this.buffer.push(shot);
    if (this.buffer.length > 86) this.buffer.shift();
    // Save a little follow-through after contact so the ball can drop,
    // the janitor can climb out or the passenger can actually board.
    const moment = prev && event(shot, prev);
    if (moment && moment.weight >= (this.best?.weight || 0)) {
      this.best = { ...moment, at, frames: this.buffer.filter((v) => seconds(v) >= at - 4.14) };
    } else if (this.best && at - this.best.at <= 1.36 && this.best.frames.length < 94) {
      this.best.frames.push(shot);
    }
  }
  cut() {
    if (this.buffer.length < 4) return null;
    const selected = this.best?.frames.length >= 4 ? this.best : null;
    const frames = selected?.frames || this.buffer;
    const origin = seconds(frames[0]);
    const length = seconds(frames.at(-1)) - origin;
    if (length <= 0.1) return null;
    const cast = Object.values(frames.at(-1).crew).filter((p) => !p.left);
    return {
      length,
      down: !!selected?.down,
      n: selected?.n,
      split: cast.some((v) => v.down) && cast.some((v) => !v.down),
      frame(time) {
        const at = clamp(time, 0, length) + origin;
        const i = frames.findIndex((v) => seconds(v) > at);
        if (i < 0) return frames.at(-1);
        if (!i) return frames[0];
        const a = frames[i - 1],
          b = frames[i];
        return blend(a, b, (at - seconds(a)) / (seconds(b) - seconds(a)));
      },
    };
  }
}

function subject(q, p, n) {
  const g = q.gym,
    b = q.boss;
  if (g) {
    const hatch = g.drop || g.pending || g.offer;
    const last = g.last && q.t - g.last.at < 1.47 ? g.last : null;
    if (hatch || last || n) {
      const h = g.hatches[(hatch?.n || last?.n || n) - 1];
      return { x: h.x + (p.down ? 0.9 : 0), y: p.down ? 2.58 : 1.15, z: h.z };
    }
    if (p.down) {
      const rider = g.route.find((a) => a.guide >= 0 && !a.aboard);
      if (rider) return rider;
      if ((g.seats & 7) === 7 || g.bellUntil > q.t) return g.bus;
      return g.route.find((a) => !a.aboard) || p;
    }
  }
  if (b?.ref && b.phase !== 'patrol') return b.ref;
  if (b?.mascot && ['lift', 'five', 'cheer', 'lost', 'carry'].includes(b.phase)) return b.mascot;
  if (b?.heart?.mode === 'carry') return b.heart;
  return q.ball.y < -0.5 ? p : q.ball;
}
// Keep the lens on the playing side of the nearest wall. A tracked close-up
// only runs during an explicitly opened replay. Normal play never cuts away.
export function followPlay(arena, q, p, dt, aspect, cut) {
  const at = subject(q, p, cut.n);
  const focus = arena.focus;
  const response = arena.ready ? 1 - Math.exp(-dt * 7.8) : 1;
  const distanceToBall = Math.min(1, Math.hypot(q.ball.vx || 0, q.ball.vz || 0) * 0.036);
  const size = 6.22 + distanceToBall * 2.75;
  const range = clamp(Math.max(size, 7.26 / aspect) / (2 * Math.tan((arena.cam.fov * Math.PI) / 360)), 7.2, 20.8);
  focus.x = mix(focus.x, at.x, response);
  focus.z = mix(focus.z, at.z, response);
  focus.y = mix(focus.y, clamp(0.85 * (at.y || 0) + 0.67, 1.51, 4.88), response);
  const c = arena.cam;
  const start = !arena.ready;
  arena.ready = true;
  if (start) {
    arena.signX = at.x > 1 ? -1 : 1;
    arena.signZ = at.z > 2 ? -1 : 1;
  }
  const ex = clamp(focus.x + arena.signX * range * 0.59, -q.w + 0.7, q.w - 0.7);
  const ez = clamp(focus.z + arena.signZ * range * 0.777, -q.l + 0.85, q.l - 0.85);
  const gap = Math.hypot(ex - focus.x, ez - focus.z);
  const ey = focus.y + Math.max(2.91, Math.sqrt(Math.max(0, range * range - gap * gap)) * 0.89);
  const a = start ? 1 : 1 - Math.exp(-dt * 5.72);
  c.position.set(mix(c.position.x, ex, a), mix(c.position.y, ey, a), mix(c.position.z, ez, a));
  c.aspect = aspect;
  c.lookAt(focus);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}
