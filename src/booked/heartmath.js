const EPSILON = 1e-12;
const TIE_TOLERANCE = 1e-9;
const MAX_TARGET_SPEED = 9;
const MAX_DEFENDER_SPEED = 8;
const TARGET_ANTICIPATION_SEC = 0.6;
const DEFENDER_MOMENTUM_SEC = 0.16;
const ARC_HEIGHT_PER_METER = 0.75 / 7;
const MAX_ARC_HEIGHT = 2.4;

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

function capPlanarVelocity(vx, vz, maxSpeed) {
  const x = Number.isFinite(vx) ? vx : 0;
  const z = Number.isFinite(vz) ? vz : 0;
  const speed = Math.hypot(x, z);
  if (speed <= maxSpeed || speed === 0) return { x, z };
  const scale = maxSpeed / speed;
  return { x: x * scale, z: z * scale };
}

function compareIds(idA, idB) {
  if (idA === idB) return 0;
  if (typeof idA === 'number' && typeof idB === 'number') return idA - idB;
  const strA = String(idA);
  const strB = String(idB);
  return strA < strB ? -1 : strA > strB ? 1 : 0;
}

// Pick the active defender best positioned to close out on a swung magic heart.
export function closeout(defenders, target, previousId, anticipation = 0) {
  if (!Array.isArray(defenders) || !target) return null;

  const active = [];
  for (const defender of defenders) {
    if (defender && !defender.benched && defender.id != null) {
      active.push(defender);
    }
  }
  if (active.length === 0) return null;

  // Exclude the previous holder whenever another active defender can rotate.
  const alternatives = active.filter((defender) => defender.id !== previousId);
  const candidates = alternatives.length > 0 ? alternatives : active;

  const leadTime = clamp(anticipation, 0, 1) * TARGET_ANTICIPATION_SEC;
  const targetVel = capPlanarVelocity(target.vx, target.vz, MAX_TARGET_SPEED);
  const aimX = target.x + targetVel.x * leadTime;
  const aimZ = target.z + targetVel.z * leadTime;

  let bestId = null;
  let bestScore = Infinity;

  for (const defender of candidates) {
    const defVel = capPlanarVelocity(defender.vx, defender.vz, MAX_DEFENDER_SPEED);
    const reachX = defender.x + defVel.x * DEFENDER_MOMENTUM_SEC;
    const reachZ = defender.z + defVel.z * DEFENDER_MOMENTUM_SEC;
    const score = Math.hypot(aimX - reachX, aimZ - reachZ);

    if (!Number.isFinite(score)) continue;
    const delta = score - bestScore;
    if (delta < -TIE_TOLERANCE || (Math.abs(delta) <= TIE_TOLERANCE && compareIds(defender.id, bestId) < 0)) {
      bestScore = score;
      bestId = defender.id;
    }
  }

  return bestId;
}

// Sample a parabolic transfer arc between two 3D points with exact endpoints.
export function heartFlight(a, b, alpha) {
  const t = clamp(alpha, 0, 1);
  if (t === 0) return { x: a.x, y: a.y, z: a.z };
  if (t === 1) return { x: b.x, y: b.y, z: b.z };

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const span = Math.hypot(dx, dy, dz);
  const apex = Math.min(MAX_ARC_HEIGHT, span * ARC_HEIGHT_PER_METER);
  const lift = 4 * t * (1 - t) * apex;

  return {
    x: a.x + dx * t,
    y: a.y + dy * t + lift,
    z: a.z + dz * t,
  };
}

// Find the earliest normalized time in [0, 1] when a moving sphere meets a moving glove.
export function stealTime(a, b, p0, p1, radius) {
  if (!Number.isFinite(radius) || radius < 0) return null;

  const r0x = a.x - p0.x;
  const r0y = a.y - p0.y;
  const r0z = a.z - p0.z;
  const vx = b.x - a.x - (p1.x - p0.x);
  const vy = b.y - a.y - (p1.y - p0.y);
  const vz = b.z - a.z - (p1.z - p0.z);

  const rSq = radius * radius;
  const r0Sq = r0x * r0x + r0y * r0y + r0z * r0z;
  const aCoeff = vx * vx + vy * vy + vz * vz;
  if (!Number.isFinite(r0Sq) || !Number.isFinite(aCoeff)) return null;

  const c = r0Sq - rSq;
  if (c <= 0) return 0;
  if (aCoeff <= EPSILON * EPSILON) return null;

  const bHalf = r0x * vx + r0y * vy + r0z * vz;
  if (bHalf >= 0) return null;

  // Evaluate closest approach directly to avoid B^2 - A*C cancellation near tangency.
  const tClosest = -bHalf / aCoeff;
  const cx = r0x + vx * tClosest;
  const cy = r0y + vy * tClosest;
  const cz = r0z + vz * tClosest;
  const minDistSq = cx * cx + cy * cy + cz * cz;
  const tangencyTol = EPSILON * Math.max(rSq, EPSILON * Math.max(1, r0Sq));

  if (minDistSq > rSq + tangencyTol) return null;

  const margin = Math.max(0, rSq - minDistSq);
  // Citardauq root preserves precision when starting just outside contact.
  const denom = -bHalf + Math.sqrt(aCoeff * margin);
  const tHit = margin === 0 ? tClosest : c / denom;

  if (tHit < 0) return 0;
  if (tHit <= 1) return tHit;

  if (tHit <= 1 + TIE_TOLERANCE) {
    const ex = r0x + vx;
    const ey = r0y + vy;
    const ez = r0z + vz;
    if (ex * ex + ey * ey + ez * ez <= rSq + tangencyTol) return 1;
  }

  return null;
}

// Compute a planar intercept point and flight duration for a fixed-speed volley.
export function volleyLead(a, b, speed, maxFlight = 2) {
  const maxTime = Math.max(0, Number.isFinite(maxFlight) ? maxFlight : 0);
  const vx = Number.isFinite(b.vx) ? b.vx : 0;
  const vz = Number.isFinite(b.vz) ? b.vz : 0;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const distSq = dx * dx + dz * dz;

  if (maxTime === 0 || distSq <= EPSILON * EPSILON || !Number.isFinite(speed) || speed <= 0) {
    return { x: b.x, z: b.z, time: 0 };
  }

  const speedSq = speed * speed;
  const vSq = vx * vx + vz * vz;
  const qA = vSq - speedSq;
  const qB = dx * vx + dz * vz;
  const linearTol = EPSILON * Math.max(1, speedSq);
  let time = null;

  if (Math.abs(qA) <= linearTol) {
    if (qB < -EPSILON) time = -distSq / (2 * qB);
  } else {
    const disc = qB * qB - qA * distSq;
    if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      if (qA < 0) {
        time = qB >= 0 ? (qB + sqrtDisc) / -qA : distSq / (-qB + sqrtDisc);
      } else if (qB < 0) {
        time = distSq / (-qB + sqrtDisc);
      }
    }
  }

  // Unreachable fallback: minimize intercept gap analytically, else direct flight time.
  if (time === null || !Number.isFinite(time) || time < 0) {
    const cross = dx * vz - dz * vx;
    const directTime = Math.sqrt(distSq) / speed;
    if (qA > linearTol) {
      const optTime = (-qB + speed * Math.sqrt((cross * cross) / qA)) / vSq;
      time = optTime > 0 ? optTime : directTime;
    } else {
      time = Math.abs(cross) > EPSILON ? maxTime : directTime;
    }
  }

  const clampedTime = clamp(time, 0, maxTime);
  return {
    x: b.x + vx * clampedTime,
    z: b.z + vz * clampedTime,
    time: clampedTime,
  };
}
