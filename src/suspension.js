const CHASSIS_MASS = 8;
const MAX_ANGLE = 0.44;
const MAX_VEL = 8;
const MAX_COMP = 0.22;
const MIN_GRIP = 0.65;
const MAX_GRIP = 1.08;
const FOOT_RADIUS = 0.25;
const DEFAULT_DT = 1 / 60;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function finClamp(v, lo, hi, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
}

function allocScratch(n) {
  return {
    mx: new Float64Array(n),
    my: new Float64Array(n),
    mz: new Float64Array(n),
    mm: new Float64Array(n),
    mhp: new Float64Array(n),
    parent: new Int32Array(n),
    ground: new Uint8Array(n),
    state: new Uint8Array(n),
    indeg: new Int32Array(n),
    order: new Int32Array(n),
    subMass: new Float64Array(n),
    subMx: new Float64Array(n),
    subMy: new Float64Array(n),
    subMz: new Float64Array(n),
    subGround: new Int32Array(n),
  };
}

let bufCap = 64;
let sharedBuf = allocScratch(bufCap);
let bufBusy = false;

function acquireScratch(n) {
  if (bufBusy) return allocScratch(Math.max(1, n));
  if (n > bufCap) {
    let next = bufCap;
    while (next < n) next <<= 1;
    sharedBuf = allocScratch(next);
    bufCap = next;
  }
  return sharedBuf;
}

let springAngle = 0;
let springVel = 0;

function stepSpring(angle, vel, target, omega, zeta, dt) {
  if (dt <= 0) {
    springAngle = clamp(angle, -MAX_ANGLE, MAX_ANGLE);
    springVel = clamp(vel, -MAX_VEL, MAX_VEL);
    return;
  }
  const x0 = angle - target;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * omega * dt);
  const phase = wd * dt;
  const c = Math.cos(phase);
  const s = Math.sin(phase);
  const b = (vel + zeta * omega * x0) / wd;

  let nextAngle = target + decay * (x0 * c + b * s);
  let nextVel = decay * ((b * wd - x0 * zeta * omega) * c - (x0 * wd + b * zeta * omega) * s);

  if (nextAngle > MAX_ANGLE) {
    nextAngle = MAX_ANGLE;
    if (nextVel > 0) nextVel = 0;
  } else if (nextAngle < -MAX_ANGLE) {
    nextAngle = -MAX_ANGLE;
    if (nextVel < 0) nextVel = 0;
  }
  springAngle = nextAngle;
  springVel = clamp(nextVel, -MAX_VEL, MAX_VEL);
}

