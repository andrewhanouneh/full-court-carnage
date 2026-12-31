const CORE_R = 0.94,
  CORE_Y = 0.9,
  MAX_PARTS = 48;
const SLOP = 0.01,
  POS_BIAS = 0.65,
  MAX_CORR = 0.35;
const RESTITUTION = 0.42,
  V_SLOP = 0.6,
  V_FULL = 2.6,
  FRICTION = 0.12;
const SPIN_SCALE = 0.5,
  MAX_SPIN = 2.4,
  TIE_EPS = 1e-6,
  EPS = 1e-6;

function validBody(b) {
  return (
    b != null &&
    Number.isFinite(b.x) &&
    Number.isFinite(b.z) &&
    Number.isFinite(b.h) &&
    Number.isFinite(b.vx) &&
    Number.isFinite(b.vz) &&
    Number.isFinite(b.v) &&
    Number.isFinite(b.mass) &&
    b.mass > 0
  );
}

function validPart(p) {
  return (
    p != null &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.z) &&
    Number.isFinite(p.y) &&
    Number.isFinite(p.r) &&
    p.r > 0
  );
}

function sweptBounds(b, parts, n, dt) {
  const cy = b.h + CORE_Y;
  let x0 = b.x - CORE_R,
    x1 = b.x + CORE_R;
  let z0 = b.z - CORE_R,
    z1 = b.z + CORE_R;
  let y0 = cy - CORE_R,
    y1 = cy + CORE_R;
  for (let k = 0; k < n; k++) {
    const p = parts[k];
    if (!validPart(p)) continue;
    const r = p.r;
    if (p.x - r < x0) x0 = p.x - r;
    if (p.x + r > x1) x1 = p.x + r;
    if (p.z - r < z0) z0 = p.z - r;
    if (p.z + r > z1) z1 = p.z + r;
    if (p.y - r < y0) y0 = p.y - r;
    if (p.y + r > y1) y1 = p.y + r;
  }
  const dx = b.vx * dt,
    dz = b.vz * dt,
    dy = b.v * dt;
  return [
    dx < 0 ? x0 + dx : x0,
    dx > 0 ? x1 + dx : x1,
    dz < 0 ? z0 + dz : z0,
    dz > 0 ? z1 + dz : z1,
    dy < 0 ? y0 + dy : y0,
    dy > 0 ? y1 + dy : y1,
  ];
}

function fallbackNormal(dx, dz, fx, fz) {
  let len = Math.hypot(dx, dz);
  if (len > EPS) return [dx / len, dz / len];
  len = Math.hypot(fx, fz);
  if (len > EPS) return [fx / len, fz / len];
  return [1, 0];
}

function spinImpulse(rx, rz, dvx, dvz) {
  const r2 = rx * rx + rz * rz;
  if (r2 <= EPS * EPS) return 0;
  const w = ((rz * dvx - rx * dvz) * SPIN_SCALE) / (r2 < 1.5 ? 2.5 : r2 + 1);
  return w > MAX_SPIN ? MAX_SPIN : w < -MAX_SPIN ? -MAX_SPIN : w;
}

