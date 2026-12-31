import { CourtRoutes } from './courtRoutes.js';
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const hypot = Math.hypot;

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TIERS = [
  {
    delay: 0.27,
    dJit: 0.07,
    cruise: 5.9,
    cJit: 0.5,
    kErr: 0.65,
    decel: 3.1,
    tau: 0.13,
    dz: 0.1,
    wPad: 0.65,
    tPad: 1.9,
    stuckT: 0.78,
    drift: 0.14,
  },
  {
    delay: 0.16,
    dJit: 0.04,
    cruise: 6.7,
    cJit: 0.35,
    kErr: 1.15,
    decel: 4.5,
    tau: 0.08,
    dz: 0.06,
    wPad: 0.5,
    tPad: 1.6,
    stuckT: 0.65,
    drift: 0.06,
  },
  {
    delay: 0.08,
    dJit: 0.02,
    cruise: 7.0,
    cJit: 0.2,
    kErr: 1.75,
    decel: 6.0,
    tau: 0.045,
    dz: 0.035,
    wPad: 0.4,
    tPad: 1.35,
    stuckT: 0.55,
    drift: 0.015,
  },
];

export class PilotMotor {
  static isBot = true;
  static label = 'BOT';

  constructor(seed, skill = 1) {
    this.isBot = true;
    this.label = 'BOT';
    this.seed = seed >>> 0;
    this.skill = clamp(Math.trunc(Number.isFinite(skill) ? skill : 1), 0, 2);
    const rng = makeRng(this.seed),
      p = TIERS[this.skill],
      bold = rng(),
      tempo = rng();
    this._hand = rng() < 0.5 ? -1 : 1;
    this._delay = p.delay + tempo * p.dJit;
    this._cruise = p.cruise + bold * p.cJit;
    this._kErr = p.kErr * (0.9 + bold * 0.2);
    this._decel = p.decel * (0.9 + bold * 0.2);
    this._tau = p.tau * (0.85 + tempo * 0.3);
    this._dz = p.dz;
    this._wPad = p.wPad + (1 - bold) * 0.25;
    this._tPad = p.tPad + (1 - bold) * 0.55;
    this._stuckTrig = p.stuckT;
    this._drift = p.drift;
    this._phase = rng() * Math.PI * 2;
    this._omega = 0.65 + rng() * 0.65;
    this._reset(null);
  }

  _reset(id) {
    this._botId = id;
    this._lastT = null;
    this._q = [];
    this._side = this._hand;
    this._sideLock = 0;
    this._holding = this._threatUrgent = false;
    this._outX = this._outZ = this._anchorX = this._anchorZ = this._anchorT = 0;
    this._stuckAccum =
      this._recoverT =
      this._recoverMinT =
      this._recoverX =
      this._recoverZ =
      this._escapeCount =
        0;
  }

  _perceive(t, target) {
    const reach = Number.isFinite(target.reach) ? Math.max(0, target.reach) : 2;
    const s = { t, x: target.x, z: target.z, reach, brake: Boolean(target.brake) };
    const q = this._q;
    if (!q.length || t > q[q.length - 1].t) {
      q.push(s);
      if (q.length > 32) q.shift();
    } else q[q.length - 1] = s;
    const cut = t - this._delay;
    while (q.length > 1 && q[1].t <= cut) q.shift();
    return q[0];
  }