export function balance(mounts, drive, prior, dt) {
  const n = Array.isArray(mounts) ? mounts.length : 0;
  const owned = !bufBusy;
  const buf = acquireScratch(n);
  if (owned) bufBusy = true;

  try {
    const {
      mx,
      my,
      mz,
      mm,
      mhp,
      parent,
      ground,
      state,
      indeg,
      order,
      subMass,
      subMx,
      subMy,
      subMz,
      subGround,
    } = buf;

    for (let i = 0; i < n; i++) {
      indeg[i] = 0;
      const m = mounts[i];
      if (!m || typeof m !== 'object') {
        state[i] = 3;
        parent[i] = -2;
        continue;
      }
      const hpRaw = m.hp;
      const hp = typeof hpRaw === 'number' && Number.isFinite(hpRaw) ? clamp(hpRaw, 0, 100) : 0;
      if (hp <= 0) {
        state[i] = 3;
        parent[i] = -2;
        continue;
      }
      let p = -2;
      const pRaw = m.parent;
      if (pRaw === undefined || pRaw === null) {
        p = -1;
      } else if (typeof pRaw === 'number' && Number.isInteger(pRaw)) {
        if (pRaw === -1 || (pRaw >= 0 && pRaw < n)) {
          p = pRaw;
        }
      }
      mx[i] = finClamp(m.x, -1000, 1000, 0);
      my[i] = finClamp(m.y, -1000, 1000, 0);
      mz[i] = finClamp(m.z, -1000, 1000, 0);
      mm[i] = finClamp(m.mass, 1, 9, 1);
      mhp[i] = hp;
      parent[i] = p;
      ground[i] = m.ground === true ? 1 : 0;
      state[i] = p === -2 ? 3 : 0;
    }

    for (let i = 0; i < n; i++) {
      if (state[i] !== 0) continue;
      let pathLen = 0;
      let cur = i;
      while (cur >= 0 && state[cur] === 0) {
        state[cur] = 1;
        order[pathLen++] = cur;
        cur = parent[cur];
      }
      const resolved = cur === -1 || (cur >= 0 && state[cur] === 2) ? 2 : 3;
      for (let k = 0; k < pathLen; k++) {
        state[order[k]] = resolved;
      }
    }

    let totalMass = CHASSIS_MASS;
    let sumMx = 0;
    let sumMy = 0;
    let sumMz = 0;

    let groundCount = 0;
    let sumGx = 0;
    let sumGy = 0;
    let sumGz = 0;
    let minGx = Infinity;
    let maxGx = -Infinity;
    let minGz = Infinity;
    let maxGz = -Infinity;
    let attachedCount = 0;

    for (let i = 0; i < n; i++) {
      if (state[i] !== 2) continue;
      attachedCount++;
      const m = mm[i];
      const x = mx[i];
      const y = my[i];
      const z = mz[i];

      totalMass += m;
      sumMx += m * x;
      sumMy += m * y;
      sumMz += m * z;

      subMass[i] = m;
      subMx[i] = m * x;
      subMy[i] = m * y;
      subMz[i] = m * z;
      subGround[i] = ground[i];

      if (ground[i]) {
        groundCount++;
        sumGx += x;
        sumGy += y;
        sumGz += z;
        if (x < minGx) minGx = x;
        if (x > maxGx) maxGx = x;
        if (z < minGz) minGz = z;
        if (z > maxGz) maxGz = z;
      }

      const p = parent[i];
      if (p >= 0) indeg[p]++;
    }

    let head = 0;
    let tail = 0;
    for (let i = 0; i < n; i++) {
      if (state[i] === 2 && indeg[i] === 0) {
        order[tail++] = i;
      }
    }
    while (head < tail) {
      const u = order[head++];
      const p = parent[u];
      if (p >= 0) {
        subMass[p] += subMass[u];
        subMx[p] += subMx[u];
        subMy[p] += subMy[u];
        subMz[p] += subMz[u];
        subGround[p] += subGround[u];
        if (--indeg[p] === 0) {
          order[tail++] = p;
        }
      }
    }

    const comX = sumMx / totalMass;
    const comY = sumMy / totalMass;
    const comZ = sumMz / totalMass;

    let supX = 0;
    let supZ = 0;
    let groundY = Math.min(0, comY - 0.4);
    let spanX = 0.45;
    let spanZ = 0.6;
    let hullMinX = -0.45;
    let hullMaxX = 0.45;
    let hullMinZ = -0.6;
    let hullMaxZ = 0.6;

    if (groundCount > 0) {
      const meanGx = sumGx / groundCount;
      const meanGy = sumGy / groundCount;
      const meanGz = sumGz / groundCount;
      const midGx = 0.5 * (minGx + maxGx);
      const midGz = 0.5 * (minGz + maxGz);
      supX = 0.7 * midGx + 0.3 * meanGx;
      supZ = 0.7 * midGz + 0.3 * meanGz;
      groundY = meanGy;
      spanX = clamp(0.5 * (maxGx - minGx) + FOOT_RADIUS, 0.28, 3.5);
      spanZ = clamp(0.5 * (maxGz - minGz) + FOOT_RADIUS, 0.35, 4.5);
      hullMinX = minGx - FOOT_RADIUS;
      hullMaxX = maxGx + FOOT_RADIUS;
      hullMinZ = minGz - FOOT_RADIUS;
      hullMaxZ = maxGz + FOOT_RADIUS;
    }

    const h = clamp(comY - groundY, 0.15, 3.5);
    const dx = comX - supX;
    const dz = comZ - supZ;
    const legFactor = groundCount > 0 ? Math.min(1, 0.35 + 0.1625 * groundCount) : 0.4;

    const hasDrive = drive !== null && drive !== undefined && typeof drive === 'object';
    const side = hasDrive ? finClamp(drive.side, -1, 1, 0) : 0;
    const forward = hasDrive ? finClamp(drive.forward, -1, 1, 0) : 0;
    const landing = hasDrive ? finClamp(drive.landing, 0, 1, 0) : 0;

    const stepDt =
      dt === undefined
        ? DEFAULT_DT
        : typeof dt === 'number' && Number.isFinite(dt) && dt > 0
          ? Math.min(dt, 1)
          : 0;

    const hasPrior = prior !== null && prior !== undefined && typeof prior === 'object';
    const prevRoll = hasPrior ? finClamp(prior.roll, -MAX_ANGLE, MAX_ANGLE, 0) : 0;
    const prevPitch = hasPrior ? finClamp(prior.pitch, -MAX_ANGLE, MAX_ANGLE, 0) : 0;
    const prevVr = hasPrior ? finClamp(prior.vr, -MAX_VEL, MAX_VEL, 0) : 0;
    const prevVp = hasPrior ? finClamp(prior.vp, -MAX_VEL, MAX_VEL, 0) : 0;

    const invSqrtLeg = 1 / Math.sqrt(legFactor);
    const statRoll = (dx / Math.max(0.35, spanX)) * (0.22 + 0.14 * h) * invSqrtLeg;
    const dynRoll = (-side * (0.06 + 0.18 * h)) / (0.4 + 0.6 * spanX);
    const statPitch = (dz / Math.max(0.4, spanZ)) * (0.2 + 0.12 * h) * invSqrtLeg;
    const dynPitch = (forward * (0.05 + 0.15 * h)) / (0.4 + 0.6 * spanZ);

    const landAmp = 1 + 0.85 * landing;
    const targetRoll = MAX_ANGLE * Math.tanh((statRoll * landAmp + dynRoll) / MAX_ANGLE);
    const targetPitch = MAX_ANGLE * Math.tanh((statPitch * landAmp + dynPitch) / MAX_ANGLE);

    const denomInertia = 0.65 + 0.45 * h + 0.0035 * totalMass;
    const omegaRoll = clamp(9.2 * Math.sqrt((legFactor * (0.5 + 0.5 * spanX)) / denomInertia), 3.5, 11.5);
    const omegaPitch = clamp(8.8 * Math.sqrt((legFactor * (0.5 + 0.5 * spanZ)) / denomInertia), 3.5, 11.5);
    const zeta = clamp(0.64 + 0.2 * landing + 0.08 * (1 - legFactor), 0.55, 0.92);

    const kickScale = landing > 0 && stepDt > 0 ? landing * Math.min(1, stepDt * 30) : 0;
    const vr0 = clamp(prevVr + clamp(statRoll * 2.2 * kickScale, -1.5, 1.5), -MAX_VEL, MAX_VEL);
    const vp0 = clamp(prevVp + clamp(statPitch * 2.2 * kickScale, -1.5, 1.5), -MAX_VEL, MAX_VEL);

    stepSpring(prevRoll, vr0, targetRoll, omegaRoll, zeta, stepDt);
    const roll = springAngle;
    const vr = springVel;

    stepSpring(prevPitch, vp0, targetPitch, omegaPitch, zeta, stepDt);
    const pitch = springAngle;
    const vp = springVel;

    const staticSag = groundCount > 0 ? clamp(0.015 + (totalMass / (260 * legFactor)) * 0.08, 0.01, 0.1) : 0;
    const maneuverComp = (groundCount > 0 ? 0.018 : 0) * (Math.abs(side) + Math.abs(forward));
    const landingComp = landing * (0.13 + 0.045 * Math.min(1, totalMass / 120));
    const targetComp = clamp(staticSag + maneuverComp + landingComp, 0, MAX_COMP);

    const prevComp = hasPrior ? finClamp(prior.compression, 0, MAX_COMP, staticSag) : staticSag;
    let compression = prevComp;
    if (stepDt > 0) {
      const tau = targetComp > prevComp ? 0.025 : 0.14;
      compression = clamp(targetComp + (prevComp - targetComp) * Math.exp(-stepDt / tau), 0, MAX_COMP);
    }

    const aVert =
      Math.cos(roll) * Math.cos(pitch) + 2.6 * landing + 0.15 * (Math.abs(side) + Math.abs(forward));
    const aLat = Math.abs(-side * 0.95 + Math.sin(roll));
    const aLong = Math.abs(forward * 0.95 + Math.sin(pitch));

    const effSpanX = Math.max(0.35, spanX);
    const effSpanZ = Math.max(0.4, spanZ);
    const loadX = clamp(dx / effSpanX - (side * (0.35 + 0.45 * h)) / Math.max(0.5, spanX), -1, 1);
    const loadZ = clamp(dz / effSpanZ + (forward * (0.35 + 0.45 * h)) / Math.max(0.6, spanZ), -1, 1);

    let weak = -1;
    let maxRawStress = -1;

    if (attachedCount > 0) {
      const invGround = groundCount > 0 ? 1 / groundCount : 0;
      for (let i = 0; i < n; i++) {
        if (state[i] !== 2) continue;
        const sm = subMass[i];
        const scx = subMx[i] / sm;
        const scy = subMy[i] / sm;
        const scz = subMz[i] / sm;

        const p = parent[i];
        const pivX = p >= 0 ? mx[p] : clamp(mx[i], -0.45, 0.45);
        const pivY = p >= 0 ? my[p] : clamp(my[i], -0.25, 0.35);
        const pivZ = p >= 0 ? mz[p] : clamp(mz[i], -0.65, 0.65);

        const lx = scx - pivX;
        const ly = scy - pivY;
        const lz = scz - pivZ;
        const armXZ = Math.hypot(lx, lz);
        const armY = Math.abs(ly);

        let demand;
        if (subGround[i] === 0) {
          const overX = Math.max(0, hullMinX - scx, scx - hullMaxX);
          const overZ = Math.max(0, hullMinZ - scz, scz - hullMaxZ);
          const overhang = Math.hypot(overX, overZ);
          const vertMoment = sm * aVert * (0.28 + 1.15 * armXZ + 0.95 * overhang);
          const horizMoment =
            sm *
            (aLat * (0.22 + 0.9 * armY + 0.45 * Math.abs(lz)) +
              aLong * (0.22 + 0.9 * armY + 0.45 * Math.abs(lx)));
          demand = vertMoment + horizMoment;
        } else {
          const footShare = subGround[i] * invGround;
          const bias = clamp(
            ((mx[i] - supX) / effSpanX) * loadX + ((mz[i] - supZ) / effSpanZ) * loadZ,
            -0.7,
            1.2,
          );
          const carriedMass = totalMass * footShare * (1 + 0.55 * bias);
          demand =
            carriedMass * aVert * (0.24 + 0.32 * armXZ) + carriedMass * (aLat + aLong) * (0.18 + 0.28 * armY);
        }

        const hpFrac = mhp[i] * 0.01;
        const hpStrength = 0.14 + 0.86 * Math.pow(hpFrac, 1.35);
        const capacity = 26 * Math.pow(mm[i], 0.3) * hpStrength;
        const rawStress = demand / capacity;

        if (rawStress > maxRawStress) {
          maxRawStress = rawStress;
          weak = i;
        }
      }
    }

    const stress = maxRawStress > 0 ? clamp(1 - Math.exp(-maxRawStress), 0, 1) : 0;

    let grip;
    if (groundCount === 0) {
      grip = MIN_GRIP;
    } else {
      const offsetNorm = Math.hypot(dx / effSpanX, dz / effSpanZ);
      const contactBonus = Math.min(0.06, Math.max(0, groundCount - 4) * 0.02);
      const contactPenalty = groundCount < 4 ? (4 - groundCount) * 0.085 : 0;
      const stanceBonus = clamp((Math.min(spanX, spanZ) / Math.max(0.4, h) - 0.8) * 0.04, -0.06, 0.04);
      const tiltPenalty = (Math.abs(roll) + Math.abs(pitch)) * 0.28;
      const offsetPenalty = Math.min(0.18, offsetNorm * 0.12);
      const landingPenalty = landing * 0.14 + Math.max(0, compression - 0.16) * 0.6;
      const preloadBonus = Math.min(0.025, compression * 0.25) * (1 - landing);
      const stressPenalty = Math.max(0, stress - 0.5) * 0.12;
      grip = clamp(
        1.0 +
          contactBonus +
          stanceBonus +
          preloadBonus -
          contactPenalty -
          tiltPenalty -
          offsetPenalty -
          landingPenalty -
          stressPenalty,
        MIN_GRIP,
        MAX_GRIP,
      );
    }

    return {
      roll: roll === 0 ? 0 : roll,
      pitch: pitch === 0 ? 0 : pitch,
      vr: vr === 0 ? 0 : vr,
      vp: vp === 0 ? 0 : vp,
      compression: compression === 0 ? 0 : compression,
      stress: stress === 0 ? 0 : stress,
      weak,
      x: comX === 0 ? 0 : comX,
      y: comY === 0 ? 0 : comY,
      z: comZ === 0 ? 0 : comZ,
      mass: totalMass,
      grip,
    };
  } finally {
    if (owned) bufBusy = false;
  }
}
