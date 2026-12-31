const RIM_X = 0,
  RIM_Z = -13.2,
  PASS_SPEED = 14;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const fin = (v) => (Number.isFinite(v) ? v : 0);
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export class PassingLanes {
  constructor(seed = 1) {
    const s = Number.isFinite(Number(seed)) ? Number(seed) | 0 : 1;
    this._seed = s ^ 0x9e3779b9;
    this._dp = new Float64Array(256);
    this._prev = new Int8Array(256);
    this._assign = new Int8Array(8);
    this._mem = new Map();
    this._reset();
  }
  _reset() {
    this._t = this._lastBallT = this._handoffT = -Infinity;
    this._lastHolderId = this._prevHolderId = this._lastOutletId = null;
    this._weakSide = 1;
    this._mem.clear();
  }
  _hash(a, b) {
    let h = (this._seed ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  _pressure(h, defs, nDefs) {
    let sum = 0;
    for (let i = 0; i < nDefs; i++) {
      const d = defs[i];
      if (!d) continue;
      const dx = fin(d.x) - h.x,
        dz = fin(d.z) - h.z,
        r = Math.hypot(dx, dz);
      if (r >= 6.5) continue;
      const rvx = clamp(fin(d.vx), -12, 12) - h.vx,
        rvz = clamp(fin(d.vz), -12, 12) - h.vz;
      const eff = Math.max(0, r - (r > 1e-4 ? clamp(-(dx * rvx + dz * rvz) / r, 0, 7) : 0) * 0.25);
      if (eff < 5.8) sum += Math.pow(clamp((5.8 - eff) / 4.8, 0, 1.15), 1.35);
    }
    if (sum <= 0) return 0;
    const wall = (Math.abs(h.x) > 7.5 ? 0.08 : 0) + (Math.abs(h.z) > 13.5 ? 0.08 : 0);
    return clamp(1 - Math.exp(-1.75 * (sum + wall)), 0, 1);
  }
  _laneOpen(hx, hz, tx, tz, defs, nDefs) {
    const px = tx - hx,
      pz = tz - hz,
      len = Math.hypot(px, pz);
    if (len < 1e-4) return 0;
    const flight = len / PASS_SPEED,
      bvx = px / flight,
      bvz = pz / flight;
    let open = 1;
    for (let i = 0; i < nDefs; i++) {
      const d = defs[i];
      if (!d) continue;
      const dx = fin(d.x),
        dz = fin(d.z),
        dvx = clamp(fin(d.vx), -10, 10),
        dvz = clamp(fin(d.vz), -10, 10);
      const rx0 = dx - hx,
        rz0 = dz - hz,
        proj = (rx0 * px + rz0 * pz) / len;
      const u = clamp(proj / len, 0, 1),
        perp0 = Math.hypot(rx0 - px * u, rz0 - pz * u);
      if (proj > 0.25 && proj < len - 0.25 && perp0 < 0.82) return 0;
      let risk = proj > 0.15 && proj < len - 0.15 && perp0 < 2.05 ? Math.pow((2.05 - perp0) / 1.23, 1.5) : 0;
      const rvx = dvx - bvx,
        rvz = dvz - bvz,
        rv2 = rvx * rvx + rvz * rvz;
      const s = rv2 > 1e-6 ? clamp(-(rx0 * rvx + rz0 * rvz) / rv2, 0, flight) : 0;
      if (s > 0.015) {
        const dMin = Math.hypot(rx0 + rvx * s, rz0 + rvz * s),
          br = Math.min(1.65, 0.7 + 1.25 * s);
        if (dMin <= br) return 0;
        if (dMin < br + 1.3) risk = Math.max(risk, Math.pow((br + 1.3 - dMin) / 1.3, 1.5));
      }
      const dEnd = Math.hypot(dx + dvx * flight - tx, dz + dvz * flight - tz);
      if (dEnd < 0.75) return 0;
      if (dEnd < 2.0) risk = Math.max(risk, Math.pow((2.0 - dEnd) / 1.25, 1.4) * 0.82);
      open *= 1 - clamp(risk, 0, 1);
      if (open < 0.05) return 0;
    }
    return clamp(open, 0, 1);
  }
  _fade(x, z, defs, nDefs) {
    let rx = 0,
      rz = 0;
    for (let i = 0; i < nDefs; i++) {
      const d = defs[i];
      if (!d) continue;
      const dx = x - fin(d.x),
        dz = z - fin(d.z),
        r = Math.hypot(dx, dz);
      if (r < 4.8 && r > 1e-4) {
        const w = (4.8 - r) / 4.8;
        rx += (dx / r) * w;
        rz += (dz / r) * w;
      }
    }
    const rm = Math.hypot(rx, rz);
    if (rm > 1e-4) {
      const k = Math.min(2.4, rm * 2.1) / rm;
      x += rx * k;
      z += rz * k;
    }
    const drx = x - RIM_X,
      drz = z - RIM_Z,
      dr = Math.hypot(drx, drz);
    if (dr < 6.5 && dr > 1e-4) {
      x = RIM_X + (drx / dr) * 6.5;
      z = RIM_Z + (drz / dr) * 6.5;
    }
    return { x: clamp(x, -8.8, 8.8), z: clamp(z, -15.4, 14.2) };
  }
  _score(b, sl, mem, idx) {
    const r = b.role,
      w = r === 0 || r >= 5;
    const rw =
      sl.job === 'crash'
        ? r === 4
          ? 5.6
          : w
            ? 1
            : -1
        : sl.job === 'corner'
          ? r === 2
            ? 6.0
            : w
              ? 2
              : 0
          : sl.job === 'safety'
            ? r === 3
              ? 4.8
              : r === 1
                ? 4.2
                : r === 2
                  ? 0.8
                  : 0
            : sl.job === 'screen'
              ? r === 1
                ? 3.8
                : r === 3
                  ? 3.6
                  : r === 4
                    ? 3.2
                    : 0.8
              : w
                ? 3.4
                : r === 1
                  ? 2.5
                  : r === 2
                    ? 1.4
                    : 0.6;
    const cont = mem ? (mem.key === sl.key ? 3.6 : mem.job === sl.job ? 2.2 : 0) : 0;
    return rw + cont - 0.18 * dist(b.x, b.z, sl.x, sl.z) + 1e-4 * this._hash(b.id, idx);
  }
  _outlet(h, members, defs, nDefs, pressure, t) {
    let bestId = null,
      bestSc = -Infinity,
      bestLane = 0;
    const since = Math.max(h.held, Math.max(0, t - this._handoffT));
    const ping = this._prevHolderId !== null ? clamp(1 - since / 1.8, 0, 1) : 0;
    for (let i = 0; i < members.length; i++) {
      const p = members[i];
      if (p.id === h.id) continue;
      const d0 = dist(h.x, h.z, p.x, p.z);
      if (d0 < 2.2 || d0 > 13) continue;
      const lt = Math.min(d0 / PASS_SPEED, 0.55);
      const tx = clamp(p.x + p.vx * lt, -9.5, 9.5),
        tz = clamp(p.z + p.vz * lt, -16.5, 16.5);
      const lane = this._laneOpen(h.x, h.z, tx, tz, defs, nDefs);
      if (lane < 0.22) continue;
      const adv = (h.z - p.z) / d0,
        dir = adv >= -0.2 ? 0.24 * (adv + 0.2) : 0.26 * adv;
      const rim = clamp((18 - dist(p.x, p.z, RIM_X, RIM_Z)) / 24, 0, 0.16);
      const pen = p.id === this._prevHolderId && ping > 0 ? (p.bot ? 0.58 : 0.18) * ping : 0;
      const sc =
        lane * 1.15 +
        (p.bot ? 0 : 0.54 * lane) +
        dir -
        0.015 * Math.abs(d0 - 6.5) +
        rim +
        (pressure > 0.55 && d0 <= 7.5 ? 0.12 : 0) +
        (p.id === this._lastOutletId ? 0.05 : 0) -
        pen +
        1e-4 * this._hash(p.id, 77);
      if (sc > bestSc) {
        bestSc = sc;
        bestId = p.id;
        bestLane = lane;
      }
    }
    return { outlet: bestId, lane: bestId === null ? 0 : bestLane };
  }
  _separate(pts) {
    const n = pts.length,
      minD = 1.64;
    for (let i = 0; i < n; i++) {
      pts[i].x = clamp(pts[i].x, -9, 9);
      pts[i].z = clamp(pts[i].z, -16, 16);
    }
    for (let it = 0; it < 20; it++) {
      let moved = false;
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          let dx = pts[j].x - pts[i].x,
            dz = pts[j].z - pts[i].z,
            d = Math.hypot(dx, dz);
          if (d >= minD) continue;
          moved = true;
          if (d < 1e-5) {
            const a = (this._hash(pts[i].id, pts[j].id) + it * 0.37) * 6.2831853;
            dx = Math.cos(a);
            dz = Math.sin(a);
            d = 1;
          }
          const k = ((minD - d) * 0.55) / d;
          pts[i].x = clamp(pts[i].x - dx * k, -9, 9);
          pts[i].z = clamp(pts[i].z - dz * k, -16, 16);
          pts[j].x = clamp(pts[j].x + dx * k, -9, 9);
          pts[j].z = clamp(pts[j].z + dz * k, -16, 16);
        }
      if (!moved) break;
    }
    for (let i = 1; i < n; i++) {
      let ok = true;
      for (let j = 0; j < i; j++)
        if (dist(pts[i].x, pts[i].z, pts[j].x, pts[j].z) < 1.61) {
          ok = false;
          break;
        }
      if (ok) continue;
      for (let r = 1.8; r <= 12 && !ok; r += 1.2)
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16 + this._hash(pts[i].id, a) * 0.05) * 6.2831853;
          const cx = clamp(pts[i].x + Math.cos(ang) * r, -9, 9),
            cz = clamp(pts[i].z + Math.sin(ang) * r, -16, 16);
          let clr = true;
          for (let j = 0; j < i; j++)
            if (dist(cx, cz, pts[j].x, pts[j].z) < 1.65) {
              clr = false;
              break;
            }
          if (clr) {
            pts[i].x = cx;
            pts[i].z = cz;
            ok = true;
            break;
          }
        }
    }
  }
  plan(t, holder, team, defenders) {
    const now = fin(t),
      rawDt = now - this._t;
    if (!Number.isFinite(t) || rawDt < 0 || rawDt > 2.5) this._reset();
    const dt = this._t === -Infinity ? 0.25 : clamp(rawDt, 0, 1);
    this._t = now;
    if (!holder) {
      this._lastHolderId = this._prevHolderId = this._lastOutletId = null;
      this._mem.clear();
      return { jobs: new Map(), outlet: null, pressure: 0, lane: 0 };
    }
    const h = {
      id: holder.id,
      x: clamp(fin(holder.x), -10, 10),
      z: clamp(fin(holder.z), -17, 17),
      vx: clamp(fin(holder.vx), -12, 12),
      vz: clamp(fin(holder.vz), -12, 12),
      bot: Boolean(holder.bot),
      held: Math.max(0, fin(holder.held)),
    };
    if (this._lastHolderId !== null && this._lastHolderId !== h.id) {
      this._prevHolderId = now - this._lastBallT <= 1.5 ? this._lastHolderId : null;
      this._handoffT = now;
      this._lastOutletId = null;
    }
    this._lastHolderId = h.id;
    this._lastBallT = now;
    const rawT = Array.isArray(team) ? team : [],
      defs = Array.isArray(defenders) ? defenders : [];
    const nDefs = Math.min(defs.length, 36),
      members = [],
      bots = [];
    let totalBots = h.bot ? 1 : 0;
    for (let i = 0; i < rawT.length && members.length < 8; i++) {
      const m = rawT[i];
      if (!m || members.some((q) => q.id === m.id)) continue;
      const p = {
        id: m.id,
        x: clamp(fin(m.x), -10, 10),
        z: clamp(fin(m.z), -17, 17),
        vx: clamp(fin(m.vx), -12, 12),
        vz: clamp(fin(m.vz), -12, 12),
        bot: Boolean(m.bot),
        role: clamp(fin(m.role) | 0, 0, 7),
      };
      members.push(p);
      if (p.id !== h.id && p.bot && bots.length < 8) {
        bots.push(p);
        totalBots++;
      }
    }
    const pressure = this._pressure(h, defs, nDefs);
    const { outlet, lane } = this._outlet(h, members, defs, nDefs, pressure, now);
    this._lastOutletId = outlet;
    const jobs = new Map(),
      N = bots.length;
    if (N === 0) {
      this._mem.clear();
      return { jobs, outlet, pressure, lane };
    }
    if (h.x > 1.2) this._weakSide = -1;
    else if (h.x < -1.2) this._weakSide = 1;
    const ws = this._weakSide,
      ss = -ws,
      hasShooter = bots.some((b) => b.role === 2);
    const pinned = h.z > 7.5 && (pressure > 0.2 || h.z > 10.5 || Math.abs(h.x) > 5.5);
    let nd = null,
      ndR = 5.5;
    for (let i = 0; i < nDefs; i++) {
      const d = defs[i];
      if (!d) continue;
      const r = dist(h.x, h.z, fin(d.x), fin(d.z));
      if (r < ndR) {
        ndR = r;
        nd = d;
      }
    }
    const scX = pinned ? h.x + (h.x >= 0 ? -2.7 : 2.7) : h.x + ws * 2.5,
      scZ = pinned ? h.z - 2.7 : h.z + (h.z < -7 ? 2.4 : -1.8);
    const sx = clamp(nd && pinned ? scX * 0.72 + (h.x + (fin(nd.x) - h.x) * 0.8) * 0.28 : scX, -8.4, 8.4);
    const sz = clamp(nd && pinned ? scZ * 0.72 + (h.z + (fin(nd.z) - h.z) * 0.8) * 0.28 : scZ, -15, 15);
    const c1 = this._fade(
      ws * 8.0,
      h.z > 6 ? clamp(h.z - 8.5, -12.5, 2) : clamp(Math.min(h.z - 2.5, -9.2), -14.6, -5),
      defs,
      nDefs,
    );
    const c2 = this._fade(ss * 7.8, clamp(Math.min(h.z - 1.5, -6.5), -14.4, 5), defs, nDefs);
    const slots = [
      {
        key: 'crash',
        job: 'crash',
        x: clamp(ws * (2.4 + 0.14 * Math.abs(h.x)), -4.5, 4.5),
        z: clamp(-12.1 + Math.max(0, h.z) * 0.1, -12.6, -10.5),
      },
    ];
    if (totalBots >= 4 && N >= 3)
      slots.push({
        key: 'safety',
        job: 'safety',
        x: clamp(-h.x * 0.4, -4.5, 4.5),
        z: clamp(Math.max(h.z + 5.8, -1.5), -1.5, 14.8),
      });
    if ((pinned || (N >= 3 && pressure > 0.52) || N >= 5) && slots.length < N)
      slots.push({ key: 'screen', job: 'screen', x: sx, z: sz });
    if (hasShooter && slots.length < N) slots.push({ key: 'corner1', job: 'corner', x: c1.x, z: c1.z });
    if (slots.length < N)
      slots.push({
        key: 'cut1',
        job: 'cut',
        x: clamp(ss * 5.8 - h.x * 0.15, -8.2, 8.2),
        z: clamp(h.z - 2.4, -9.8, 5.5),
      });
    if (!hasShooter && slots.length < N) slots.push({ key: 'corner1', job: 'corner', x: c1.x, z: c1.z });
    if (slots.length < N) slots.push({ key: 'corner2', job: 'corner', x: c2.x, z: c2.z });
    if (slots.length < N)
      slots.push({ key: 'cut2', job: 'cut', x: clamp(ws * 4.8, -8.2, 8.2), z: clamp(h.z - 1.8, -10.5, 7.5) });
    if (slots.length < N)
      slots.push({
        key: 'cut3',
        job: 'cut',
        x: clamp(-h.x * 0.25, -4.5, 4.5),
        z: clamp(Math.max(h.z - 5, -7.8), -10.5, 4.5),
      });
    const size = 1 << N,
      dp = this._dp,
      prev = this._prev,
      asgn = this._assign;
    dp.fill(-1e9, 0, size);
    dp[0] = 0;
    for (let m = 0; m < size - 1; m++) {
      const base = dp[m];
      if (base <= -1e8) continue;
      let k = 0,
        x = m;
      while (x) {
        x &= x - 1;
        k++;
      }
      const b = bots[k],
        mem = this._mem.get(b.id);
      for (let s = 0; s < N; s++) {
        if (m & (1 << s)) continue;
        const sc = base + this._score(b, slots[s], mem, s),
          nm = m | (1 << s);
        if (sc > dp[nm]) {
          dp[nm] = sc;
          prev[nm] = s;
        }
      }
    }
    for (let k = N - 1, mask = size - 1; k >= 0; k--) {
      asgn[k] = prev[mask];
      mask ^= 1 << asgn[k];
    }
    const pts = [],
      nextMem = new Map();
    for (let k = 0; k < N; k++) {
      const b = bots[k],
        sl = slots[asgn[k]],
        mem = this._mem.get(b.id);
      let job = sl.job,
        tx = sl.x,
        tz = sl.z,
        bdUntil = 0;
      if (sl.job === 'cut' || (sl.job === 'corner' && b.role !== 2)) {
        const openB = this._laneOpen(h.x, h.z, b.x, b.z, defs, nDefs);
        let nearD = null,
          nearR = 3.5;
        for (let i = 0; i < nDefs; i++) {
          const d = defs[i];
          if (!d) continue;
          const dx = fin(d.x),
            dz = fin(d.z),
            r = dist(b.x, b.z, dx, dz);
          if (r < nearR && (dx - b.x) * (h.x - b.x) + (dz - b.z) * (h.z - b.z) > 0) {
            nearR = r;
            nearD = d;
          }
        }
        const scr = openB < 0.45 || nearD !== null;
        if (scr || (mem && mem.bdUntil > now)) {
          job = 'cut';
          bdUntil = scr ? now + 0.75 : mem.bdUntil;
          const rx = RIM_X - b.x,
            rz = RIM_Z - b.z,
            rl = Math.hypot(rx, rz) || 1;
          const sd = nearD ? (b.x >= fin(nearD.x) ? 1 : -1) : b.x >= 0 ? 1 : -1;
          tx = clamp(b.x + (rx / rl) * 5.2 + sd * 1.4, -8.2, 8.2);
          tz = clamp(Math.max(RIM_Z + 1.4, b.z + (rz / rl) * 5.6), -14.8, 12);
        }
      }
      if (mem) {
        const same = mem.job === job && mem.bdUntil > now === bdUntil > now;
        const a = 1 - Math.exp(-(same ? 3.6 : 6.5) * Math.max(dt, 0.05));
        tx = mem.x + (tx - mem.x) * a;
        tz = mem.z + (tz - mem.z) * a;
      }
      pts.push({ id: b.id, key: sl.key, job, x: tx, z: tz, bdUntil });
    }
    this._separate(pts);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      jobs.set(p.id, { x: p.x, z: p.z, job: p.job });
      nextMem.set(p.id, { key: p.key, job: p.job, x: p.x, z: p.z, bdUntil: p.bdUntil });
    }
    this._mem = nextMem;
    return { jobs, outlet, pressure, lane };
  }
}
