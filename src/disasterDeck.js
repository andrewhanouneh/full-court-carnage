import { shortName,playerLabel } from './botKit.js'
import { world } from './scrap.js';
import { ground, bounded, team } from './disasterSpace.js';

const surfaces = {
  29: [0.98, 0.92, 1.16], // Mobile home
  30: [0.85, 1.73, 1.16], // School bus
  33: [2.22, 2.95, 0.27], // Flight deck
};

const MAX_DT = 0.05;
const MAX_STEP_SQ = 16;
const MAX_INHERIT = 18;
const JUMP_V = 8.5;
const EPS = 1e-3;
const TIE = 1e-9;

function wrapPi(a) {
  a = (a + Math.PI) % (Math.PI * 2);
  return a < 0 ? a + Math.PI : a - Math.PI;
}

// Move with the previous support in its frame, then apply input in world
// space. On departure, inherit tangential as well as translational speed.
export function walkDeck(b, drivers, dt, jump) {
  const step = dt > 0 ? (dt > MAX_DT ? MAX_DT : dt) : 0;
  const invDt = step > 1e-6 ? 1 / step : 0;
  const n = drivers ? drivers.length : 0;
  const deck = b.deck;

  if (deck && b.v > 3 && !jump) {
    b.deck = null;
    return false;
  }
  if (deck && typeof deck.id === 'number') {
    let d = null;
    for (let i = 0; i < n; i++) {
      const cnd = drivers[i];
      if (cnd && cnd.id === deck.id && (cnd.owner ?? cnd.id) !== b.id) {
        d = cnd;
        break;
      }
    }
    if (!d) {
      b.deck = null;
      return false;
    }

    const roof = d.h + d.height;
    const moveX = d.x - deck.x,
      moveZ = d.z - deck.z,
      moveH = roof - deck.roof;
    if (
      moveX * moveX + moveZ * moveZ + moveH * moveH > MAX_STEP_SQ ||
      Math.hypot(b.x - deck.bx, b.z - deck.bz) > 4
    ) {
      b.deck = null;
      return false;
    }

    const dYaw = wrapPi(d.heading - deck.yaw);
    const walkX = b.x - deck.bx,
      walkZ = b.z - deck.bz;
    const still = moveX === 0 && moveZ === 0 && dYaw === 0;
    const noWalk = walkX === 0 && walkZ === 0;
    const c = still && noWalk ? 1 : Math.cos(d.heading);
    const s = still && noWalk ? 0 : Math.sin(d.heading);
    const rx = still ? b.x - d.x : c * deck.lx + s * deck.lz;
    const rz = still ? b.z - d.z : c * deck.lz - s * deck.lx;
    const nx = still ? b.x : d.x + rx + walkX;
    const nz = still ? b.z : d.z + rz + walkZ;
    const lx = noWalk ? deck.lx : c * (nx - d.x) - s * (nz - d.z);
    const lz = noWalk ? deck.lz : s * (nx - d.x) + c * (nz - d.z);
    const onDeck = Math.abs(lx) <= d.halfWidth && Math.abs(lz) <= d.halfLength;

    if (jump || !onDeck) {
      const hasMove = moveX !== 0 || moveZ !== 0;
      const omega = invDt ? dYaw * invDt : 0;
      const pvx = (hasMove && invDt ? moveX * invDt : d.vx || 0) + omega * rz;
      const pvz = (hasMove && invDt ? moveZ * invDt : d.vz || 0) - omega * rx;
      const spd = Math.hypot(pvx, pvz);
      if (Number.isFinite(spd) && spd > 0) {
        const k = spd > MAX_INHERIT ? MAX_INHERIT / spd : 1;
        b.vx += pvx * k;
        b.vz += pvz * k;
      }
      b.x = nx;
      b.z = nz;
      if (jump) {
        b.h = roof;
        b.v = JUMP_V + (invDt ? Math.max(0, Math.min(moveH * invDt, 6)) : 0);
      } else if (moveH > 0) {
        b.h += moveH;
      }
      b.deck = null;
      return false;
    }

    b.x = nx;
    b.z = nz;
    b.h = roof;
    b.v = 0;
    deck.x = d.x;
    deck.z = d.z;
    deck.yaw = d.heading;
    deck.roof = roof;
    deck.lx = lx;
    deck.lz = lz;
    deck.bx = nx;
    deck.bz = nz;
    return true;
  }

  if (b.v >= 0 || n === 0) return false;
  const prevH = b.h - b.v * step;
  let best = null,
    bestRoof = -Infinity,
    bestLx = 0,
    bestLz = 0;

  for (let i = 0; i < n; i++) {
    const d = drivers[i];
    if (!d || (d.owner ?? d.id) === b.id || !(d.halfWidth > 0 && d.halfLength > 0)) continue;
    const roof = d.h + d.height;
    if (prevH < roof - EPS || b.h > roof + EPS) continue;
    const dx = b.x - d.x,
      dz = b.z - d.z;
    const c = Math.cos(d.heading),
      s = Math.sin(d.heading);
    const lx = c * dx - s * dz,
      lz = s * dx + c * dz;
    if (Math.abs(lx) > d.halfWidth || Math.abs(lz) > d.halfLength) continue;
    if (!best || roof > bestRoof + TIE || (Math.abs(roof - bestRoof) <= TIE && d.id < best.id)) {
      best = d;
      bestRoof = roof;
      bestLx = lx;
      bestLz = lz;
    }
  }

  if (!best) return false;
  b.h = bestRoof;
  b.v = 0;
  b.deck = {
    id: best.id,
    owner: best.owner ?? best.id,
    x: best.x,
    z: best.z,
    yaw: best.heading,
    roof: bestRoof,
    lx: bestLx,
    lz: bestLz,
    bx: b.x,
    bz: b.z,
  };
  return true;
}

