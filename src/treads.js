const MAX_RIGS = 8,
  TAU = Math.PI * 2;
const MIN_RIG_W = 0.55,
  MAX_RIG_W = 3.9,
  MIN_SEG_W = 0.08,
  MAX_SEG_W = 0.65;
const AIR_H = 0.12,
  MAX_GAP = 0.42,
  MAX_JUMP = 5.0,
  STEP = 0.5,
  MIN_SPEED = 0.2,
  MIN_DT = 1e-6;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export class Treads {
  constructor(capacity = 240) {
    const cap = Number.isFinite(capacity) ? Math.max(0, Math.floor(capacity)) : 240;
    this._cap = cap;
    this._head = 0;
    this._count = 0;
    this._lastT = NaN;
    this._tick = 0;

    this._x1 = new Float64Array(cap);
    this._z1 = new Float64Array(cap);
    this._x2 = new Float64Array(cap);
    this._z2 = new Float64Array(cap);
    this._birth = new Float64Array(cap);
    this._life = new Float32Array(cap);
    this._baseW = new Float32Array(cap);
    this._deltaW = new Float32Array(cap);
    this._baseF = new Float32Array(cap);
    this._waterBuf = new Uint8Array(cap);

    this._seen = new Uint8Array(MAX_RIGS);
    this._grounded = new Uint8Array(MAX_RIGS);
    this._airborne = new Uint8Array(MAX_RIGS);
    this._water = new Uint8Array(MAX_RIGS);
    this._tickMark = new Uint32Array(MAX_RIGS);
    this._rigT = new Float64Array(MAX_RIGS);
    this._px = new Float64Array(MAX_RIGS);
    this._pz = new Float64Array(MAX_RIGS);
    this._ph = new Float64Array(MAX_RIGS);
    this._ps = new Float64Array(MAX_RIGS);
    this._peakAir = new Float64Array(MAX_RIGS);
    this._landBoost = new Float64Array(MAX_RIGS);
    this._stress = new Float64Array(MAX_RIGS);
    this._alx = new Float64Array(MAX_RIGS);
    this._alz = new Float64Array(MAX_RIGS);
    this._alt = new Float64Array(MAX_RIGS);
    this._arx = new Float64Array(MAX_RIGS);
    this._arz = new Float64Array(MAX_RIGS);
    this._art = new Float64Array(MAX_RIGS);
  }

  _clear() {
    this._head = this._count = 0;
    this._seen.fill(0);
    this._grounded.fill(0);
    this._airborne.fill(0);
    this._water.fill(0);
    this._peakAir.fill(0);
    this._landBoost.fill(0);
    this._stress.fill(0);
  }

  _push(x1, z1, x2, z2, birth, life, baseW, deltaW, baseF, isWater) {
    const cap = this._cap;
    if (cap === 0) return;
    const i = this._head;
    this._x1[i] = x1;
    this._z1[i] = z1;
    this._x2[i] = x2;
    this._z2[i] = z2;
    this._birth[i] = birth;
    this._life[i] = life;
    this._baseW[i] = baseW;
    this._deltaW[i] = deltaW;
    this._baseF[i] = baseF;
    this._waterBuf[i] = isWater ? 1 : 0;
    this._head = i + 1 === cap ? 0 : i + 1;
    if (this._count < cap) this._count++;
  }

  _spool(axA, azA, atA, id, wx, wz, t, life, baseW, deltaW, baseF, isWater) {
    let ax = axA[id],
      az = azA[id],
      at = atA[id];
    const dx = wx - ax,
      dz = wz - az,
      dist = Math.hypot(dx, dz);
    if (!(dist <= MAX_JUMP)) {
      axA[id] = wx;
      azA[id] = wz;
      atA[id] = t;
      return;
    }
    if (dist < STEP) return;
    const steps = Math.floor(dist / STEP);
    const inv = STEP / dist;
    const sx = dx * inv,
      sz = dz * inv,
      dtStep = (t - at) * inv;
    for (let s = 0; s < steps; s++) {
      const nx = ax + sx,
        nz = az + sz,
        nt = Math.min(t, at + dtStep);
      this._push(ax, az, nx, nz, nt, life, baseW, deltaW, baseF, isWater);
      ax = nx;
      az = nz;
      at = nt;
    }
    axA[id] = ax;
    azA[id] = az;
    atA[id] = at;
  }

  update(t, rigs) {
    if (!Number.isFinite(t)) return;
    if (Number.isFinite(this._lastT)) {
      if (t < this._lastT) this._clear();
      else if (t - this._lastT <= MIN_DT) return;
    }
    this._lastT = t;
    if (!rigs || typeof rigs.length !== 'number') return;

    const tick = (this._tick = (this._tick + 1) >>> 0 || 1);
    if (tick === 1) this._tickMark.fill(0);

    for (let k = 0, len = rigs.length; k < len; k++) {
      const rig = rigs[k];
      if (!rig || typeof rig !== 'object') continue;
      const id = rig.id;
      if (typeof id !== 'number' || (id | 0) !== id || id < 0 || id >= MAX_RIGS) continue;
      if (this._tickMark[id] === tick) continue;
      this._tickMark[id] = tick;

      const { x, z, h, heading, width: rawW } = rig;
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(z) ||
        !Number.isFinite(h) ||
        !Number.isFinite(heading) ||
        !Number.isFinite(rawW)
      ) {
        this._seen[id] = this._grounded[id] = this._airborne[id] = 0;
        continue;
      }

      const rigW = clamp(rawW, MIN_RIG_W, MAX_RIG_W);
      const isWater = rig.water ? 1 : 0;
      const fx = Math.sin(heading),
        fz = Math.cos(heading);
      const rx = fz,
        rz = -fx,
        halfW = 0.5 * rigW;
      const lx = x - rx * halfW,
        lz = z - rz * halfW;
      const rwx = x + rx * halfW,
        rwz = z + rz * halfW;

      const wasSeen = this._seen[id] === 1;
      const rigDt = wasSeen ? t - this._rigT[id] : 0;
      const validDt = wasSeen && rigDt > MIN_DT && rigDt <= MAX_GAP;
      const cDist = validDt ? Math.hypot(x - this._px[id], z - this._pz[id]) : 0;
      const cont = validDt && cDist <= MAX_JUMP;

      let vx = rig.vx,
        vz = rig.vz;
      if (!Number.isFinite(vx) || !Number.isFinite(vz)) {
        vx = cont ? (x - this._px[id]) / rigDt : 0;
        vz = cont ? (z - this._pz[id]) / rigDt : 0;
      }
      vx = clamp(vx, -200, 200);
      vz = clamp(vz, -200, 200);
      const speed = Math.hypot(vx, vz);
      const dispSpeed = cont ? cDist / rigDt : 0;

      if (cont) {
        this._landBoost[id] *= Math.exp(-rigDt / 0.25);
        if (this._landBoost[id] < 0.01) this._landBoost[id] = 0;
      } else {
        this._landBoost[id] = this._stress[id] = this._peakAir[id] = 0;
        this._grounded[id] = this._airborne[id] = 0;
      }

      if (h > AIR_H) {
        this._grounded[id] = 0;
        this._airborne[id] = 1;
        if (h > this._peakAir[id]) this._peakAir[id] = h;
        if (cont) this._stress[id] *= Math.exp(-rigDt / 0.14);
      } else {
        if (this._airborne[id] === 1 && cont) {
          this._landBoost[id] = Math.min(1, 0.5 + Math.min(this._peakAir[id], 2) * 0.25);
        }
        this._airborne[id] = 0;
        this._peakAir[id] = 0;

        if (cont) {
          const vLat = Math.abs(vx * rx + vz * rz);
          const slip = clamp((vLat - 0.5) / 3.5, 0, 1) * clamp(speed / 2, 0, 1);
          const brake = clamp(((this._ps[id] - speed) / rigDt - 3.5) / 10, 0, 1);
          const dH = ((((heading - this._ph[id] + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
          const yaw = Math.abs(dH) / rigDt;
          const turn = Math.max(
            clamp((speed * yaw - 3) / 9, 0, 1),
            clamp((yaw - 1.2) / 2.5, 0, 1) * clamp(speed / 3, 0, 1),
          );
          const raw = Math.max(this._landBoost[id], slip, brake, turn);
          const prev = this._stress[id],
            dec = Math.exp(-rigDt / 0.14);
          this._stress[id] = raw >= prev ? raw : prev * dec + raw * (1 - dec);
        }

        const moving = speed >= MIN_SPEED || dispSpeed >= MIN_SPEED;
        if (!cont || this._grounded[id] !== 1 || this._water[id] !== isWater || !moving) {
          this._alx[id] = lx;
          this._alz[id] = lz;
          this._alt[id] = t;
          this._arx[id] = rwx;
          this._arz[id] = rwz;
          this._art[id] = t;
          this._grounded[id] = 1;
        } else {
          const intensity = this._stress[id];
          const rigScale = (rigW - MIN_RIG_W) / (MAX_RIG_W - MIN_RIG_W);
          let life, baseW, deltaW, baseF;
          if (isWater === 1) {
            const wake = Math.max(clamp(speed / 16, 0, 1), intensity);
            life = 1.2 + 0.7 * wake;
            baseW = 0.16 + 0.12 * rigScale + 0.07 * wake;
            deltaW = 0.22 + 0.08 * wake;
            baseF = 0.18 + 0.3 * wake;
          } else {
            life = 4.2 + 1.6 * intensity;
            baseW = 0.15 + 0.15 * rigScale + 0.12 * intensity;
            deltaW = -0.44 * baseW;
            baseF = 0.2 + 0.06 * clamp(speed / 15, 0, 1) + 0.74 * intensity;
          }
          this._spool(
            this._alx,
            this._alz,
            this._alt,
            id,
            lx,
            lz,
            t,
            life,
            baseW,
            deltaW,
            baseF,
            isWater === 1,
          );
          this._spool(
            this._arx,
            this._arz,
            this._art,
            id,
            rwx,
            rwz,
            t,
            life,
            baseW,
            deltaW,
            baseF,
            isWater === 1,
          );
        }
      }

      this._seen[id] = 1;
      this._water[id] = isWater;
      this._rigT[id] = t;
      this._px[id] = x;
      this._pz[id] = z;
      this._ph[id] = heading;
      this._ps[id] = speed;
    }
  }

  sample(t, output) {
    if (!Number.isFinite(t) || typeof output !== 'function') return;
    const cap = this._cap,
      count = this._count;
    if (count === 0) return;
    let i = this._head - count;
    if (i < 0) i += cap;
    for (let k = 0; k < count; k++) {
      const age = t - this._birth[i];
      const life = this._life[i];
      if (age >= 0 && age < life) {
        const u = age / life,
          rem = 1 - u;
        const fade = this._baseF[i] * rem * (0.35 + 0.65 * rem);
        const w = clamp(this._baseW[i] + this._deltaW[i] * u, MIN_SEG_W, MAX_SEG_W);
        output(this._x1[i], this._z1[i], this._x2[i], this._z2[i], w, fade, this._waterBuf[i] === 1);
      }
      if (++i === cap) i = 0;
    }
  }
}
