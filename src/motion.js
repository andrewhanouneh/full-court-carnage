const TAU = Math.PI * 2,
  ROT_MAX = 0.7,
  DIP_MIN = -0.16,
  DIP_MAX = 0.04;
const KEYS = [
  'lean',
  'bank',
  'twist',
  'look',
  'armR',
  'armL',
  'foreR',
  'foreL',
  'elbowR',
  'elbowL',
  'kneeR',
  'kneeL',
  'dip',
];
const SPRINGS = [...KEYS, 'hold', 'shot', 'hit', 'land', 'lift'];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const fin = (v, fb = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const wrapAngle = (a) => ((a = (a + Math.PI) % TAU) < 0 ? a + Math.PI : a - Math.PI);
const mkSpring = () => ({ x: 0, v: 0 });
const zeros = () => ({
  lean: 0,
  bank: 0,
  twist: 0,
  look: 0,
  armR: 0,
  armL: 0,
  foreR: 0,
  foreL: 0,
  elbowR: 0,
  elbowL: 0,
  kneeR: 0,
  kneeL: 0,
  dip: 0,
});

function makeRng(seed) {
  const n = fin(seed, 0);
  const f = Math.round((n - Math.trunc(n)) * 1e6) | 0;
  let s = (Math.imul(n | 0, 0x85ebca6b) ^ Math.imul(f, 0xc2b2ae35) ^ 0x9e3779b9) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stepSpring(s, target, w, dt) {
  if (dt <= 0) return s.x;
  const wt = w * dt;
  if (wt > 35) {
    s.x = target;
    s.v = 0;
    return s.x;
  }
  const e = Math.exp(-wt);
  const d = s.x - target;
  const c2 = s.v + w * d;
  s.x = target + (d + c2 * dt) * e;
  s.v = (s.v - c2 * wt) * e;
  return s.x;
}

function kick(s, dv, maxV = 12, maxX = 0.85) {
  s.v = clamp(s.v + dv, -maxV, maxV);
  s.x = clamp(s.x, -maxX, maxX);
}

function pulse(s, dv, maxV = 22, maxX = 1.15) {
  const scale = Math.max(0.15, 1 - Math.max(0, s.x) / maxX);
  s.v = clamp(s.v + dv * scale, -maxV, maxV);
  s.x = clamp(s.x, 0, maxX);
}

export class Motion {
  constructor(seed = 0) {
    const rng = makeRng(seed);
    this._bRate = TAU * (0.28 + rng() * 0.06);
    this._sRate = TAU * (0.17 + rng() * 0.05);
    this._bPhase0 = rng() * TAU;
    this._sPhase0 = rng() * TAU;
    this._dPhase0 = rng() * TAU;
    this._flinchBias = rng() < 0.5 ? 1 : -1;
    this._resetAll();
  }

  _resetDynamics() {
    this._s = {};
    for (let i = 0; i < SPRINGS.length; i++) this._s[SPRINGS[i]] = mkSpring();
    this._vf = 0;
    this._vr = 0;
    this._prevVy = 0;
    this._yawRate = 0;
    this._fallPeak = 0;
    this._air = 0;
    this._shotCd = 0;
    this._hitDir = this._flinchBias;
    this._hitCount = 0;
    this._bPhase = this._bPhase0;
    this._sPhase = this._sPhase0;
    this._dPhase = this._dPhase0;
  }

  _resetAll() {
    this._init = false;
    this._px = 0;
    this._py = 0;
    this._pz = 0;
    this._pyaw = 0;
    this._pheld = false;
    this._resetDynamics();
  }

  _sync(x, y, z, yaw, held) {
    this._px = x;
    this._py = y;
    this._pz = z;
    this._pyaw = yaw;
    this._pheld = held;
    this._s.hold.x = held ? 1 : 0;
  }

  _readOut() {
    const s = this._s,
      out = {};
    for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i];
      const v =
        k === 'dip'
          ? clamp(s[k].x, DIP_MIN, DIP_MAX)
          : k === 'kneeR' || k === 'kneeL'
            ? clamp(s[k].x, 0, ROT_MAX)
            : clamp(s[k].x, -ROT_MAX, ROT_MAX);
      out[k] = Object.is(v, -0) ? 0 : v;
    }
    return out;
  }

  tick(dt, frame) {
    const f = frame && typeof frame === 'object' ? frame : null;
    if (!f || !f.alive || f.reduced) {
      this._resetAll();
      return zeros();
    }
    const step = typeof dt === 'number' && Number.isFinite(dt) && dt > 0 ? dt : 0;
    const x = fin(f.x, this._px),
      y = fin(f.y, this._py),
      z = fin(f.z, this._pz);
    const yaw = fin(f.yaw, this._pyaw);
    const pitch = clamp(fin(f.pitch, 0), -1.5, 1.5);
    const speed = clamp(fin(f.speed, 0), 0, 20);
    const held = Boolean(f.held),
      fire = Boolean(f.fire),
      hit = Boolean(f.hit);

    if (!this._init) {
      this._init = true;
      this._sync(x, y, z, yaw, held);
      return zeros();
    }

    const dx = x - this._px,
      dy = y - this._py,
      dz = z - this._pz;
    const horiz = Math.hypot(dx, dz),
      dist = Math.hypot(horiz, dy);
    const warp =
      (horiz > 2 && (step <= 0 || horiz > Math.max(2.5, (speed + 14) * step + 1.2))) ||
      (Math.abs(dy) > 2.5 && (step <= 0 || Math.abs(dy) > 18 * step + 1.8)) ||
      (dist > 8 && (step <= 0 || dist / step > 28));
    if (warp) {
      this._resetDynamics();
      this._sync(x, y, z, yaw, held);
      return zeros();
    }
    if (step === 0) return this._readOut();

    const s = this._s;
    const dyaw = wrapAngle(yaw - this._pyaw),
      midYaw = this._pyaw + dyaw * 0.5;
    const invDt = 1 / step;
    const vf = clamp((-dx * Math.sin(midYaw) - dz * Math.cos(midYaw)) * invDt, -18, 18);
    const vr = clamp((dx * Math.cos(midYaw) - dz * Math.sin(midYaw)) * invDt, -18, 18);
    const vy = clamp(dy * invDt, -20, 20);
    const rawYawRate = clamp(dyaw * invDt, -10, 10);

    const aCut = 1 - Math.exp(-step / 0.14);
    const nextVr = this._vr + (vr - this._vr) * aCut;
    const nextVf = this._vf + (vf - this._vf) * aCut;
    const latCut = clamp(vr - 0.5 * (this._vr + nextVr), -14, 14);
    const fwdCut = clamp(vf - 0.5 * (this._vf + nextVf), -14, 14);
    this._vr = nextVr;
    this._vf = nextVf;
    this._yawRate += (rawYawRate - this._yawRate) * (1 - Math.exp(-step / 0.06));
    const effSpd = clamp(Math.max(speed, Math.hypot(vf, vr)), 0, 14);

    if (vy > 0.7 && vy - this._prevVy > 1.3 && this._air < 0.15) {
      pulse(s.lift, clamp((vy - 0.5) * 2.2, 3, 12), 14, 1);
    }
    if (vy < -0.5) {
      this._fallPeak = Math.max(this._fallPeak, -vy);
      this._air = Math.min(this._air + step, 2);
    } else if (vy > 0.5) {
      this._air = Math.min(this._air + step, 2);
      this._fallPeak *= Math.exp(-step * 8);
    } else {
      if (this._fallPeak > 1.1) {
        const imp = clamp((this._fallPeak - 0.7) / 6.5, 0.2, 1);
        pulse(s.land, imp * 24, 26, 1.1);
        kick(s.dip, -imp * 1.4, 4, 0.18);
        this._fallPeak = 0;
      }
      this._air = Math.max(0, this._air - step * 6);
    }
    this._prevVy = vy;

    this._shotCd = Math.max(0, this._shotCd - step);
    if (fire) {
      pulse(s.shot, 16.5, 22, 1.15);
      kick(s.lean, -3.2, 8);
      kick(s.twist, 4.2, 10);
      this._shotCd = 0.14;
    } else if (this._pheld && !held && this._shotCd <= 0) {
      pulse(s.shot, 14.5, 22, 1.15);
      kick(s.lean, -2.4, 8);
      kick(s.twist, 3.6, 10);
    }
    if (!this._pheld && held) {
      s.shot.v = Math.min(s.shot.v, 0);
      s.shot.x *= 0.4;
      kick(s.dip, -1.1, 4, 0.18);
      kick(s.lean, 1.8, 8);
    }
    if (hit) {
      this._hitCount++;
      this._hitDir = this._hitCount & 1 ? this._flinchBias : -this._flinchBias;
      pulse(s.hit, 22, 26, 1.15);
      kick(s.lean, -6, 11);
      kick(s.twist, this._hitDir * 7, 12);
      kick(s.bank, this._hitDir * 4.5, 10);
      kick(s.look, -this._hitDir * 5, 12);
    }

    this._px = x;
    this._py = y;
    this._pz = z;
    this._pyaw = yaw;
    this._pheld = held;
    this._bPhase = (this._bPhase + step * this._bRate) % TAU;
    this._sPhase = (this._sPhase + step * this._sRate) % TAU;
    this._dPhase = (this._dPhase + step * TAU * (1.85 + Math.min(effSpd, 8) * 0.14)) % TAU;

    const hold = stepSpring(s.hold, held ? 1 : 0, 12, step);
    const shot = clamp(stepSpring(s.shot, 0, 7.5, step), 0, 1.15);
    const hitE = clamp(stepSpring(s.hit, 0, 11, step), 0, 1.15);
    const land = clamp(stepSpring(s.land, 0, 10, step), 0, 1.15);
    const lift = clamp(stepSpring(s.lift, 0, 10, step), 0, 1.15);

    const restW = 1 / (1 + effSpd * 0.9 + Math.abs(this._yawRate) * 0.7);
    const breath = Math.sin(this._bPhase),
      sway = Math.sin(this._sPhase),
      dribSin = Math.sin(this._dPhase);
    const dribPump = 0.5 + 0.5 * dribSin,
      dribMove = hold * clamp((effSpd - 0.3) / 2.2, 0, 1);
    const gather = hold * (1 - dribMove * 0.55),
      jumpRise = clamp((vy - 0.5) / 5.5, 0, 1);
    const airTuck =
      this._air > 0.08 && vy < 1.5 && vy > -3.5 ? clamp(this._air * 2.5, 0, 1) * (1 - jumpRise) : 0;
    const latDrive = clamp(latCut * 0.048 - this._yawRate * Math.min(effSpd, 8) * 0.012, -0.45, 0.45);
    const fwdDrive = clamp(fwdCut * 0.038, -0.35, 0.35),
      brake = clamp(-fwdCut * 0.06, 0, 0.35);
    const cutMag = Math.abs(latDrive),
      fd = this._hitDir,
      shotScale = clamp(1 - Math.max(0, pitch) * 0.35, 0.55, 1);

    stepSpring(
      s.lean,
      fwdDrive +
        gather * 0.14 +
        cutMag * 0.18 +
        land * 0.3 -
        jumpRise * 0.08 -
        shot * 0.09 -
        hitE * 0.34 +
        breath * 0.014 * restW,
      12,
      step,
    );
    stepSpring(
      s.bank,
      latDrive * 0.985 + dribMove * (0.05 + 0.04 * dribSin) + fd * hitE * 0.22 + sway * 0.012 * restW,
      12,
      step,
    );
    stepSpring(
      s.twist,
      clamp(this._yawRate * 0.055, -0.22, 0.22) -
        latDrive * 0.38 +
        gather * 0.1 +
        dribMove * 0.07 * dribSin +
        shot * 0.22 +
        fd * hitE * 0.3 +
        sway * 0.01 * restW,
      12,
      step,
    );
    stepSpring(
      s.look,
      clamp(this._yawRate * 0.14 - latDrive * 0.28, -0.52, 0.52) -
        fd * hitE * 0.18 +
        Math.cos(this._sPhase) * 0.012 * restW,
      14,
      step,
    );
    stepSpring(
      s.armR,
      -shot * 0.58 * shotScale +
        dribMove * (0.14 + 0.18 * dribSin) -
        gather * 0.1 * (1 - dribMove) -
        jumpRise * 0.16 -
        lift * 0.18 +
        land * 0.16 +
        latDrive * 0.22 +
        hitE * (fd > 0 ? -0.22 : 0.18) +
        breath * 0.014 * restW,
      14,
      step,
    );
    stepSpring(
      s.armL,
      -shot * 0.36 * shotScale -
        dribMove * (0.06 + 0.06 * dribSin) -
        gather * 0.08 * (1 - dribMove) -
        jumpRise * 0.16 -
        lift * 0.18 +
        land * 0.16 -
        latDrive * 0.22 +
        hitE * (fd < 0 ? -0.22 : 0.18) +
        breath * 0.014 * restW,
      14,
      step,
    );
    stepSpring(
      s.foreR,
      shot * 0.4 +
        dribMove * (0.28 * dribPump) -
        gather * 0.18 * (1 - dribMove) -
        hitE * 0.26 +
        land * 0.1 +
        breath * 0.01 * restW,
      15,
      step,
    );
    stepSpring(
      s.foreL,
      shot * 0.18 -
        dribMove * 0.1 -
        gather * 0.15 * (1 - dribMove) -
        hitE * 0.22 +
        land * 0.1 +
        breath * 0.01 * restW,
      15,
      step,
    );
    stepSpring(
      s.elbowR,
      shot * 0.2 -
        gather * 0.12 +
        latDrive * 0.45 -
        land * 0.24 -
        jumpRise * 0.08 +
        hitE * (fd > 0 ? 0.34 : -0.26) -
        breath * 0.012 * restW,
      14,
      step,
    );
    stepSpring(
      s.elbowL,
      shot * 0.16 +
        gather * 0.12 +
        dribMove * 0.16 +
        latDrive * 0.45 +
        land * 0.24 +
        jumpRise * 0.08 +
        hitE * (fd < 0 ? -0.34 : 0.26) +
        breath * 0.012 * restW,
      14,
      step,
    );
    const baseKnee =
      gather * 0.16 +
      cutMag * 0.24 +
      brake * 0.3 +
      airTuck * 0.22 +
      land * 0.56 +
      hitE * 0.18 +
      (0.008 + 0.006 * breath) * restW;
    stepSpring(
      s.kneeR,
      Math.max(
        0,
        baseKnee + Math.max(0, -latDrive) * 0.26 + dribMove * 0.04 * dribPump - jumpRise * 0.14 - lift * 0.14,
      ),
      14,
      step,
    );
    stepSpring(
      s.kneeL,
      Math.max(
        0,
        baseKnee +
          Math.max(0, latDrive) * 0.26 +
          dribMove * 0.04 * (1 - dribPump) -
          jumpRise * 0.14 -
          lift * 0.14,
      ),
      14,
      step,
    );
    for (const k of ['kneeR', 'kneeL'])
      if (s[k].x < 0) {
        s[k].x = 0;
        s[k].v = Math.max(0, s[k].v);
      }
    stepSpring(
      s.dip,
      -gather * 0.042 -
        cutMag * 0.065 -
        brake * 0.04 -
        land * 0.144 -
        hitE * 0.045 +
        jumpRise * 0.032 +
        lift * 0.038 +
        shot * 0.018 -
        dribMove * 0.012 * dribPump +
        breath * 0.003 * restW,
      14,
      step,
    );
    return this._readOut();
  }
}

