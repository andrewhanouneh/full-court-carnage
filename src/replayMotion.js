const TAU = Math.PI * 2,
  MAX_DT = 0.36 + 1e-9,
  EPS = 1e-9;
const MAX_STEP = 22,
  MIN_TP = 3,
  MAX_TP_SPEED = 65,
  MAX_BALLISTIC = 12;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function wrapPi(r) {
  let d = (r + Math.PI) % TAU;
  if (d < 0) d += TAU;
  return d - Math.PI;
}

function blendAngle(a0, a1, w) {
  if (!isNum(a0) || !isNum(a1)) return a0;
  const raw = a1 - a0;
  if (!Number.isFinite(raw)) return a0;
  const d = wrapPi(raw);
  if (Math.abs(d) <= EPS) return a0;
  const res = wrapPi(a0 + d * w);
  return Number.isFinite(res) ? res : a0;
}

function hermiteMonotone(p0, p1, v0, v1, u, dt) {
  if (!isNum(p0) || !isNum(p1)) return p0;
  const dp = p1 - p0;
  if (!Number.isFinite(dp) || Math.abs(dp) <= EPS) return p0;
  let a = isNum(v0) ? (v0 * dt) / dp : 1;
  let b = isNum(v1) ? (v1 * dt) / dp : 1;
  if (!(a > 0)) a = 0;
  if (!(b > 0)) b = 0;
  if (a > 1e6 || b > 1e6) {
    const hi = a > b ? a : b;
    if (Number.isFinite(hi)) {
      a = (a / hi) * 3;
      b = (b / hi) * 3;
    } else {
      a = Number.isFinite(a) ? 0 : 3;
      b = Number.isFinite(b) ? 0 : 3;
    }
  }
  const r2 = a * a + b * b;
  if (r2 > 9) {
    const s = 3 / Math.sqrt(r2);
    a *= s;
    b *= s;
  }
  const f = u * (a + u * (3 - 2 * a - b + u * (a + b - 2)));
  return p0 + dp * (f < 0 ? 0 : f > 1 ? 1 : f);
}

function blendHeight(h0, h1, v0, v1, u, dt) {
  if (!isNum(h0) || !isNum(h1)) return h0;
  const dh = h1 - h0;
  if (!Number.isFinite(dh)) return h0;
  if (isNum(v0) && isNum(v1) && v0 > 0.2 && v1 < -0.2) {
    const g = (v0 - v1) / dt;
    if (g >= 1 && g <= 80) {
      const dhPred = 0.5 * (v0 + v1) * dt;
      if (Math.abs(dh - dhPred) <= Math.max(1.2, 0.5 * (v0 - v1) * dt)) {
        const m0 = Math.min(v0 * dt, MAX_BALLISTIC);
        const m1 = Math.max(v1 * dt, -MAX_BALLISTIC);
        const u2 = u * u,
          u3 = u2 * u;
        const h = h0 + (3 * u2 - 2 * u3) * dh + (u3 - 2 * u2 + u) * m0 + (u3 - u2) * m1;
        return Number.isFinite(h) ? h : h0;
      }
    }
  }
  return hermiteMonotone(h0, h1, v0, v1, u, dt);
}

function blendTriplet(aT, bT, w) {
  if (!Array.isArray(aT) || !Array.isArray(bT) || aT.length !== 3 || bT.length !== 3) return aT;
  let out = null;
  for (let i = 0; i < 3; i++) {
    const a = aT[i],
      b = bT[i],
      d = b - a;
    if (isNum(a) && isNum(b) && Number.isFinite(d) && Math.abs(d) > EPS) {
      if (!out) out = [aT[0], aT[1], aT[2]];
      out[i] = a + d * w;
    }
  }
  return out || aT;
}

function blendRig(aRig, bRig, u) {
  if (!aRig || !bRig || aRig === bRig || typeof aRig !== 'object' || typeof bRig !== 'object') return aRig;
  if (aRig.rev === undefined || aRig.rev === null || aRig.rev !== bRig.rev) return aRig;
  const e = u * u * (3 - 2 * u);
  const heading = blendAngle(aRig.heading, bRig.heading, e);
  const tilt = blendTriplet(aRig.tilt, bRig.tilt, e);
  if (heading === aRig.heading && tilt === aRig.tilt) return aRig;
  const out = { ...aRig };
  if (heading !== aRig.heading) out.heading = heading;
  if (tilt !== aRig.tilt) out.tilt = tilt;
  return out;
}

function hasDiscontinuity(aa, ba, dt) {
  if (
    (aa.ghost || false) !== (ba.ghost || false) ||
    (aa.ride ?? null) !== (ba.ride ?? null) ||
    (aa.seat ?? null) !== (ba.seat ?? null) ||
    Boolean(aa.left) !== Boolean(ba.left)
  )
    return true;
  const dx = isNum(aa.x) && isNum(ba.x) ? ba.x - aa.x : 0;
  const dz = isNum(aa.z) && isNum(ba.z) ? ba.z - aa.z : 0;
  const dh = isNum(aa.h) && isNum(ba.h) ? ba.h - aa.h : 0;
  const hd = Math.hypot(dx, dz),
    td = Math.hypot(hd, dh);
  if (!Number.isFinite(td) || td > MAX_STEP) return true;
  if (td > MIN_TP && td / dt > MAX_TP_SPEED) return true;
  if (Math.abs(dh) > Math.max(6, 50 * dt)) return true;
  if (isNum(aa.vx) && isNum(ba.vx) && isNum(aa.vz) && isNum(ba.vz)) {
    const vm = Math.max(Math.hypot(aa.vx, aa.vz), Math.hypot(ba.vx, ba.vz));
    if (hd > 4 && hd / dt > Math.max(vm * 3 + 18, 32)) return true;
  }
  return false;
}

