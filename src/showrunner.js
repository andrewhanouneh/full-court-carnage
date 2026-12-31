const ELLIPSE = new Set([1, 6, 11]);
const M = 3.001,
  P_PAD = 0.651,
  D_PAD = 1.001,
  G_PAD = 1.501,
  MOB_R2 = 3.001 ** 2,
  PLY_R2 = 3.751 ** 2,
  fin = Number.isFinite;
function hashSeed(seed) {
  if (typeof seed === 'string') {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  if (!fin(seed)) return 0x9e3779b9;
  const hi = Math.floor(seed) | 0,
    lo = Math.round((seed - hi) * 1e9) | 0;
  return (Math.imul(hi ^ 0x9e3779b9, 2654435761) ^ Math.imul(lo ^ 0x85ebca6b, 2246822519)) >>> 0;
}
function segDist2(ax, az, bx, bz, cx, cz) {
  const vx = bx - ax,
    vz = bz - az,
    l2 = vx * vx + vz * vz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((cx - ax) * vx + (cz - az) * vz) / l2)) : 0;
  return (ax + vx * t - cx) ** 2 + (az + vz * t - cz) ** 2;
}
function inBounds(x, z, sx, sz, ellipse) {
  if (!fin(x) || !fin(z)) return false;
  const ax = Math.abs(x),
    az = Math.abs(z),
    rx = sx - M,
    rz = sz - M;
  if (!ellipse) return ax <= rx && az <= rz;
  if ((ax * ax) / (rx * rx) + (az * az) / (rz * rz) > 1) return false;
  if (sx === sz) return ax * ax + az * az <= rx * rx;
  const [a, b, px, pz] = sz > sx ? [sz, sx, az, ax] : [sx, sz, ax, az],
    a2 = a * a,
    b2 = b * b;
  if (pz < 1e-9) {
    const e2 = a2 - b2;
    if (px * a >= e2) return a - px >= M;
    const ex = (a2 * px) / e2;
    return (ex - px) ** 2 + b2 * Math.max(0, 1 - (ex * ex) / a2) >= M * M;
  }
  const apx = a * px,
    bpz = b * pz,
    apx2 = apx * apx,
    bpz2 = bpz * bpz;
  let lo = Math.max(bpz - b2, apx - a2),
    hi = 0,
    s = 0.5 * (lo + hi);
  for (let i = 0; i < 12; i++) {
    const da = s + a2,
      db = s + b2,
      g = apx2 / (da * da) + bpz2 / (db * db) - 1;
    if (Math.abs(g) < 1e-9) break;
    if (g > 0) lo = s;
    else hi = s;
    const ns = s - g / (-2 * (apx2 / (da * da * da) + bpz2 / (db * db * db)));
    s = ns > lo && ns < hi ? ns : 0.5 * (lo + hi);
  }
  return ((a2 * px) / (s + a2) - px) ** 2 + ((b2 * pz) / (s + b2) - pz) ** 2 >= M * M;
}
function parseFrame(f) {
  if (!f || typeof f !== 'object') return null;
  const { size, map, time, people, goal, props, danger, mobs, kind, unlocked } = f;
  if (!size || !fin(size.x) || !fin(size.z) || size.x < 12 || size.x > 120 || size.z < 12 || size.z > 120)
    return null;
  if (!Number.isInteger(map) || map < 0 || map > 11 || (time != null && !fin(time)) || !Array.isArray(people))
    return null;
  const alive = [];
  for (let i = 0; i < people.length && alive.length < 8; i++) {
    const p = people[i];
    if (p && fin(p.x) && fin(p.z) && (p.hp === undefined || (fin(p.hp) && p.hp > 0)))
      alive.push({ x: p.x, z: p.z, ride: Boolean(p.ride) });
  }
  if (!alive.length) return null;
  let g = null;
  if (goal != null) {
    if (typeof goal !== 'object' || !fin(goal.x) || !fin(goal.z) || !fin(goal.reach) || goal.reach < 0)
      return null;
    g = { x: goal.x, z: goal.z, r: goal.reach + G_PAD, r2: (goal.reach + G_PAD) ** 2 };
  }
  const discs = (arr, cap, pad) => {
    if (arr == null) return [];
    if (!Array.isArray(arr)) return null;
    const out = [];
    for (let i = 0; i < arr.length && out.length < cap; i++) {
      const o = arr[i];
      if (o && fin(o.x) && fin(o.z) && fin(o.r) && o.r >= 0)
        out.push({ x: o.x, z: o.z, raw: o.r, r: o.r + pad, r2: (o.r + pad) ** 2 });
    }
    return out;
  };
  const bld = discs(props, 96, P_PAD),
    haz = discs(danger, 60, D_PAD);
  if (!bld || !haz || (mobs != null && !Array.isArray(mobs))) return null;
  const mob = [];
  if (mobs)
    for (let i = 0; i < mobs.length && mob.length < 72; i++)
      if (mobs[i] && fin(mobs[i].x) && fin(mobs[i].z)) mob.push({ x: mobs[i].x, z: mobs[i].z });
  if (kind != null && (!Number.isInteger(kind) || kind < 0 || kind > 5)) return null;
  const elig =
    kind != null
      ? [kind]
      : Array.isArray(unlocked)
        ? [...new Set(unlocked.filter((k) => Number.isInteger(k) && k >= 0 && k <= 5))]
        : [];
  return elig.length
    ? { sx: size.x, sz: size.z, ellipse: ELLIPSE.has(map), alive, g, bld, haz, mob, elig }
    : null;
}
function pointClear(x, z, ctx, checkPly) {
  if (!inBounds(x, z, ctx.sx, ctx.sz, ctx.ellipse)) return -1;
  let minC = 8;
  const chk = (ox, oz, r, r2) => {
    const d2 = (x - ox) ** 2 + (z - oz) ** 2;
    if (d2 < r2) return false;
    if (d2 < (r + minC) ** 2) minC = Math.sqrt(d2) - r;
    return true;
  };
  if (ctx.g && !chk(ctx.g.x, ctx.g.z, ctx.g.r, ctx.g.r2)) return -1;
  for (const h of ctx.haz) if (!chk(h.x, h.z, h.r, h.r2)) return -1;
  for (const b of ctx.bld) if (!chk(b.x, b.z, b.r, b.r2)) return -1;
  for (const m of ctx.mob) if (!chk(m.x, m.z, 3.001, MOB_R2)) return -1;
  if (checkPly) for (const p of ctx.alive) if ((x - p.x) ** 2 + (z - p.z) ** 2 < PLY_R2) return -1;
  return minC;
}
function segClear(ax, az, bx, bz, ctx, app) {
  if (!app && ctx.g && segDist2(ax, az, bx, bz, ctx.g.x, ctx.g.z) < ctx.g.r2) return false;
  for (const h of ctx.haz) {
    const r2 = app ? Math.min((h.raw + 0.85) ** 2, (ax - h.x) ** 2 + (az - h.z) ** 2 - 1e-6) : h.r2;
    if (segDist2(ax, az, bx, bz, h.x, h.z) < r2) return false;
  }
  for (const b of ctx.bld) {
    const r2 = app ? Math.min((b.raw + 0.55) ** 2, (ax - b.x) ** 2 + (az - b.z) ** 2 - 1e-6) : b.r2;
    if (segDist2(ax, az, bx, bz, b.x, b.z) < r2) return false;
  }
  return true;
}
function planSingle(anchor, kind, ctx, rng) {
  const isDisco = kind === 4,
    phase = rng() * Math.PI * 2;
  let best = null;
  const evalPt = (x, z) => {
    const c = pointClear(x, z, ctx, true);
    if (c < 0 || !segClear(anchor.x, anchor.z, x, z, ctx, true)) return;
    const d = Math.hypot(x - anchor.x, z - anchor.z);
    if (d < 3.751) return;
    let ms = 0;
    for (const m of ctx.mob) {
      const d2 = (x - m.x) ** 2 + (z - m.z) ** 2;
      if (isDisco) {
        if (d2 >= 16 && d2 <= 121) ms += 1.7 - Math.abs(Math.sqrt(d2) - 6.8) * 0.14;
      } else if (d2 < 30.25) ms -= 0.45;
    }
    const sc =
      (d >= 5 && d <= 12 ? 3.2 - Math.abs(d - 8.2) * 0.12 : 1.5 - Math.abs(d - 8.5) * 0.22) +
      Math.min(c, 5) * 0.45 +
      ms +
      rng() * 0.18;
    if (!best || sc > best.sc) best = { x, z, sc };
  };
  const scan = (rs) => {
    for (const r of rs)
      for (let i = 0; i < 16; i++) {
        const a = phase + (i * Math.PI) / 8;
        evalPt(anchor.x + Math.cos(a) * r, anchor.z + Math.sin(a) * r);
      }
  };
  scan([5.5, 7.6, 9.7, 11.5]);
  if (isDisco && ctx.mob.length) {
    const near = ctx.mob
      .filter((m) => (m.x - anchor.x) ** 2 + (m.z - anchor.z) ** 2 <= 484)
      .map((m) => ({
        m,
        n: ctx.mob.reduce((a, o) => a + ((m.x - o.x) ** 2 + (m.z - o.z) ** 2 <= 49 ? 1 : 0), 0),
      }))
      .sort((a, b) => b.n - a.n);
    for (let i = 0; i < Math.min(6, near.length); i++) {
      const m = near[i].m,
        base = Math.atan2(anchor.z - m.z, anchor.x - m.x);
      for (const [r, da] of [
        [5.6, 0],
        [5.6, 0.7],
        [5.6, -0.7],
        [7.4, 0],
        [7.4, 1.1],
        [7.4, -1.1],
      ]) {
        const px = m.x + Math.cos(base + da) * r,
          pz = m.z + Math.sin(base + da) * r;
        if ((px - anchor.x) ** 2 + (pz - anchor.z) ** 2 <= 182.25) evalPt(px, pz);
      }
    }
  }
  if (!best) scan([4.0, 4.7, 13.2, 15.0]);
  return best ? [{ x: best.x, z: best.z }] : null;
}
function planTriple(anchor, kind, ctx, rng) {
  const phase = rng() * Math.PI * 2,
    isSlalom = kind === 3;
  const getP0 = (rs) => {
    const rays = [];
    for (let i = 0; i < 16; i++) {
      const a = phase + (i * Math.PI) / 8,
        ca = Math.cos(a),
        sa = Math.sin(a);
      let rb = null;
      for (const r of rs) {
        const x = anchor.x + ca * r,
          z = anchor.z + sa * r,
          c = pointClear(x, z, ctx, true);
        if (c < 0 || !segClear(anchor.x, anchor.z, x, z, ctx, true)) continue;
        const sc =
          (r >= 5 && r <= 12 ? 2.5 : 1) + Math.min(c, 5) * 0.4 - Math.abs(r - 8) * 0.1 + rng() * 0.15;
        if (!rb || sc > rb.sc) rb = { x, z, d0: r, h0: a, c, sc };
      }
      if (rb) rays.push(rb);
    }
    return rays.sort((a, b) => b.sc - a.sc).slice(0, 10);
  };
  let p0Use = getP0([5.5, 7.6, 9.7, 11.4]);
  if (p0Use.length < 4) p0Use = p0Use.concat(getP0([4.0, 4.7, 13.2, 15.0])).slice(0, 10);
  if (!p0Use.length) return null;
  const segMob = (ax, az, bx, bz) => {
    let p = 0;
    for (const m of ctx.mob) if (segDist2(ax, az, bx, bz, m.x, m.z) < 6.25) p += 0.8;
    return p;
  };
  const search = (rs, off1, off2) => {
    let best = null;
    for (const p0 of p0Use) {
      const p1s = [];
      for (const da of off1)
        for (const r1 of rs) {
          const a1 = p0.h0 + da,
            x1 = p0.x + Math.cos(a1) * r1,
            z1 = p0.z + Math.sin(a1) * r1,
            cl = pointClear(x1, z1, ctx, false);
          if (cl < 0 || !segClear(p0.x, p0.z, x1, z1, ctx, false)) continue;
          const mp = segMob(p0.x, p0.z, x1, z1);
          p1s.push({
            x: x1,
            z: z1,
            r1,
            h1: a1,
            cl,
            mp,
            sc: Math.min(cl, 4) * 0.45 - Math.abs(da) * 0.35 - mp + rng() * 0.1,
          });
        }
      p1s.sort((a, b) => b.sc - a.sc);
      for (let j = 0; j < Math.min(4, p1s.length); j++) {
        const p1 = p1s[j];
        for (const db of off2)
          for (const r2 of rs) {
            const tot = p0.d0 + p1.r1 + r2;
            if (tot > 33) continue;
            const a2 = p1.h1 + db,
              x2 = p1.x + Math.cos(a2) * r2,
              z2 = p1.z + Math.sin(a2) * r2,
              cl2 = pointClear(x2, z2, ctx, false);
            if (cl2 < 0 || !segClear(p1.x, p1.z, x2, z2, ctx, false)) continue;
            const mp2 = p1.mp + segMob(p1.x, p1.z, x2, z2),
              turnB = isSlalom ? (Math.abs(db) >= 0.3 && Math.abs(db) <= 1 ? 0.8 : 0.2) : -Math.abs(db) * 0.2;
            const sc =
              p0.sc +
              Math.min(p0.c, p1.cl, cl2, 5) * 0.6 +
              turnB -
              Math.max(0, tot - (isSlalom ? 28 : 25)) * 0.4 -
              mp2 +
              rng() * 0.15;
            if (!best || sc > best.sc)
              best = {
                sc,
                route: [
                  { x: p0.x, z: p0.z },
                  { x: p1.x, z: p1.z },
                  { x: x2, z: z2 },
                ],
              };
          }
      }
    }
    return best;
  };
  const rMain = isSlalom ? [6.6, 8.8] : [5.6, 7.8];
  const res =
    search(rMain, [0, 0.5, -0.5, 1, -1, 1.45, -1.45], [0.45, -0.45, 0.85, -0.85, 0, 1.18, -1.18]) ||
    search([5.3, 9.5], [0, 0.6, -0.6, 1.2, -1.2, 1.75, -1.75], [0, 0.5, -0.5, 0.95, -0.95, 1.25, -1.25]);
  return res ? res.route : null;
}
export class Showrunner {
  constructor(seed = 1) {
    this._s = hashSeed(seed);
    this._recent = [];
    this._counts = [0, 0, 0, 0, 0, 0];
    this._seat = 0;
    this._driveSeat = 0;
  }
  _next() {
    let t = (this._s = (this._s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  _pickOrder(elig, ctx) {
    if (elig.length <= 1) return elig;
    const rec = this._recent,
      t1Raw =
        elig.length >= 3
          ? elig.filter((k) => !rec.includes(k))
          : elig.filter((k) => k !== rec[rec.length - 1]);
    const t1 = t1Raw.length ? t1Raw : elig,
      t2 = elig.filter((k) => !t1.includes(k)).sort((a, b) => rec.indexOf(a) - rec.indexOf(b));
    const hasDrv = ctx.alive.some((p) => p.ride),
      mobN = ctx.mob.length,
      minC = Math.min(...t1.map((k) => this._counts[k]));
    return t1
      .map((k) => {
        let w = 1 / (1 + 0.35 * Math.min(4, this._counts[k] - minC));
        if (k === 3) w *= hasDrv ? 4.8 : 0.85;
        if (k === 4) w *= mobN >= 3 ? 2.4 + Math.min(mobN, 12) * 0.22 : mobN > 0 ? 1.5 : 0.7;
        return { k, key: -Math.log(Math.max(1e-9, this._next())) / w };
      })
      .sort((a, b) => a.key - b.key)
      .map((x) => x.k)
      .concat(t2);
  }
  offer(frame) {
    const ctx = parseFrame(frame);
    if (!ctx) return null;
    const n = ctx.alive.length,
      rng = () => this._next(),
      drvs = [];
    for (let i = 0; i < n; i++) if (ctx.alive[i].ride) drvs.push(i);
    for (const k of this._pickOrder(ctx.elig, ctx)) {
      const rot = Array.from({ length: n }, (_, i) => (this._seat + i) % n);
      const idxs =
        k === 3 && drvs.length > 0 && drvs.length < n
          ? [
              ...drvs.slice(this._driveSeat % drvs.length),
              ...drvs.slice(0, this._driveSeat % drvs.length),
              ...rot.filter((i) => !ctx.alive[i].ride),
            ]
          : rot;
      for (const idx of idxs) {
        const route =
          k === 3 || k === 5
            ? planTriple(ctx.alive[idx], k, ctx, rng)
            : planSingle(ctx.alive[idx], k, ctx, rng);
        if (!route) continue;
        this._counts[k]++;
        this._recent.push(k);
        if (this._recent.length > 2) this._recent.shift();
        if (k === 3 && drvs.length > 0 && drvs.length < n && ctx.alive[idx].ride)
          this._driveSeat = (drvs.indexOf(idx) + 1) % drvs.length;
        else this._seat = (idx + 1) % n;
        return { kind: k, route };
      }
    }
    return null;
  }
}