// All pilots have already stepped, so a rider sees the current driver pose
// regardless of client order. Match the chassis and working module dimensions.
export function decks(o, dt) {
  const { q, t } = o,
    crew = team(q);
  let planes;
  for (const b of crew) {
    if (
      b.ghost ||
      b.ride ||
      b.seat != null ||
      b.edit ||
      b.wall ||
      !b.power.includes(4) ||
      b.under > t ||
      b.rail > t
    ) {
      if (b.deck) b.deck = null;
      continue;
    }
    if (!b.deck && (b.h < 0.02 || b.v >= 0)) continue;
    if (!planes) {
      planes = [];
      for (const u of crew) {
        if (u.ghost || !u.ride || !u.rig || u.under > t) continue;
        const r = u.rig;
        const frame = {
          owner: u.id,
          id: 64 * u.id,
          x: u.x,
          z: u.z,
          h: u.h + ground(q, u.x, u.z, t),
          heading: r.heading,
          vx: u.vx,
          vz: u.vz,
          halfWidth: (r.frame?.[0] || 120) / 100,
          halfLength: (r.frame?.[1] || 145) / 100,
          height: 0.82,
        };
        planes.push(frame);
        for (let i = 0; i < r.kit.length; i++) {
          const p = surfaces[r.kit[i]];
          if (!p) continue;
          const at = world(u, i);
          planes.push({
            ...frame,
            id: frame.id + i + 1,
            x: at.x,
            z: at.z,
            h: at.h + frame.h - u.h,
            heading: at.angle,
            halfWidth: p[0],
            halfLength: p[1],
            height: p[2],
          });
        }
      }
    }
    if (!b.deck && !planes.length) continue;
    const floor = ground(q, b.x, b.z, t);
    b.h += floor;
    const old = b.deck;
    const landed = walkDeck(b, planes, dt, !!old && b.deckJump);
    b.deckJump = false;
    b.h = Math.max(0, b.h - ground(q, b.x, b.z, t));
    if (landed || old) {
      const next = bounded(q, b.x, b.z);
      if (Math.hypot(next.x - b.x, next.z - b.z) > 0.01 || !b.h) b.deck = null;
      Object.assign(b, next);
      if (!old && b.deck)
        o.note(shortName(b) + ' stuck the landing on ' + playerLabel(q,b.deck.owner) + ' • Jump to launch');
    }
  }
}
