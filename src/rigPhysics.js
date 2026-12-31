import { balance } from './suspension.js';
import { nudge } from './bumper.js';
import { scatter, tumble } from './scrapDebris.js';
import { parts, world, wear, impact } from './scrap.js';
import { clamp, ground, bounded, team, dist } from './disasterSpace.js';
import { articulate } from './rigLinks.js';

// Physics history belongs to the host and never goes into the replay or wire.
// Only the visible pose, loose parts and effects cross the room connection.
const history = new WeakMap();
const dynamics = new WeakMap();
const pads = new Set([4, 9, 28, 32, 35]);
const bulky = new Set([25, 29, 30, 31, 33, 36, 37]);
const mass = (k) => parts[k]?.[1] || 1;
function mounts(r, rows, out = []) {
  out.length = r.kit.length;
  for (let i = 0; i < out.length; i++) {
    const k = r.kit[i],
      m = (out[i] ??= {});
    const p = r.pose?.[i];
    m.x = (rows?.[i]?.x ?? p?.[0] ?? 0) / 100;
    m.y = (rows?.[i]?.h ?? p?.[2] ?? 95) / 100;
    m.z = (rows?.[i]?.z ?? p?.[1] ?? 0) / 100;
    m.mass = mass(k);
    m.hp = k ? (r.health?.[i] ?? 100) : 0;
    m.parent = r.links?.[i]?.[0] ?? -1;
    m.ground = pads.has(k) && m.y <= 1.15;
  }
  return out;
}
export function inspectBalance(d) {
  const r = { ...d, mask: -1 };
  return balance(mounts(r, articulate(r, 0.53)), { side: 0.8, forward: 0.42, landing: 0.67 }, null, 0.05);
}
export function shiftLoad(o, b, dt, rows) {
  const r = b.rig;
  if (!r.pose || !dt) return 1;
  let body = history.get(r);
  if (!body) {
    body = { vx: b.vx, vz: b.vz, fall: 0, heading: r.heading, turn: 0, mounts: [], nextHit: 0 };
    history.set(r, body);
  }
  const x = (b.vx - body.vx) / (dt * 66),
    z = (b.vz - body.vz) / (dt * 66);
  const c = Math.cos(r.heading),
    s = Math.sin(r.heading);
  const drive = {
    side: clamp(x * c - z * s, -1, 1),
    forward: clamp(-x * s - z * c, -1, 1),
    landing: !b.h ? clamp((body.fall - 5) / 13, 0, 1) : 0,
  };
  body.vx = b.vx;
  body.vz = b.vz;
  body.fall = -b.v;
  body.turn = clamp(
    Math.atan2(Math.sin(r.heading - body.heading), Math.cos(r.heading - body.heading)) / dt,
    -3.4,
    3.4,
  );
  body.heading = r.heading;
  const result = (body.balance = balance(mounts(r, rows, body.mounts), drive, body.balance, dt));
  const { roll, pitch, compression, stress, weak, grip } = result;
  r.tilt = [roll, pitch, compression];
  r.load = stress > 0.54 ? Math.round(stress * 100) : 0;
  r.weak = weak;
  if (r.yawKick) r.yawKick *= Math.exp(-dt * 4);
  if (drive.landing > 0.54 && stress > 0.67 && weak >= 0 && o.t >= body.nextHit) {
    body.nextHit = o.t + 0.65;
    const shock = r.kit.includes(4) || r.kit.includes(18) ? 0.4 : 1;
    wear(o, b, weak, Math.ceil((5 + 19 * drive.landing) * stress * shock));
  }
  return grip;
}
export function offcut(o, b, i, k) {
  const { q, t } = o;
  if (!q.edition || !b.rig.pose || !q.size || !q.props) return null;
  const p = world(b, i);
  const center = ground(q, b.x, b.z, t);
  const state = scatter(
    { x: p.x - b.x, z: p.z - b.z, y: p.h - b.h, mass: mass(k), round: pads.has(k) },
    { ...b, h: center + b.h, turn: history.get(b.rig)?.turn || 0 },
    (q.serial + 1) * 983 + q.seed + i,
  );
  const item = {
    source: b.id,
    socket: i,
    x: state.x,
    z: state.z,
    h: Math.max(0.1, state.h - center),
    id: ++q.serial,
    k,
    at: t + 8,
    loose: true,
    angle: state.angle,
  };
  dynamics.set(item, state);
  return item;
}
function pieces(o, dt) {
  const { q, t } = o;
  const height = (x, z) => ground(q, x, z, t);
  let props;
  for (const a of q.scrap) {
    const state = dynamics.get(a);
    if (!state) continue;
    props ??= q.props
      .filter(
        (p) =>
          p.life > 0 &&
          !p.base &&
          p.site == null &&
          !p.locked &&
          !p.sealed &&
          p.h < 3 &&
          (!o.collapse || o.collapse.canFall(p)),
      )
      .slice(0, 20)
      .map((p) => ({ x: p.x, z: p.z, id: p.id, r: 0.87 }));
    const { vx, vz } = state;
    const hit = tumble(state, dt, height, q.size, props);
    const pt = bounded(q, state.x, state.z);
    a.x = state.x = pt.x;
    a.z = state.z = pt.z;
    a.h = Math.max(0.03, state.h - height(a.x, a.z));
    a.angle = state.angle;
    if (hit?.force > 5 && !a.bounced) {
      a.bounced = true;
      const prop = hit.other < 0 ? null : q.props.find((p) => p.id === hit.other);
      if (prop?.life > 0 && hit.force > 8) {
        const loss = Math.min(14, Math.ceil(hit.force * 0.75));
        if (prop.life > loss) prop.life -= loss;
        else {
          prop.life = 1;
          o.smash(prop, null);
          o.collapse?.kick(o, prop, q.crew?.[a.source], vx, vz, Math.min(1, hit.force / 12));
        }
      } else if (hit.force > 11) o.burst(a, 2);
    }
    if (state.age > 5 || state.rest) {
      dynamics.delete(a);
      a.at = t + 0.15;
      a.h = 0;
      delete a.angle;
      delete a.loose;
    }
  }
}
function contactBody(q, b, t) {
  const r = b.rig;
  const h = b.h + ground(q, b.x, b.z, t);
  const data = { x: b.x, z: b.z, h, vx: b.vx, vz: b.vz, v: b.v, mass: 17, parts: [], b };
  for (let i = 0; i < r.kit.length; i++) {
    const k = r.kit[i];
    if (!k) continue;
    data.mass += mass(k);
    if (!r.pose) continue;
    const p = world(b, i);
    data.parts.push({
      x: p.x,
      z: p.z,
      y: h + p.h - b.h,
      r: bulky.has(k) ? 0.83 : pads.has(k) ? 0.49 : 0.44,
      i,
    });
  }
  return data;
}
function shove(o, c, x, z, vx, vz, spin, i, other, force) {
  const b = c.b,
    r = b.rig;
  const pt = bounded(o.q, b.x + x, b.z + z);
  b.x = pt.x;
  b.z = pt.z;
  b.vx = c.vx += vx;
  b.vz = c.vz += vz;
  if (!force) return;
  r.yawKick = clamp((r.yawKick || 0) + spin * 0.34, -0.84, 0.84);
  if (b.bump > o.t || force < 6) return;
  b.bump = o.t + 0.38;
  if (o.rival(b, other.b)) {
    const amount = Math.round(Math.min(37, force * (other.mass / c.mass) ** 0.4));
    if (i >= 0) wear(o, b, i, amount);
    else if (r.pose) impact(o, b, other.b, amount);
  }
}
export function garagePhysics(o, dt) {
  const { q, t } = o;
  if (q.scrap.length) pieces(o, dt);
  const drivers = team(q).filter((b) => b.ride && b.rig && !b.ghost && b.seat == null && !b.edit);
  if (drivers.length < 2 || (q.type === 'party' && q.index === 8)) return;
  const cars = [];
  for (let i = 0; i < drivers.length; i++)
    for (let j = i + 1; j < drivers.length; j++) {
      const a = drivers[i],
        b = drivers[j];
      if (dist(a, b) > 15) continue;
      // Resolve each pair once, after both pilots have moved.
      const left = (cars[i] ??= contactBody(q, a, t)),
        right = (cars[j] ??= contactBody(q, b, t));
      const hit = nudge(left, right, dt);
      if (!hit) continue;
      const { ax, az, bx, bz, avx, avz, bvx, bvz, spinA, spinB, ia, ib, force } = hit;
      if (force > 8 && !(a.bump > t && b.bump > t))
        o.burst({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, h: (a.h + b.h) / 2 + 0.75 }, 3);
      shove(o, left, ax, az, avx, avz, spinA, ia, right, force);
      shove(o, right, bx, bz, bvx, bvz, spinB, ib, left, force);
    }
}
