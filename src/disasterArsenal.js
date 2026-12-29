import { ignite } from './disasterOvertime.js';
import {
  dist,
  front,
  impulse,
  body,
  nearest,
  team,
  living,
  mark,
  carve,
  block,
  heading,
  clamp,
  bounded,
  ground,
  toward,
} from './disasterSpace.js';
import { branchPlan, branch, cleanDesign } from './rigLinks.js';
import { wear, world } from './scrap.js';

function trace(o, b, a, kind, n) {
  const { q, t } = o;
  if (q.stunts.length >= 18) q.stunts.shift();
  const effect = {
    id: ++q.serial,
    kind,
    x: b.x,
    z: b.z,
    u: a.x,
    w: a.z,
    h: b.h || 0,
    aim: a.h || 0,
    at: t,
    until: t + n,
    by: b.id,
  };
  q.stunts.push(effect);
  return effect;
}
export function flight(o, b, target, k) {
  const { q, t } = o;
  if (k === 0) {
    const h = trace(o, b, target, 0, 0.96);
    h.furnishing = (b.shots + b.id) % 6;
    o.drop(target, 4, 0, b.id);
    const flag = q.hazards.at(-1);
    flag.delivery = h.furnishing;
    h.u = flag.x;
    h.w = flag.z;
  } else {
    const f = trace(o, b, target, k, [2, 3, 4, 11, 16].includes(k) ? 0.35 : k === 7 ? 0.48 : 1.22);
    f.load = b.vacuum || 0;
  }
}
export function returned(o, a) {
  const { q, t } = o,
    b = q.crew[a.owner];
  if (!b) return;
  const house = block(o, a, 0, 3, { delivery: true, owner: b.id, expires: t + 22 });
  for (let i = 0; i < 3; i++) {
    const d = i * 2.095 + b.face,
      u = front(a, d, 1.55);
    const p = block(o, bounded(q, u.x, u.z), 36 + ((a.delivery + i) % 6), 1, {
      mini: true,
      expires: t + 11,
      fromHouse: true,
    });
    if (p) {
      p.v = 8 + 2 * i;
      p.vx = 9 * Math.sin(d);
      p.vz = 9 * Math.cos(d);
      p.h = 1;
    }
  }
  if (house) house.v = 3;
  ignite(o, b, a, 3.2);
}
// Losing an unsupported mount drops its entire subtree with the correct pose.
// Flight and steering respond to the live mass distribution on the next frame.
export function shed(o, b, i) {
  const { q, t } = o,
    r = b.rig;
  if (!r?.kit[i] || !r.pose) return;
  const plan = branchPlan(r, i);
  const p = world(b, i),
    s = Math.sign(r.pose[i][0]) || 1;
  if (q.wrecks.length >= 8) q.wrecks.shift();
  q.wrecks.push({
    ...body(b.x, b.z),
    h: p.h || 1,
    plan,
    id: ++q.serial,
    by: b.id,
    until: t + 4.2,
    v: 9,
    vx: b.vx + s * 8 * Math.cos(r.heading),
    vz: b.vz - s * 8 * Math.sin(r.heading),
    angle: r.heading,
    at: t,
  });
  if ([7, 8, 14, 16, 22, 34].includes(r.kit[i])) {
    r.spiral = t + 3.7;
    r.skew = s;
  }
  wear(o, b, i, 110);
}
export function split(o, z, b) {
  const r = z.rig;
  if (!r?.pose) return;
  const live = r.pose.map((p, j) => j).filter((i) => r.kit[i]);
  if (!live.length) return;
  const side = Math.sin(heading(z, b) - r.heading) >= 0 ? 1 : -1;
  live.sort((i, j) => side * (r.pose[j][0] - r.pose[i][0]));
  const count = Math.ceil(live.length / 2);
  // Do not charge damage for descendants that already fell off with a parent.
  for (let i = 0; i < count; i++) if (r.kit[live[i]]) shed(o, z, live[i]);
  z.v = 8;
  impulse(z, b, 13);
}
function rootOf(q, p) {
  for (let i = 0; i < q.props.length && p.glue; i++) {
    const parent = q.props.find((a) => a.id === p.glue && a.life);
    if (!parent) break;
    p = parent;
  }
  return p;
}
export function bond(o, p, anchor) {
  if (!p || !anchor || p.locked || anchor.locked) return false;
  const a = rootOf(o.q, anchor),
    b = rootOf(o.q, p);
  if (a === b || b.tier || a.base === b.id) return false;
  const f = heading(a, b);
  b.glue = a.id;
  b.base = 0;
  b.gx = Math.sin(f) * 2.19;
  b.gz = Math.cos(f) * 2.19;
  b.gh = 1.06 * (b.id % 2);
  b.life = Math.max(2, b.life);
  a.life = Math.max(2, a.life);
  a.glowing = true;
  o.ray(a, b, 1);
  return true;
}
export function staple(o, b, z, props) {
  const { t, q } = o;
  const anchor =
    nearest(z, props, 8) ||
    nearest(
      z,
      q.mobs.filter((a) => a !== z && a.hp > 0 && !a.pair),
      5,
    );
  const at = anchor || z;
  z.stall = t + 1.83;
  z.pin = { x: at.x, z: at.z, h: anchor?.kind != null ? Math.min(3.7, 1.24 + (anchor.h || 0)) : 4.4 };
  if (anchor) {
    if (anchor.hp) {
      anchor.pair = z.id;
      anchor.stall = t + 1.83;
      anchor.pin = { x: at.x + 1.5, z: at.z, h: z.pin.h };
    }
    o.ray(z, anchor, 1);
  }
  z.v = 0;
}
export function glueStep(o, dt) {
  const { q, t } = o;
  q.stunts = q.stunts.filter((a) => a.until > t);
  q.wrecks = q.wrecks.filter((a) => a.until > t);
  for (const f of q.wrecks) {
    o.physics(f, dt);
    if (f.h < 1 && !f.hit) {
      const b = q.crew[f.by];
      if (!b) continue;
      const z = nearest(f, o.targets(b), 3);
      if (z) {
        o.hit(z, b, 25);
        o.burst(f, 1);
        f.hit = true;
      }
    }
  }
  const sticky = q.props.filter((p) => p.life && p.glowing);
  const targets = [...living(q), ...q.mobs, ...q.props.filter((a) => a.life && !a.locked)];
  for (const a of targets) {
    if (a.debt > 0) {
      const d = Math.exp(-dt * a.debt * 4);
      a.vx *= d;
      a.vz *= d;
    }
    if (a.pin && a.stall > t && Number.isFinite(a.pin.h)) {
      Object.assign(a, a.pin);
      a.v = a.vx = a.vz = 0;
    } else if (a.pin && a.stall <= t) {
      a.pin = null;
      a.pair = null;
    }
    if (a.life && a.glue) {
      const p = q.props.find((v) => v.id === a.glue && v.life);
      if (p) {
        a.x = p.x + a.gx;
        a.z = p.z + a.gz;
        a.h = p.h + a.gh;
        a.vx = p.vx;
        a.vz = p.vz;
      } else {
        a.glue = 0;
        a.v = 5;
      }
    }
  }
  if (sticky.length) {
    const free = targets.filter((a) => a.life && !a.glue && !a.tier && !a.locked);
    for (const p of sticky)
      if (!p.glue && !(p.readyAt > t)) {
        const next = nearest(p, free, 2.7);
        if (next && bond(o, next, p)) {
          p.readyAt = t + 0.36;
          p.v = 6;
        }
      }
  }
  for (const b of team(q)) {
    if (b.ghost) {
      const c = nearest(b, q.corpses, 2.4);
      if (c && !c.soul) {
        c.soul = true;
        b.soul++;
        o.burst(c, 1);
      }
      if (b.grip && b.disguise > t) {
        const p = q.props.find((a) => a.id === b.grip && a.life);
        if (p) {
          p.x = b.x;
          p.z = b.z;
          p.h = 0.3;
          p.vx = p.vz = p.v = 0;
        }
      }
      continue;
    }
    const r = b.rig;
    if (b.ride && r?.spiral > t && b.h > 0) {
      const d = dt * r.skew * 1.86,
        co = Math.cos(d),
        si = Math.sin(d);
      [b.vx, b.vz] = [co * b.vx + si * b.vz, co * b.vz - si * b.vx];
      b.v -= dt * 6;
    }
  }
}