function blendActor(aa, ba, u, dt) {
  if (!aa || !ba || aa === ba || typeof aa !== 'object' || typeof ba !== 'object') return aa;
  if ((aa.id !== undefined || ba.id !== undefined) && (!isNum(aa.id) || aa.id !== ba.id)) return aa;
  if (hasDiscontinuity(aa, ba, dt)) return aa;
  const x = hermiteMonotone(aa.x, ba.x, aa.vx, ba.vx, u, dt);
  const z = hermiteMonotone(aa.z, ba.z, aa.vz, ba.vz, u, dt);
  const h = blendHeight(aa.h, ba.h, aa.v, ba.v, u, dt);
  const face = blendAngle(aa.face, ba.face, u);
  const angle = blendAngle(aa.angle, ba.angle, u);
  const rig = blendRig(aa.rig, ba.rig, u);
  if (x === aa.x && z === aa.z && h === aa.h && face === aa.face && angle === aa.angle && rig === aa.rig)
    return aa;
  const out = { ...aa };
  if (x !== aa.x) out.x = x;
  if (z !== aa.z) out.z = z;
  if (h !== aa.h) out.h = h;
  if (face !== aa.face) out.face = face;
  if (angle !== aa.angle) out.angle = angle;
  if (rig !== aa.rig) out.rig = rig;
  return out;
}

function indexById(items) {
  const map = new Map();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item && typeof item === 'object' && isNum(item.id) && !map.has(item.id)) map.set(item.id, item);
  }
  return map;
}

function blendCrew(aCrew, bCrew, u, dt) {
  if (!aCrew || !bCrew || aCrew === bCrew || typeof aCrew !== 'object' || typeof bCrew !== 'object')
    return aCrew;
  const keys = Object.keys(aCrew);
  let bById = null,
    out = null;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i],
      aa = aCrew[k];
    if (!aa || typeof aa !== 'object') continue;
    let ba = Object.hasOwn(bCrew, k) ? bCrew[k] : undefined;
    if (isNum(aa.id)) {
      if (!ba || typeof ba !== 'object' || ba.id !== aa.id) {
        if (!bById) bById = indexById(Object.values(bCrew));
        ba = bById.get(aa.id);
      }
    } else if (!ba || typeof ba !== 'object' || isNum(ba.id)) continue;
    if (!ba) continue;
    const next = blendActor(aa, ba, u, dt);
    if (next !== aa) {
      if (!out) out = { ...aCrew };
      out[k] = next;
    }
  }
  return out || aCrew;
}

function blendList(aList, bList, u, dt) {
  if (!Array.isArray(aList) || !Array.isArray(bList) || aList === bList || !aList.length || !bList.length)
    return aList;
  let bById = null,
    out = null;
  for (let i = 0; i < aList.length; i++) {
    const aa = aList[i];
    if (!aa || typeof aa !== 'object' || !isNum(aa.id)) continue;
    let ba = i < bList.length ? bList[i] : undefined;
    if (!ba || typeof ba !== 'object' || ba.id !== aa.id) {
      if (!bById) bById = indexById(bList);
      ba = bById.get(aa.id);
    }
    if (!ba) continue;
    const next = blendActor(aa, ba, u, dt);
    if (next !== aa) {
      if (!out) out = aList.slice();
      out[i] = next;
    }
  }
  return out || aList;
}

export function inBetween(a, b, time) {
  if (!a || !a.q) return b && b.q ? b.q : null;
  const aq = a.q;
  if (!b || !b.q) return aq;
  const bq = b.q;
  if (Number.isNaN(time) || !isNum(a.t) || !isNum(b.t)) return aq;
  const dt = b.t - a.t;
  if (dt < 0 || time <= a.t) return aq;
  if (time >= b.t) return bq;
  if (dt > MAX_DT || aq.mode !== bq.mode || aq.round !== bq.round || aq.map !== bq.map) return aq;
  const u = (time - a.t) / dt;
  if (!(u > 0)) return aq;
  if (u >= 1) return bq;
  const crew = blendCrew(aq.crew, bq.crew, u, dt);
  const mobs = blendList(aq.mobs, bq.mobs, u, dt);
  const boss = blendActor(aq.boss, bq.boss, u, dt);
  const scrap = blendList(aq.scrap, bq.scrap, u, dt);
  if (crew === aq.crew && mobs === aq.mobs && boss === aq.boss && scrap === aq.scrap) return aq;
  const out = { ...aq };
  if (crew !== aq.crew) out.crew = crew;
  if (mobs !== aq.mobs) out.mobs = mobs;
  if (boss !== aq.boss) out.boss = boss;
  if (scrap !== aq.scrap) out.scrap = scrap;
  return out;
}
