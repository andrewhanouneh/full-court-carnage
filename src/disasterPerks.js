import { dist, impulse, nearest, clamp } from './disasterSpace.js';

// Personal gravity carries a runner up the perimeter. The roof catches them
// at the lip, then a second jump drops them safely back toward the street.
export function climb(q, b, t, dt, jump) {
  if (!b.power.includes(4) || b.ride || b.seat != null || b.ghost || q.map === 3 || b.under > t) {
    if (q.map !== 9) b.wall = 0;
    return;
  }
  if (jump && b.wall) {
    b.wall = 0;
    b.release = t + 0.8;
    b.v = -7;
    b.hover = t;
    return;
  }
  if (b.release > t || q.map === 9) return;
  const x = b.x / (q.size.x - 1),
    z = b.z / (q.size.z - 1);
  const curved = [1, 6, 11].includes(q.map);
  const wall = (curved ? Math.hypot(x, z) : Math.max(Math.abs(x), Math.abs(z))) >= 0.997;
  if (b.wall === 4 || (wall && b.h >= 5.86)) {
    b.wall = 4;
    b.v = 0;
    b.h = 6.1;
  } else if (wall) {
    b.wall = Math.abs(x) > Math.abs(z) ? (x > 0 ? 2 : -2) : z > 0 ? 3 : -3;
    b.h = Math.min(6, b.h + dt * 8);
    b.v = 0;
  } else b.wall = 0;
}

// A bounce needs real speed and contact height. The short refractory window
// prevents overlapping the same hitbox from granting speed every frame.
export function ricochet(o, b) {
  const { q, t } = o;
  if (b.ramAt > t || !b.power.includes(10)) return;
  const speed = Math.hypot(b.vx, b.vz);
  if (speed < 6) return;
  const hit = nearest(
    b,
    o.targets(b).filter((p) => Math.abs((p.h || 0) - b.h) < 2.4),
    b.ride ? 2.72 : 1.7,
  );
  const prop =
    !hit &&
    nearest(
      b,
      q.props.filter((p) => p.life && !p.locked && !p.platform && Math.abs(p.h - b.h) < 1.75),
      b.ride ? 2.33 : 1.52,
    );
  const target = hit || prop;
  if (!target) return;
  if (hit) o.hit(hit, b, Math.round(5 + speed * 0.59));
  else o.smash(prop, b);
  if (target !== q.boss) {
    const f = Math.min(27, speed * 0.9 + 6);
    if (dist(b, target) < 0.03) {
      target.vx = b.vx;
      target.vz = b.vz;
    } else impulse(target, b, f);
    target.v = 6;
  }
  b.momentum = clamp(b.momentum + 3.5, 0, 26);
  b.ramAt = t + 0.44;
  o.burst(target, 1);
}