export function nudge(a, b, dt) {
  if (a === b || !validBody(a) || !validBody(b) || !Number.isFinite(dt) || dt <= 0) {
    return null;
  }
  const hdt = dt > 0.08 ? 0.08 : dt;
  const pa = Array.isArray(a.parts) ? a.parts : null;
  const pb = Array.isArray(b.parts) ? b.parts : null;
  const na = pa ? (pa.length > MAX_PARTS ? MAX_PARTS : pa.length) : 0;
  const nb = pb ? (pb.length > MAX_PARTS ? MAX_PARTS : pb.length) : 0;

  const ba = sweptBounds(a, pa, na, hdt);
  const bb = sweptBounds(b, pb, nb, hdt);
  if (ba[1] < bb[0] || bb[1] < ba[0] || ba[3] < bb[2] || bb[3] < ba[2] || ba[5] < bb[4] || bb[5] < ba[4]) {
    return null;
  }

  const dvx = b.vx - a.vx,
    dvz = b.vz - a.vz,
    dvy = b.v - a.v;
  const rel2 = dvx * dvx + dvz * dvz + dvy * dvy;
  const adx = a.vx * hdt,
    adz = a.vz * hdt,
    ady = a.v * hdt;
  const adx0 = adx < 0 ? adx : 0,
    adx1 = adx > 0 ? adx : 0;
  const adz0 = adz < 0 ? adz : 0,
    adz1 = adz > 0 ? adz : 0;
  const ady0 = ady < 0 ? ady : 0,
    ady1 = ady > 0 ? ady : 0;
  const bdx = b.x - a.x,
    bdz = b.z - a.z;

  let hit = false,
    bestClose = 0,
    bestToi = 1,
    bestPen = -1,
    bestClosing = -1,
    bestExcess = 0;
  let bestIa = 0,
    bestIb = 0,
    bestNx = 0,
    bestNz = 0,
    bestAx = 0,
    bestAz = 0,
    bestBx = 0,
    bestBz = 0;

  for (let ka = -1; ka < na; ka++) {
    let sax, saz, say, ra, ia;
    if (ka < 0) {
      sax = a.x;
      saz = a.z;
      say = a.h + CORE_Y;
      ra = CORE_R;
      ia = -1;
    } else {
      const p = pa[ka];
      if (!validPart(p)) continue;
      sax = p.x;
      saz = p.z;
      say = p.y;
      ra = p.r;
      ia = Number.isFinite(p.i) ? p.i : ka;
    }
    if (
      sax + ra + adx1 < bb[0] ||
      sax - ra + adx0 > bb[1] ||
      saz + ra + adz1 < bb[2] ||
      saz - ra + adz0 > bb[3] ||
      say + ra + ady1 < bb[4] ||
      say - ra + ady0 > bb[5]
    )
      continue;

    for (let kb = -1; kb < nb; kb++) {
      let sbx, sbz, sby, rb, ib;
      if (kb < 0) {
        sbx = b.x;
        sbz = b.z;
        sby = b.h + CORE_Y;
        rb = CORE_R;
        ib = -1;
      } else {
        const q = pb[kb];
        if (!validPart(q)) continue;
        sbx = q.x;
        sbz = q.z;
        sby = q.y;
        rb = q.r;
        ib = Number.isFinite(q.i) ? q.i : kb;
      }

      const R = ra + rb;
      const y0 = sby - say,
        y1 = y0 + dvy * hdt;
      if ((y0 > R && y1 > R) || (y0 < -R && y1 < -R)) continue;
      const x0 = sbx - sax,
        x1 = x0 + dvx * hdt;
      if ((x0 > R && x1 > R) || (x0 < -R && x1 < -R)) continue;
      const z0 = sbz - saz,
        z1 = z0 + dvz * hdt;
      if ((z0 > R && z1 > R) || (z0 < -R && z1 < -R)) continue;

      const R2 = R * R,
        C = x0 * x0 + z0 * z0 + y0 * y0;
      let toi, pen, nx, nz, closing, excess;

      if (C < R2) {
        toi = 0;
        const d0 = Math.hypot(x0, z0);
        pen = Math.sqrt(Math.max(0, R2 - y0 * y0)) - d0;
        if (d0 > EPS) {
          nx = x0 / d0;
          nz = z0 / d0;
        } else [nx, nz] = fallbackNormal(bdx, bdz, -dvx, -dvz);
        const vn = dvx * nx + dvz * nz;
        closing = vn < 0 ? -vn : 0;
        excess = pen - SLOP - (vn > 0 ? vn * hdt : 0);
        if (closing > EPS ? pen + closing * hdt <= SLOP : excess <= EPS) continue;
      } else {
        const B = x0 * dvx + z0 * dvz + y0 * dvy;
        if (B >= 0 || rel2 <= 1e-12) continue;
        const disc = B * B - rel2 * (C - R2);
        if (disc <= 0) continue;
        toi = (-B - Math.sqrt(disc)) / rel2;
        if (toi < 0 && toi >= -EPS) toi = 0;
        if (toi < 0 || toi >= hdt) continue;
        const tS = Math.min(-B / rel2, hdt);
        pen = R - Math.sqrt(Math.max(0, rel2 * tS * tS + 2 * B * tS + C));
        if (pen <= SLOP) continue;
        const rx = x0 + dvx * toi,
          rz = z0 + dvz * toi,
          dHit = Math.hypot(rx, rz);
        if (dHit <= 1e-5) continue;
        nx = rx / dHit;
        nz = rz / dHit;
        const vn = dvx * nx + dvz * nz;
        if (vn >= -EPS) continue;
        closing = -vn;
        excess = 0;
      }

      const closeFlag = closing > EPS ? 1 : 0;
      let take = !hit;
      if (!take) {
        if (closeFlag !== bestClose) take = closeFlag > bestClose;
        else if (Math.abs(toi - bestToi) > TIE_EPS) take = toi < bestToi;
        else if (Math.abs(pen - bestPen) > TIE_EPS) take = pen > bestPen;
        else if (Math.abs(closing - bestClosing) > TIE_EPS) take = closing > bestClosing;
        else if (ia !== bestIa) take = ia < bestIa;
        else take = ib < bestIb;
      }
      if (take) {
        hit = true;
        bestClose = closeFlag;
        bestToi = toi;
        bestPen = pen;
        bestClosing = closing;
        bestExcess = excess;
        bestIa = ia;
        bestIb = ib;
        bestNx = nx;
        bestNz = nz;
        bestAx = sax;
        bestAz = saz;
        bestBx = sbx;
        bestBz = sbz;
      }
    }
  }
  if (!hit) return null;

  const invA = 1 / a.mass,
    invB = 1 / b.mass,
    invSum = invA + invB;
  const corr = bestExcess > 0 ? Math.min(bestExcess * POS_BIAS, MAX_CORR) : 0;
  const pA = corr * (invA / invSum),
    pB = corr * (invB / invSum);
  const ax = -pA * bestNx,
    az = -pA * bestNz,
    bx = pB * bestNx,
    bz = pB * bestNz;

  let avx = 0,
    avz = 0,
    bvx = 0,
    bvz = 0,
    spinA = 0,
    spinB = 0;
  if (bestClosing > EPS) {
    const e =
      bestClosing <= V_SLOP
        ? 0
        : bestClosing >= V_FULL
          ? RESTITUTION
          : RESTITUTION * ((bestClosing - V_SLOP) / (V_FULL - V_SLOP));
    const jn = ((1 + e) * bestClosing) / invSum;
    const tx = -bestNz,
      tz = bestNx,
      vt = dvx * tx + dvz * tz;
    const jtMax = FRICTION * jn,
      jtRaw = -vt / invSum;
    const jt = jtRaw > jtMax ? jtMax : jtRaw < -jtMax ? -jtMax : jtRaw;
    const jx = jn * bestNx + jt * tx,
      jz = jn * bestNz + jt * tz;
    avx = -jx * invA;
    avz = -jz * invA;
    bvx = jx * invB;
    bvz = jz * invB;
    spinA = spinImpulse(bestAx - a.x, bestAz - a.z, avx, avz);
    spinB = spinImpulse(bestBx - b.x, bestBz - b.z, bvx, bvz);
  }

  return {
    ax: ax + 0,
    az: az + 0,
    bx: bx + 0,
    bz: bz + 0,
    avx: avx + 0,
    avz: avz + 0,
    bvx: bvx + 0,
    bvz: bvz + 0,
    spinA: spinA + 0,
    spinB: spinB + 0,
    ia: bestIa,
    ib: bestIb,
    force: bestClosing + 0,
  };
}
