// Bounded observer/predictor for an arcade basketball shooter bot (synthetic game module).
const MAX_PRED = 1.25 - 1e-9;
const OCCL_LIMIT = 0.6;
const TURN_WINDOW = 3.0;
const TURN_CAP = 32;
const LEVELS = [
  { delay: 0.22, vel: 0.26, net: 0.06, overG: 0.42, overT: 0.22, weave: 0.28, ceil: 0.84 },
  { delay: 0.15, vel: 0.18, net: 0.095, overG: 0.28, overT: 0.16, weave: 0.52, ceil: 0.9 },
  { delay: 0.095, vel: 0.12, net: 0.115, overG: 0.16, overT: 0.11, weave: 0.78, ceil: 0.95 },
];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isPt = (p) => p !== null && typeof p === 'object' && isNum(p.x) && isNum(p.z);

function makeRand(seed) {
  let s = (isNum(seed) ? Math.trunc(seed) : 1) >>> 0;
  if (s === 0) s = 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export class CourtRead {
  constructor(seed = 1, level = 1) {
    const lvl = isNum(level) ? clamp(Math.round(level), 0, 2) : 1;
    const base = LEVELS[lvl];
    const rng = makeRand(seed);
    const vary = (a) => 1 + (rng() * 2 - 1) * a;
    this._lvl = lvl;
    this._delayTau = base.delay * vary(0.1);
    this._velTau = base.vel * vary(0.1);
    this._leadTime = this._delayTau + base.net * vary(0.15);
    this._overG = base.overG * vary(0.12);
    this._overT = base.overT * vary(0.1);
    this._weaveSkill = clamp(base.weave * vary(0.1), 0.1, 0.92);
    this._confCeil = base.ceil;
    this._turnBuf = new Float64Array(TURN_CAP);
    this._lastSx = 0;
    this._lastSz = 0;
    this._clear();
  }

  _clear() {
    this._active = false;
    this._key = null;
    this._occl = false;
    this._stopped = true;
    this._lastVisT = 0;
    this._lastX = 0;
    this._lastZ = 0;
    this._px = 0;
    this._pz = 0;
    this._vx = 0;
    this._vz = 0;
    this._ox = 0;
    this._oz = 0;
    this._predX = 0;
    this._predZ = 0;
    this._conf = 0;
    this._visConf = 0;
    this._lean = 0;
    this._visLean = 0;
    this._rx = 1;
    this._rz = 0;
    this._latDir = 0;
    this._lastTurnT = -Infinity;
    this._halfPer = 0;
    this._weave = 0;
    this._errEma = 0;
    this._tHead = 0;
    this._tLen = 0;
  }

  _pruneTurns(t) {
    while (this._tLen > 0 && t - this._turnBuf[this._tHead] > TURN_WINDOW) {
      this._tHead = (this._tHead + 1) & (TURN_CAP - 1);
      this._tLen--;
    }
  }

  _pushTurn(t) {
    if (this._tLen === TURN_CAP) {
      this._tHead = (this._tHead + 1) & (TURN_CAP - 1);
      this._tLen--;
    }
    this._turnBuf[(this._tHead + this._tLen) & (TURN_CAP - 1)] = t;
    this._tLen++;
  }

  _basis(tx, tz, sx, sz) {
    const dx = tx - sx,
      dz = tz - sz,
      d = Math.hypot(dx, dz);
    if (d > 1e-6) {
      this._rx = -dz / d;
      this._rz = dx / d;
    }
  }

  _clampPred(x, z) {
    let dx = x - this._lastX,
      dz = z - this._lastZ;
    const d = Math.hypot(dx, dz);
    if (d > MAX_PRED) {
      const s = MAX_PRED / d;
      dx *= s;
      dz *= s;
    }
    return [this._lastX + dx || 0, this._lastZ + dz || 0];
  }

  _initTrack(t, key, x, z, sx, sz) {
    this._clear();
    this._active = true;
    this._key = key;
    this._lastVisT = t;
    this._lastX = x;
    this._lastZ = z;
    this._px = x;
    this._pz = z;
    this._predX = x || 0;
    this._predZ = z || 0;
    this._conf = 0.35 + 0.05 * this._lvl;
    this._visConf = this._conf;
    this._basis(x, z, sx, sz);
    return { x: this._predX, z: this._predZ, visible: true, confidence: this._conf, lean: 0, turns: 0 };
  }

  see(t, key, sample, self) {
    if (!isNum(t)) return null;
    if (isPt(self)) {
      this._lastSx = self.x;
      this._lastSz = self.z;
    }
    const sx = this._lastSx,
      sz = this._lastSz,
      validKey = isNum(key);

    if (sample === null || sample === undefined) {
      if (!this._active || (validKey && key !== this._key)) {
        this._clear();
        return null;
      }
      const occl = Math.max(0, t - this._lastVisT);
      if (occl > OCCL_LIMIT) {
        this._clear();
        return null;
      }
      this._occl = true;
      this._pruneTurns(t);
      const coast = 0.25 * (1 - Math.exp(-occl / 0.25)) * (0.45 + 0.15 * this._lvl);
      const [x, z] = this._clampPred(this._predX + this._vx * coast, this._predZ + this._vz * coast);
      const fade = Math.max(0, 1 - occl / OCCL_LIMIT);
      const confidence = clamp(this._visConf * 0.32 * (0.12 + 0.88 * fade), 0, 0.35);
      return {
        x,
        z,
        visible: false,
        confidence,
        lean: clamp(this._visLean * fade, -1, 1) || 0,
        turns: this._tLen,
      };
    }

    if (!validKey || !isPt(sample)) return null;
    const tx = sample.x,
      tz = sample.z;
    if (!this._active || key !== this._key || (this._occl && t - this._lastVisT > OCCL_LIMIT)) {
      return this._initTrack(t, key, tx, tz, sx, sz);
    }
    const dt = Math.max(0, t - this._lastVisT);
    const jump = Math.hypot(tx - this._lastX, tz - this._lastZ);
    if ((dt <= 1e-6 && jump > 0.5) || jump > 12 || (jump > 2.2 && jump / Math.max(dt, 1e-6) > 18)) {
      return this._initTrack(t, key, tx, tz, sx, sz);
    }
    this._occl = false;
    this._pruneTurns(t);
    if (dt <= 1e-6) {
      return {
        x: this._predX,
        z: this._predZ,
        visible: true,
        confidence: this._conf,
        lean: this._lean || 0,
        turns: this._tLen,
      };
    }

    this._basis(tx, tz, sx, sz);
    const rx = this._rx,
      rz = this._rz;
    let rvx = (tx - this._lastX) / dt,
      rvz = (tz - this._lastZ) / dt;
    const rawSpd = Math.hypot(rvx, rvz);
    if (rawSpd > 18) {
      const s = 18 / rawSpd;
      rvx *= s;
      rvz *= s;
    }

    const u = dt / this._delayTau,
      ep = Math.exp(-u);
    const foh = u > 1e-4 ? (1 - ep) / u : 1 - 0.5 * u;
    this._px = tx - (tx - this._lastX) * foh + (this._px - this._lastX) * ep;
    this._pz = tz - (tz - this._lastZ) * foh + (this._pz - this._lastZ) * ep;

    const preVx = this._vx,
      preVz = this._vz,
      preSpd = Math.hypot(preVx, preVz);
    const av = 1 - Math.exp(-dt / this._velTau);
    this._vx += (rvx - this._vx) * av;
    this._vz += (rvz - this._vz) * av;
    if (rawSpd < 1e-4 && Math.hypot(this._vx, this._vz) < 0.015) {
      this._vx = 0;
      this._vz = 0;
    }
    const oe = Math.exp(-dt / this._overT);
    this._ox *= oe;
    this._oz *= oe;

    const vLatRaw = rvx * rx + rvz * rz;
    const dLat = (tx - this._lastX) * rx + (tz - this._lastZ) * rz;
    let turned = false;
    if (Math.abs(vLatRaw) >= 0.65 && Math.abs(dLat) >= 0.04) {
      const dir = vLatRaw > 0 ? 1 : -1;
      if (this._latDir === 0) {
        this._latDir = dir;
      } else if (dir !== this._latDir && t - this._lastTurnT >= 0.14) {
        turned = true;
        this._pushTurn(t);
        if (Number.isFinite(this._lastTurnT)) {
          const gap = t - this._lastTurnT;
          if (gap >= 0.18 && gap <= 2.4) {
            this._halfPer = this._halfPer > 0 ? this._halfPer * 0.6 + gap * 0.4 : gap;
            const err = Math.abs(gap - this._halfPer) / Math.max(this._halfPer, 0.2);
            this._weave = Math.min(1, this._weave + (err < 0.45 ? 0.38 : 0.18));
          }
        }
        this._lastTurnT = t;
        this._latDir = dir;
        const preLat = Math.abs(preVx * rx + preVz * rz);
        const kick = Math.min(
          0.45,
          preLat * this._overT * this._overG * (1 - 0.55 * this._weaveSkill * this._weave),
        );
        this._ox = clamp(this._ox - rx * dir * kick, -0.6, 0.6);
        this._oz = clamp(this._oz - rz * dir * kick, -0.6, 0.6);
      }
    }
    if (preSpd > 1.5 && rawSpd < 0.35 && !this._stopped) {
      this._stopped = true;
      const sk = Math.min(0.35, preSpd * this._overT * this._overG * 0.7);
      this._ox = clamp(this._ox + (preVx / preSpd) * sk, -0.6, 0.6);
      this._oz = clamp(this._oz + (preVz / preSpd) * sk, -0.6, 0.6);
    } else if (rawSpd > 0.6) {
      this._stopped = false;
    }

    if (
      Number.isFinite(this._lastTurnT) &&
      t - this._lastTurnT > Math.max(1.2, (this._halfPer || 0.6) * 1.8)
    ) {
      this._weave *= Math.exp(-dt / 0.7);
      if (this._weave < 0.01) this._weave = 0;
    }
    let antic = 0;
    const weaveAdapt = this._weaveSkill * this._weave;
    if (this._halfPer > 0 && weaveAdapt > 0.05 && Number.isFinite(this._lastTurnT)) {
      const ph = (t - this._lastTurnT) / this._halfPer;
      if (ph > 0.55 && ph < 1.75) {
        antic = clamp((ph - 0.55) / 0.45, 0, 1) * (ph <= 1.25 ? 1 : clamp(1 - (ph - 1.25) / 0.5, 0, 1));
      }
    }
    const vLat = this._vx * rx + this._vz * rz;
    const tgtLean = clamp(Math.tanh(vLat / 3.2) - this._latDir * weaveAdapt * antic * 0.65, -1, 1);
    this._lean = clamp(
      this._lean + (tgtLean - this._lean) * (1 - Math.exp(-dt / (this._velTau * 0.8))),
      -1,
      1,
    );
    if (Math.abs(this._lean) < 1e-4 && rawSpd < 1e-4) this._lean = 0;

    const latScale = 1 - 0.65 * weaveAdapt * antic;
    const vfx = this._vx - vLat * rx,
      vfz = this._vz - vLat * rz;
    this._lastVisT = t;
    this._lastX = tx;
    this._lastZ = tz;
    const [x, z] = this._clampPred(
      this._px + (vfx + vLat * latScale * rx) * this._leadTime + this._ox,
      this._pz + (vfz + vLat * latScale * rz) * this._leadTime + this._oz,
    );
    this._predX = x;
    this._predZ = z;

    const velSurp = Math.hypot(rvx - preVx, rvz - preVz);
    this._errEma += (Math.min(velSurp, 10) - this._errEma) * (1 - Math.exp(-dt / 0.55));
    const confTgt = clamp(
      this._confCeil -
        Math.min(0.42, this._tLen * 0.085) -
        Math.min(0.32, this._errEma * 0.055) +
        weaveAdapt * 0.12,
      0.15,
      this._confCeil,
    );
    this._conf += (confTgt - this._conf) * (1 - Math.exp(-dt / 0.35));
    if (turned) this._conf = Math.max(0.15, this._conf - (0.14 - 0.03 * this._lvl) * (1 - 0.35 * weaveAdapt));
    this._conf = clamp(this._conf, 0, 1);
    this._visConf = this._conf;
    this._visLean = this._lean;
    return { x, z, visible: true, confidence: this._conf, lean: this._lean || 0, turns: this._tLen };
  }
}