// Layer over the interpolated network pose. Subtract the entire previous
// overlay before the base gait springs run so offsets can never accumulate.
export function applyMotion(p, delta, sign = 1) {
  if (!delta) return;
  p.hips.position.y += sign * delta.dip;
  p.hips.rotation.z += sign * delta.bank;
  p.hips.rotation.y += sign * delta.twist;
  p.torso.rotation.x += sign * delta.lean;
  p.head.rotation.y += sign * delta.look;
  p.armR.rotation.x += sign * delta.armR;
  p.armL.rotation.x += sign * delta.armL;
  p.armR.rotation.z += sign * delta.elbowR;
  p.armL.rotation.z += sign * delta.elbowL;
  p.foreR.rotation.x += sign * delta.foreR;
  p.foreL.rotation.x += sign * delta.foreL;
  p.shinR.rotation.x += sign * delta.kneeR;
  p.shinL.rotation.x += sign * delta.kneeL;
}
export function moveBaller(m, dt) {
  const s = m.rig;
  const prev = m.lastHealth;
  m.lastHealth = m.hp;
  s.offset = null;
  if (m.hp > 0 && !m.g.save?.calm && !m.g.mad?.orbit) {
    const fx = (s.motion ??= new Motion(m.id * 311 + (m.bot ?? 8)));
    s.offset = fx.tick(dt, {
      x: m.pos.x,
      y: m.pos.y,
      z: m.pos.z,
      yaw: m.yaw,
      pitch: m.pitch,
      speed: m.sp,
      held: m.hold,
      fire: m.recoil,
      hit: prev > m.hp,
      alive: true,
    });
    if (m.grip && m.hold) {
      // Fade the run cycle slightly as the player plants, preserving gait
      // and foot contact. The entire overlay comes off before the next tick.
      for (const k of KEYS) s.offset[k] = s.offset[k] * (1 - 0.46 * m.grip.weight) + m.grip[k];
    }
    applyMotion(s.p, s.offset);
  } else s.motion = null;
  m.recoil = false;
}
