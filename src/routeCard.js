const ELLIPSE_MAPS = new Set([1, 6, 11]);
const SPHERE_MAP = 3;
const SPHERE_SCALE = 0.78;
const MIN_DIST = 6;
const MAX_DT = 0.12;
const MAX_STEP_MIN = 1.4;
const TELEPORT_SPEED = 70;
const TAU = Math.PI * 2;
const fin = Number.isFinite;
const asList = (v) => (Array.isArray(v) ? v : []);

function makeRng(seed) {
  let h = 0x811c9dc5;
  if (typeof seed === 'string') {
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  } else {
    const n = Number(seed);
    h ^= fin(n) ? Math.imul(n | 0, 0x9e3779b1) ^ (Math.floor((n % 1) * 4294967296) | 0) : 0x6d2b79f5;
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  let a = (h ^ (h >>> 16)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function edgeClearance(x, z, map, sx, sz) {
  if (map === SPHERE_MAP || ELLIPSE_MAPS.has(map)) {
    const lx = map === SPHERE_MAP ? sx * SPHERE_SCALE : sx;
    const lz = map === SPHERE_MAP ? sz * SPHERE_SCALE : sz;
    const e = Math.hypot(x / lx, z / lz);
    if (e >= 1) return -1;
    const g = Math.hypot(x / (lx * lx), z / (lz * lz));
    const de = g > 1e-9 ? ((1 - e) * e) / g : Math.min(lx, lz);
    return map === SPHERE_MAP ? de : Math.min(de, sx - Math.abs(x), sz - Math.abs(z));
  }
  return Math.min(sx - Math.abs(x), sz - Math.abs(z));
}

function linePenalty(ox, oz, dx, dz, len2, arr, stride, pad, weight) {
  let pen = 0;
  for (let i = 0; i < arr.length; i += stride) {
    const ux = arr[i] - ox,
      uz = arr[i + 1] - oz;
    const t = (ux * dx + uz * dz) / len2;
    if (t <= 0.05 || t >= 0.95) continue;
    const cx = t * dx - ux,
      cz = t * dz - uz;
    const corr = (stride === 3 ? arr[i + 2] : 0) + pad;
    const d2 = cx * cx + cz * cz;
    if (d2 < corr * corr) pen += weight * (1 - Math.sqrt(d2) / corr);
  }
  return pen;
}

export function routeCard(q, origin, previous, seed) {
  if (!q || !q.size || !origin) return null;
  const { x: sx, z: sz } = q.size;
  const { x: ox, z: oz } = origin;
  if (!fin(sx) || !fin(sz) || sx <= 4 || sz <= 4 || !fin(ox) || !fin(oz)) return null;

  const map = q.map;
  const isSphere = map === SPHERE_MAP;
  const isEllipse = ELLIPSE_MAPS.has(map);
  const minDim = Math.min(sx, sz);
  const hardEdge = isSphere ? 0 : Math.min(2.0, minDim * 0.14);
  const softEdge = isSphere ? Math.min(1.0, minDim * SPHERE_SCALE * 0.08) : Math.min(3.8, minDim * 0.22);
  const bx = isSphere ? sx * SPHERE_SCALE : Math.max(1, sx - hardEdge);
  const bz = isSphere ? sz * SPHERE_SCALE : Math.max(1, sz - hardEdge);

  const pits = [],
    hazards = [],
    props = [],
    mobs = [];
  for (const o of asList(q.pits))
    if (o && fin(o.x) && fin(o.z)) pits.push(o.x, o.z, fin(o.r) && o.r > 0 ? o.r : 0);
  for (const o of asList(q.hazards))
    if (o && fin(o.x) && fin(o.z)) hazards.push(o.x, o.z, fin(o.r) && o.r > 0 ? o.r : 0);
  for (const p of asList(q.props))
    if (p && p.life > 0 && fin(p.x) && fin(p.z)) props.push(p.x, p.z, p.base ? 2.6 : p.mini ? 1.1 : 1.8);
  for (const m of asList(q.mobs)) if (m && m.hp > 0 && fin(m.x) && fin(m.z)) mobs.push(m.x, m.z);

  const hasPrev = Boolean(previous && fin(previous.x) && fin(previous.z));
  const prevX = hasPrev ? previous.x : 0,
    prevZ = hasPrev ? previous.z : 0;
  const rng = makeRng(seed);
  let fx = 1,
    fz = 0,
    fwdAngle = rng() * TAU,
    hasFwd = false,
    hasInward = false;
  const pd = hasPrev ? Math.hypot(ox - prevX, oz - prevZ) : 0;
  if (pd > 0.05) {
    fx = (ox - prevX) / pd;
    fz = (oz - prevZ) / pd;
    fwdAngle = Math.atan2(fz, fx);
    hasFwd = true;
  } else {
    const od = Math.hypot(ox, oz);
    if (od > 1.5) {
      fx = -ox / od;
      fz = -oz / od;
      fwdAngle = Math.atan2(fz, fx);
      hasInward = true;
    }
  }

  let bestStrict = null,
    bestFallback = null;
  const evalPt = (x, z) => {
    const ec = edgeClearance(x, z, map, sx, sz);
    if (ec < hardEdge) return;
    const dx = x - ox,
      dz = z - oz,
      dO2 = dx * dx + dz * dz;
    if (dO2 < MIN_DIST * MIN_DIST) return;
    let dP = 0;
    if (hasPrev) {
      const dP2 = (x - prevX) ** 2 + (z - prevZ) ** 2;
      if (dP2 < MIN_DIST * MIN_DIST) return;
      dP = Math.sqrt(dP2);
    }
    let strict = ec >= softEdge && (!hasPrev || dP >= 8);
    let cost = 0;
    const scan = (arr, stride, hp, sp, cp, w) => {
      for (let i = 0; i < arr.length; i += stride) {
        const r = stride === 3 ? arr[i + 2] : 0;
        const d2 = (x - arr[i]) ** 2 + (z - arr[i + 1]) ** 2;
        if (d2 < (r + hp) ** 2) return false;
        if (d2 < (r + sp) ** 2) strict = false;
        const c = r + cp;
        if (d2 < c * c) cost += w * (1 - Math.sqrt(d2) / c);
      }
      return true;
    };
    if (!scan(pits, 3, 1.5, 2.5, 4.0, 4.5)) return;
    if (!scan(hazards, 3, 0.7, 2.0, 3.5, 3.5)) return;
    if (!scan(props, 3, 0.5, 1.4, 2.6, 2.2)) return;
    if (!scan(mobs, 2, 1.5, 3.5, 5.5, 2.5)) return;
    if (bestStrict && !strict) return;

    const dO = Math.sqrt(dO2);
    cost += dO < 10 ? ((10 - dO) / 4) * 3.0 : dO > 18 ? ((dO - 18) / 8) * 2.2 : Math.abs(dO - 14) * 0.02;
    const dot = (dx * fx + dz * fz) / dO;
    if (hasFwd) cost += dot >= 0.35 ? (1 - dot) * 0.8 : 0.52 + (0.35 - dot) * 2.6;
    else if (hasInward) cost += (1 - dot) * 0.35;
    if (hasPrev && dP < 12) cost += ((12 - dP) / 6) * 2.5;
    const ep = softEdge + 1.2;
    if (ec < ep) cost += ((ep - ec) / ep) * 2.0;
    cost += linePenalty(ox, oz, dx, dz, dO2, pits, 3, 1.2, 3.8);
    cost += linePenalty(ox, oz, dx, dz, dO2, hazards, 3, 1.1, 2.6);
    cost += linePenalty(ox, oz, dx, dz, dO2, props, 3, 0.9, 1.4);
    cost += linePenalty(ox, oz, dx, dz, dO2, mobs, 2, 1.7, 1.6);
    if (strict) {
      if (!bestStrict || cost < bestStrict.cost) bestStrict = { x, z, cost };
    } else if (!bestFallback || cost < bestFallback.cost) {
      bestFallback = { x, z, cost };
    }
  };

  const reach =
    isSphere || isEllipse
      ? Math.hypot(ox, oz) + Math.max(bx, bz)
      : Math.hypot(Math.abs(ox) + bx, Math.abs(oz) + bz);
  const r1 = Math.min(18, reach);
  if (r1 > 10) {
    for (let i = 0; i < 40; i++) {
      const d = 10 + rng() * (r1 - 10);
      const a = hasFwd ? fwdAngle + ((i + rng()) / 40 - 0.5) * 2.1 : fwdAngle + ((i + rng()) / 40) * TAU;
      evalPt(ox + Math.cos(a) * d, oz + Math.sin(a) * d);
    }
  }
  const r2 = Math.max(6.2, Math.min(22, reach));
  for (let i = 0; i < 40; i++) {
    const d = 6.05 + rng() * (r2 - 6.05);
    const a = fwdAngle + ((i + rng()) / 40) * TAU;
    evalPt(ox + Math.cos(a) * d, oz + Math.sin(a) * d);
  }
  if (reach > 22) {
    const r3 = Math.min(48, reach);
    for (let i = 0; i < 16; i++) {
      const d = 20 + rng() * (r3 - 20);
      const a = fwdAngle + ((i + rng()) / 16) * TAU;
      evalPt(ox + Math.cos(a) * d, oz + Math.sin(a) * d);
    }
  }
  const arenaN = reach > 22 ? 24 : 36;
  const cols = 6,
    rows = arenaN / cols;
  for (let i = 0; i < arenaN; i++) {
    const col = i % cols,
      row = (i / cols) | 0;
    if (isSphere || isEllipse) {
      const u = Math.sqrt((row + rng()) / rows) * 0.995;
      const a = ((col + rng()) / cols) * TAU;
      evalPt(Math.cos(a) * bx * u, Math.sin(a) * bz * u);
    } else {
      evalPt((((col + rng()) / cols) * 2 - 1) * bx, (((row + rng()) / rows) * 2 - 1) * bz);
    }
  }
  const pick = bestStrict || bestFallback;
  return pick ? { x: pick.x, z: pick.z } : null;
}

export function crossed(prev, now, spot, r, dt) {
  if (!now || !spot || !fin(r) || r < 0) return false;
  const { x: nx, z: nz } = now,
    { x: cx, z: cz } = spot;
  if (!fin(nx) || !fin(nz) || !fin(cx) || !fin(cz)) return false;
  const r2 = r * r;
  if ((nx - cx) ** 2 + (nz - cz) ** 2 <= r2) return true;
  if (!prev || !fin(prev.x) || !fin(prev.z)) return false;
  const cdt = fin(dt) ? Math.min(MAX_DT, Math.max(0, dt)) : 0;
  const maxStep = Math.max(MAX_STEP_MIN, TELEPORT_SPEED * cdt);
  const sx = nx - prev.x,
    sz = nz - prev.z,
    len2 = sx * sx + sz * sz;
  if (len2 === 0 || len2 > maxStep * maxStep) return false;
  const t = Math.max(0, Math.min(1, ((cx - prev.x) * sx + (cz - prev.z) * sz) / len2));
  return (prev.x + t * sx - cx) ** 2 + (prev.z + t * sz - cz) ** 2 <= r2;
}