  move(t, b, target, threats = [], walls = []) {
    if (this._botId !== b.id || (this._lastT !== null && t < this._lastT - 1e-6)) this._reset(b.id);
    const first = this._lastT === null,
      dt = first ? 0 : clamp(t - this._lastT, 0, 0.25);
    this._lastT = t;
    if (first) {
      this._anchorX = b.x;
      this._anchorZ = b.z;
      this._anchorT = t;
    }
    if (this._sideLock > 0) this._sideLock = Math.max(0, this._sideLock - dt);
    const trueReach = Number.isFinite(target.reach) ? Math.max(0, target.reach) : 2;
    const arrived = hypot(target.x - b.x, target.z - b.z) <= trueReach;
    let pt = this._perceive(t, target);
    // Local repulsion alone cannot get out of a cul-de-sac. A persistent
    // grid chooses an escape line around clusters of solid props.
    if (walls.length >= 2) {
      const key = walls.map((w) => [w.x, w.z, w.r].join(',')).join('|');
      if (this._layout !== key) {
        this._layout = key;
        const solids = walls.map((w) => ({ x: w.x, z: w.z, r: (w.r || 1) + 0.87 }));
        this._routes = new CourtRoutes(
          -64,
          64,
          -64,
          64,
          (x, z) => !solids.some((w) => (x - w.x) ** 2 + (z - w.z) ** 2 < w.r * w.r),
          0.85,
        );
      }
      const turn = this._routes.steer(b, pt);
      if (turn.x !== pt.x || turn.z !== pt.z) pt = { ...turn, brake: false, reach: 0.45 };
      walls = [];
    }
    const dx = pt.x - b.x,
      dz = pt.z - b.z,
      dist = hypot(dx, dz),
      speed = hypot(b.vx, b.vz);
    const hx = dist > 1e-5 ? dx / dist : 0,
      hz = dist > 1e-5 ? dz / dist : 0;

    let thX = 0,
      thZ = 0,
      thMax = 0;
    for (let i = 0; i < threats.length; i++) {
      const th = threats[i],
        rx = b.x - th.x,
        rz = b.z - th.z,
        d = hypot(rx, rz);
      const safe = (th.r || 1) + this._tPad,
        md = Math.min(d, hypot(rx + b.vx * 0.22, rz + b.vz * 0.22));
      if (md < safe) {
        const u = clamp(1 - md / safe, 0, 1),
          w = u * (0.65 + 1.45 * u);
        const nx = d > 1e-4 ? rx / d : -hz * this._side || this._side,
          nz = d > 1e-4 ? rz / d : hx * this._side || 0;
        thX += (nx - nz * 0.25 * this._side) * w;
        thZ += (nz + nx * 0.25 * this._side) * w;
        if (u > thMax) thMax = u;
      }
    }
    this._threatUrgent = this._threatUrgent ? thMax > 0.1 : thMax > 0.2;
    if (pt.brake && !this._threatUrgent) {
      if (
        !this._holding &&
        ((dist <= pt.reach * 0.78 && speed <= 1.3) || (dist <= pt.reach * 0.88 && speed <= 0.45))
      )
        this._holding = true;
      else if (this._holding && dist > pt.reach * 0.94) this._holding = false;
    } else this._holding = false;

    let pushX = 0,
      pushZ = 0,
      pinX = 0,
      pinZ = 0,
      bestWt = 0,
      blockCross = 0;
    const look = 2.8 + speed * 0.45;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i],
        wx = w.x - b.x,
        wz = w.z - b.z,
        wd = hypot(wx, wz),
        wr = (w.r || 1) + 0.55 + this._wPad;
      if (wd < wr + 0.85 && wd > 1e-4) {
        const p = clamp((wr + 0.85 - wd) / 0.85, 0, 1.5),
          nx = -wx / wd,
          nz = -wz / wd;
        pushX += nx * p * 1.15;
        pushZ += nz * p * 1.15;
        if (wd < wr + 0.65) {
          pinX += nx;
          pinZ += nz;
        }
      }
      if (dist > 0.4 && wd < look + wr) {
        const proj = wx * hx + wz * hz;
        if (proj > -0.25 && proj < Math.min(dist + 0.6, look)) {
          const cross = hx * wz - hz * wx,
            lat = Math.abs(cross);
          if (lat < wr) {
            const wt = (1 - lat / wr) * clamp(1 - proj / look, 0.25, 1);
            if (wt > bestWt) {
              bestWt = wt;
              blockCross = cross;
            }
          }
        }
      }
    }
    let wallX = pushX,
      wallZ = pushZ;
    if (bestWt > 0) {
      const natSide = blockCross > 0 ? -1 : 1;
      if (this._sideLock <= 0 && Math.abs(blockCross) > 0.5 && natSide !== this._side) {
        this._side = natSide;
        this._sideLock = 0.55;
      }
      wallX += -hz * this._side * bestWt * 1.7;
      wallZ += hx * this._side * bestWt * 1.7;
    }

    const intending = !this._holding && (dist > pt.reach * 0.5 || this._threatUrgent);
    const moved = hypot(b.x - this._anchorX, b.z - this._anchorZ),
      age = t - this._anchorT;
    if (this._recoverT > 0) {
      this._recoverT = Math.max(0, this._recoverT - dt);
      this._recoverMinT = Math.max(0, this._recoverMinT - dt);
      if (this._recoverMinT <= 0 && moved > 1.7 && speed > 1.8) {
        this._recoverT = this._stuckAccum = 0;
        this._anchorX = b.x;
        this._anchorZ = b.z;
        this._anchorT = t;
      } else if (this._recoverT === 0 && moved < 0.75) this._stuckAccum = this._stuckTrig * 0.7;
    } else if (!intending) {
      this._stuckAccum = Math.max(0, this._stuckAccum - dt * 2.5);
      this._anchorX = b.x;
      this._anchorZ = b.z;
      this._anchorT = t;
      this._escapeCount = 0;
    } else {
      if (moved >= 0.95) {
        this._anchorX = b.x;
        this._anchorZ = b.z;
        this._anchorT = t;
        this._stuckAccum = Math.max(0, this._stuckAccum - dt * 2.5);
        this._escapeCount = 0;
      } else if (speed < 0.75 || (age >= 0.45 && moved < 0.45)) this._stuckAccum += dt;
      if (this._stuckAccum >= this._stuckTrig) {
        this._side = -this._side;
        this._sideLock = 0.85;
        const c = this._escapeCount,
          pm = hypot(pinX, pinZ);
        this._escapeCount = (c + 1) % 6;
        let bx = pm > 1e-4 ? pinX / pm : -hx,
          bz = pm > 1e-4 ? pinZ / pm : -hz;
        if (hypot(bx, bz) < 1e-4) {
          bx = this._side;
          bz = 0;
        }
        const ang = this._side * (pm > 1e-4 ? 0.25 + 0.45 * (c % 3) : 0.85 + 0.35 * (c % 3));
        const cs = Math.cos(ang),
          sn = Math.sin(ang);
        this._recoverX = bx * cs - bz * sn;
        this._recoverZ = bx * sn + bz * cs;
        this._recoverT = 0.75 + (c % 2) * 0.2;
        this._recoverMinT = 0.3;
        this._stuckAccum = 0;
        this._anchorX = b.x;
        this._anchorZ = b.z;
        this._anchorT = t;
      }
    }

    const stuck = this._recoverT > 0;
    let rawX = 0,
      rawZ = 0;
    if (this._holding && !stuck) {
      if (speed > 0.14) {
        rawX = -b.vx / 2.8;
        rawZ = -b.vz / 2.8;
      }
    } else {
      let sx = 0,
        sz = 0,
        desSpeed = this._cruise;
      if (stuck) {
        const swing = this._recoverT < 0.35 ? 0.9 : 0;
        sx = this._recoverX - hz * this._side * swing + pushX * 0.5 + thX * 1.4;
        sz = this._recoverZ + hx * this._side * swing + pushZ * 0.5 + thZ * 1.4;
        desSpeed = this._cruise * 0.85;
      } else {
        const drift = dist > pt.reach * 1.6 ? Math.sin(t * this._omega + this._phase) * this._drift : 0;
        const gScale = this._threatUrgent ? 0.25 : 1;
        sx = (hx - hz * drift) * gScale + wallX + thX * 2.2;
        sz = (hz + hx * drift) * gScale + wallZ + thZ * 2.2;
        if (pt.brake && !this._threatUrgent) {
          const eff = Math.max(0, dist - pt.reach * 0.26);
          desSpeed = Math.min(this._cruise, Math.sqrt(2 * this._decel * eff), eff * 2.35);
        }
      }
      const sm = hypot(sx, sz),
        dvx = sm > 1e-5 ? (sx / sm) * desSpeed : 0,
        dvz = sm > 1e-5 ? (sz / sm) * desSpeed : 0;
      const braking = pt.brake && !this._threatUrgent && !stuck && speed > desSpeed + 0.3;
      const ff = braking ? 0.6 : 1,
        k = braking ? Math.max(this._kErr, 1.5) : this._kErr;
      rawX = (dvx * ff + k * (dvx - b.vx)) / 7;
      rawZ = (dvz * ff + k * (dvz - b.vz)) / 7;
    }

    const rm = hypot(rawX, rawZ);
    if (rm > 1) {
      rawX /= rm;
      rawZ /= rm;
    }
    const alpha = first || dt <= 0 ? 1 : 1 - Math.exp(-dt / this._tau);
    this._outX += (rawX - this._outX) * alpha;
    this._outZ += (rawZ - this._outZ) * alpha;
    if (this._holding && speed <= 0.14) this._outX = this._outZ = 0;
    let ox = this._outX,
      oz = this._outZ,
      om = hypot(ox, oz),
      dzLim = this._holding ? 0.02 : this._dz;
    if (om <= dzLim) {
      ox = 0;
      oz = 0;
    } else {
      const s = Math.min(1, (om - dzLim) / (1 - dzLim)) / om;
      ox *= s;
      oz *= s;
    }
    return { x: ox || 0, y: -oz || 0, arrived, stuck };
  }
}
