const GRAVITY = 18,
  SUBSTEP_HZ = 300;
const FLOOR_BOUNCE = 0.48,
  WALL_BOUNCE = 0.55,
  STEP_BOUNCE = 0.5,
  OBS_BOUNCE = 0.55;
const BANK_COS = 0.92,
  BANK_SIN = Math.sqrt(1 - BANK_COS * BANK_COS);
const KINETIC_MU = 0.22,
  STATIC_MU = 0.25,
  GROUND_DRAG = 0.45;
const AIR_DRAG = 0.08,
  AIR_SPIN_DAMP = 0.35;
const BOUNCE_V = 1.1,
  WALL_BOUNCE_V = 0.4,
  IMPACT_THRESH = 2.5;
const REST_SPEED = 0.16,
  REST_V = 0.2,
  REST_SPIN = 0.5;
const GROUND_EPS = 0.015,
  MAX_SLOPE = 2.5;
const flatGround = () => 0;

function prng(seed) {
  let s = (Math.imul(seed | 0, 0x9e3779b1) ^ ((seed * 1e6) | 0)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slopeAxis(heightAt, x, z, dx, dz, gC) {
  const d = dx || dz;
  const dp = (heightAt(x + dx, z + dz) - gC) / d;
  const dm = (gC - heightAt(x - dx, z - dz)) / d;
  const ap = Math.abs(dp) <= MAX_SLOPE;
  const am = Math.abs(dm) <= MAX_SLOPE;
  return ap && am ? (dp + dm) * 0.5 : ap ? dp : am ? dm : 0;
}

function stepNormal(heightAt, x0, z0, x1, z1, ds) {
  const d = Math.max(ds, 0.05);
  const mx = (x0 + x1) * 0.5,
    mz = (z0 + z1) * 0.5;
  const gx = heightAt(mx + d, mz) - heightAt(mx - d, mz);
  const gz = heightAt(mx, mz + d) - heightAt(mx, mz - d);
  const gl = Math.hypot(gx, gz);
  if (gl > 1e-4) return [-gx / gl, -gz / gl];
  return ds > 1e-6 ? [-(x1 - x0) / ds, -(z1 - z0) / ds] : [1, 0];
}

function sweptHit(x0, z0, dx, dz, r, obstacles) {
  const a = dx * dx + dz * dz;
  let bestU = 2,
    bestObs = null;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const R = r + (obs.r || 0);
    const fx = x0 - obs.x,
      fz = z0 - obs.z;
    const c = fx * fx + fz * fz - R * R;
    const hb = fx * dx + fz * dz;
    if (c <= 0) {
      if (hb < 0 || (c < -1e-4 && hb <= 0)) return { u: 0, obs };
      continue;
    }
    if (hb >= 0 || a < 1e-12) continue;
    const disc = hb * hb - a * c;
    if (disc < 0) continue;
    const u = (-hb - Math.sqrt(disc)) / a;
    if (u >= 0 && u <= 1 && u < bestU) {
      bestU = u;
      bestObs = obs;
    }
  }
  return bestObs ? { u: bestU, obs: bestObs } : null;
}

export function scatter(part, frame, seed = 0) {
  const rand = prng(seed);
  const px = part.x || 0,
    pz = part.z || 0,
    py = part.y || 0;
  const mass = Math.min(200, Math.max(0.25, part.mass || 1));
  const round =
    typeof part.round === 'boolean' ? (part.round ? 1 : 0) : Math.min(1, Math.max(0, part.round || 0));
  const r = Math.min(0.85, Math.max(0.2, (0.24 + Math.cbrt(mass) * 0.11) * (round ? 1 : 0.92)));
  const invM = Math.min(1.8, Math.max(0.35, 1 / Math.sqrt(mass)));
  const turn = frame.turn || 0;
  const dist = Math.hypot(px, pz);
  const a0 = rand() * Math.PI * 2;
  const ox = dist > 1e-4 ? px / dist : Math.cos(a0);
  const oz = dist > 1e-4 ? pz / dist : Math.sin(a0);
  const outKick = (1.6 + rand() * 3.2) * invM;
  const tanKick = ((rand() - 0.5) * 4.4 + Math.sign(turn) * (0.6 + rand() * 1.4)) * invM;
  const lift = (2.4 + rand() * 3.8 + Math.min(3, Math.abs(turn) * dist * 0.35)) * invM;
  return {
    x: (frame.x || 0) + px,
    z: (frame.z || 0) + pz,
    h: (frame.h || 0) + py,
    vx: (frame.vx || 0) + turn * pz + ox * outKick + oz * tanKick,
    vz: (frame.vz || 0) - turn * px + oz * outKick - ox * tanKick,
    v: (frame.v || 0) + lift,
    spin: turn * (1.2 + round * 0.8) + (rand() - 0.5) * (7 + round * 6) * invM,
    angle: (rand() - 0.5) * Math.PI * 2,
    r,
    age: 0,
    rest: false,
  };
}

export function tumble(state, dt, heightAt, bounds, obstacles) {
  if (!Number.isFinite(dt) || dt <= 0) return null;
  state.age += dt;
  if (state.rest) return null;
  const groundAt = heightAt || flatGround;
  const r = state.r,
    climb = Math.min(0.16, r * 0.45);
  const steps = Math.max(1, Math.ceil(dt * SUBSTEP_HZ - 1e-9));
  const step = dt / steps;
  let g0 = groundAt(state.x, state.z);
  let impact = null;
  const record = (force, other) => {
    if (!impact && force >= IMPACT_THRESH) {
      impact = { x: state.x, z: state.z, h: state.h, force, other };
    }
  };

  for (let i = 0; i < steps; i++) {
    const prevX = state.x,
      prevZ = state.z;
    for (let rem = step, hits = 0; rem > 1e-9;) {
      const dx = state.vx * rem,
        dz = state.vz * rem;
      const hit =
        obstacles && obstacles.length && hits < 2 ? sweptHit(state.x, state.z, dx, dz, r, obstacles) : null;
      const u = hit ? hit.u : 1,
        t = rem * u;
      state.x += dx * u;
      state.z += dz * u;
      state.h += state.v * t - 0.5 * GRAVITY * t * t;
      state.v -= GRAVITY * t;
      state.angle += state.spin * t;
      if (!hit) break;
      const obs = hit.obs,
        R = r + (obs.r || 0);
      let nx = state.x - obs.x,
        nz = state.z - obs.z,
        len = Math.hypot(nx, nz);
      if (len > 1e-6) {
        nx /= len;
        nz /= len;
      } else {
        const dl = Math.hypot(dx, dz);
        nx = dl > 1e-6 ? -dx / dl : 1;
        nz = dl > 1e-6 ? -dz / dl : 0;
      }
      state.x = obs.x + nx * (R + 1e-4);
      state.z = obs.z + nz * (R + 1e-4);
      const vn = state.vx * nx + state.vz * nz;
      if (vn < 0) {
        record(-vn, obs.id);
        const j = -(1 + OBS_BOUNCE) * vn;
        state.vx += j * nx;
        state.vz += j * nz;
        state.spin += ((-nz * state.vx + nx * state.vz) / r - state.spin) * 0.35;
      }
      rem -= t;
      hits++;
    }

    if (bounds) {
      let wnx = 0,
        wnz = 0;
      const lx = bounds.x > 0 ? Math.max(0, bounds.x - r) : Infinity;
      const lz = bounds.z > 0 ? Math.max(0, bounds.z - r) : Infinity;
      if (state.x > lx) {
        state.x = lx;
        wnx = -1;
      } else if (state.x < -lx) {
        state.x = -lx;
        wnx = 1;
      }
      if (state.z > lz) {
        state.z = lz;
        wnz = -1;
      } else if (state.z < -lz) {
        state.z = -lz;
        wnz = 1;
      }
      if (wnx || wnz) {
        const hl = Math.hypot(wnx, wnz),
          ux = wnx / hl,
          uz = wnz / hl;
        const nx = ux * BANK_COS,
          ny = BANK_SIN,
          nz = uz * BANK_COS;
        const hn = state.vx * ux + state.vz * uz;
        const vn = state.vx * nx + state.v * ny + state.vz * nz;
        if (hn < -WALL_BOUNCE_V && vn < 0) {
          record(-vn, -1);
          const j = -(1 + WALL_BOUNCE) * vn;
          state.vx += j * nx;
          state.v += j * ny;
          state.vz += j * nz;
          state.spin *= 0.8;
        } else if (hn < 0) {
          state.vx -= hn * ux;
          state.vz -= hn * uz;
        }
      }
    }

    let g1 = groundAt(state.x, state.z);
    const ds = Math.hypot(state.x - prevX, state.z - prevZ);
    if (g1 - g0 > Math.max(climb, 2.2 * ds) && state.h - r < g1 - climb) {
      const [snx, snz] = stepNormal(groundAt, prevX, prevZ, state.x, state.z, ds);
      state.x = prevX;
      state.z = prevZ;
      g1 = g0;
      const vn = state.vx * snx + state.vz * snz;
      if (vn < -WALL_BOUNCE_V) {
        record(-vn, -1);
        const j = -(1 + STEP_BOUNCE) * vn;
        state.vx += j * snx;
        state.vz += j * snz;
        if (-vn > 1.5) state.v = Math.max(state.v, Math.min(2.2, -vn * 0.22));
        state.spin *= 0.75;
      } else if (vn < 0) {
        state.vx -= vn * snx;
        state.vz -= vn * snz;
      }
    }

    if (state.h <= g1 + r + GROUND_EPS) {
      const eps = Math.min(0.2, Math.max(0.06, r * 0.4));
      const gx = slopeAxis(groundAt, state.x, state.z, eps, 0, g1);
      const gz = slopeAxis(groundAt, state.x, state.z, 0, eps, g1);
      const invN = 1 / Math.hypot(gx, 1, gz);
      const nx = -gx * invN,
        ny = invN,
        nz = -gz * invN;
      if (state.h < g1 + r) state.h = g1 + r;
      const vn = state.vx * nx + state.v * ny + state.vz * nz;
      if (vn < -BOUNCE_V) {
        record(-vn, -1);
        const j = -(1 + FLOOR_BOUNCE) * vn;
        state.vx += j * nx;
        state.v += j * ny;
        state.vz += j * nz;
        const vn2 = state.vx * nx + state.v * ny + state.vz * nz;
        const tx = state.vx - vn2 * nx,
          ty = state.v - vn2 * ny,
          tz = state.vz - vn2 * nz;
        state.vx = vn2 * nx + tx * 0.88;
        state.v = vn2 * ny + ty * 0.88;
        state.vz = vn2 * nz + tz * 0.88;
        state.spin = state.spin * 0.65 + (state.spin < 0 ? -1 : 1) * (Math.hypot(tx, tz) / r) * 0.35;
      } else if (vn < 0) {
        state.h = g1 + r;
        state.vx -= vn * nx;
        state.v -= vn * ny;
        state.vz -= vn * nz;
        const spd = Math.hypot(state.vx, state.v, state.vz);
        const decel = KINETIC_MU * GRAVITY * ny * step;
        if (spd > decel && spd > 1e-6) {
          const sc = ((spd - decel) / spd) * Math.exp(-GROUND_DRAG * step);
          state.vx *= sc;
          state.v *= sc;
          state.vz *= sc;
        } else {
          state.vx = 0;
          state.v = 0;
          state.vz = 0;
        }
        const hSpd = Math.hypot(state.vx, state.vz);
        const rollSpin = (state.spin < 0 ? -1 : 1) * (hSpd / r);
        state.spin += (rollSpin - state.spin) * (1 - Math.exp(-8 * step));
        if (hSpd < REST_SPEED) state.spin *= Math.exp(-6 * step);
        if (
          Math.hypot(gx, gz) <= STATIC_MU &&
          hSpd < REST_SPEED &&
          Math.abs(state.v) < REST_V &&
          Math.abs(state.spin) < REST_SPIN
        ) {
          state.vx = 0;
          state.vz = 0;
          state.v = 0;
          state.spin = 0;
          state.h = g1 + r;
          state.rest = true;
          break;
        }
      }
    } else {
      const ad = Math.exp(-AIR_DRAG * step);
      state.vx *= ad;
      state.vz *= ad;
      state.spin *= Math.exp(-AIR_SPIN_DAMP * step);
    }
    g0 = g1;
  }
  return impact;
}
